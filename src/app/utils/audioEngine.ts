// The core of a simpler audio reactivity: two things that always work, whatever the music.
//   energy  0-1, smooth: how intense the music is right now, auto-levelled so quiet and loud tracks both fill the range.
//   hit     0-1, sharp: jumps to 1 on each beat or onset and relaxes in about a tenth of a second.
// plus a tempo lock: an estimated BPM, and where in the beat (and bar) we are, so motion can complete a move per beat.
//
// It knows nothing about the page. Feed it one analyser spectrum (dB, as getFloatFrequencyData gives) and a time per frame.

export interface AudioEngineState {
  energy: number;        // 0-1, auto-levelled loudness, smoothed
  hit: number;           // 0-1, 1 at an onset, decaying
  bpm: number;           // 0 until a tempo has been found
  confidence: number;    // 0-1, how clear the tempo is
  beatPhase: number;     // 0-1 within the current beat (0 = on the beat)
  barPhase: number;      // 0-1 within a four-beat bar
  beat: number;          // counts up on each beat (for "once per beat" triggers)
  presence: number;      // 0-1, 1 whenever sound is playing at all (however quiet), easing out after it stops
}

const DB_FLOOR = -100, DB_CEIL = -30;
const ENV_RATE = 100;           // Hz, the fixed rate the onset curve is kept at for tempo work
const ENV_SECONDS = 8;
const MIN_BPM = 70, MAX_BPM = 180;
const HIT_DECAY_MS = 90;
const REFRACTORY_MS = 90;

export interface AudioEngineOptions { startBin?: number; endBin?: number; sampleRate?: number }

export function createAudioEngine(opts: AudioEngineOptions = {}) {
  let prev: Float32Array | null = null;
  // auto-gain on loudness: a slow peak and a slow floor
  let peak = 0.2, floor = 0.0, loud = 0, presence = 0;
  // onset detection
  // Onsets are found per band (low = kick and bass, mid = snare and keys, high = hats), each against its own recent history, so a
  // kick is judged against other kicks and a loud hat cannot hide it.
  const bands = [0, 1, 2].map(() => ({ hist: [] as number[], lastOnset: -1e9 }));
  let lastOnsetMs = -1e9, hit = 0, lastMs = 0;
  // fixed-rate onset curve for tempo
  const curve = new Float32Array(ENV_RATE * ENV_SECONDS);
  const lowCurve = new Float32Array(ENV_RATE * ENV_SECONDS); // the same, from the lowest quarter only: where the kick is, which is where the beat falls

  let curveHead = 0, curveCount = 0, curveClock = 0;
  // tempo and phase
  let bpm = 0, confidence = 0, nextTempoAt = 0;
  let beatT0 = 0, beatPeriodMs = 0, beatCount = 0, locked = false, lastBeatIdx = -1;

  function pushCurve(nowMs: number, value: number, low: number) {
    // keep the curve on a fixed grid: add the value to the cell the time falls in, advancing (and zeroing) cells as time passes
    const step = 1000 / ENV_RATE;
    if (curveClock === 0) curveClock = nowMs;
    while (nowMs - curveClock >= step) {
      curveClock += step; curveHead = (curveHead + 1) % curve.length; curve[curveHead] = 0; lowCurve[curveHead] = 0; curveCount = Math.min(curve.length, curveCount + 1);
    }
    curve[curveHead] = Math.max(curve[curveHead], value);
    lowCurve[curveHead] = Math.max(lowCurve[curveHead], low);
  }

  function estimateTempo(nowMs: number) {
    const n = Math.min(curveCount, curve.length);
    if (n < ENV_RATE * 3) return;
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) { const k = (curveHead - n + 1 + i + curve.length) % curve.length; x[i] = curve[k] + lowCurve[k]; }
    let mean = 0; for (let i = 0; i < n; i++) mean += x[i]; mean /= n;
    for (let i = 0; i < n; i++) x[i] -= mean;
    const minLag = Math.floor((60 / MAX_BPM) * ENV_RATE), maxLag = Math.ceil((60 / MIN_BPM) * ENV_RATE);
    const ac = new Float32Array(maxLag + 1);
    let zero = 0; for (let i = 0; i < n; i++) zero += x[i] * x[i];
    if (zero < 1e-9) { confidence *= 0.9; return; }
    const computeAc = (lag: number) => { let s = 0; for (let i = lag; i < n; i++) s += x[i] * x[i - lag]; return s / zero; };
    for (let lag = minLag; lag <= maxLag; lag++) ac[lag] = computeAc(lag);
    // a beat period repeats at double and triple the lag, so score each lag with its multiples; this also settles the octave
    const score = new Float32Array(maxLag + 1);
    let best = -1, bestScore = -1e9, sum = 0, cnt = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      const bpmAt = (60 * ENV_RATE) / lag;
      // people hear a tempo most easily around 120; a hat on every off-beat makes double time look just as strong, so lean slower
      const bias = Math.exp(-0.5 * Math.pow(Math.log2(bpmAt / 118) / 0.55, 2));
      const m2 = lag * 2 < n ? computeAc(lag * 2) : 0;
      score[lag] = (ac[lag] + 0.3 * m2) * bias;
      sum += Math.max(0, score[lag]); cnt++;
      if (score[lag] > bestScore) { bestScore = score[lag]; best = lag; }
    }
    // hysteresis: a tempo that is already locked stays unless another one is clearly stronger, so the estimate does not wander
    if (bpm > 0) {
      const curLag = Math.round((60 * ENV_RATE) / bpm);
      let curBest = -1, curScore = -1e9;
      for (let l = Math.max(minLag, curLag - 2); l <= Math.min(maxLag, curLag + 2); l++) if (score[l] > curScore) { curScore = score[l]; curBest = l; }
      if (curBest > 0 && curScore * 1.25 >= bestScore) { best = curBest; bestScore = curScore; }
    }
    if (best < 0) return;
    // refine around the peak (parabolic)
    let refined = best;
    if (best > minLag && best < maxLag) { const a = ac[best - 1], b = ac[best], c = ac[best + 1]; const d = a - 2 * b + c; if (Math.abs(d) > 1e-9) refined = best + 0.5 * (a - c) / d; }
    refined = Math.max(minLag, Math.min(maxLag, refined));
    const newBpm = (60 * ENV_RATE) / refined;
    const conf = Math.max(0, Math.min(1, (bestScore - sum / Math.max(1, cnt)) * 2.2));
    confidence = 0.6 * confidence + 0.4 * conf;
    if (conf > 0.12) {
      const jump = bpm > 0 && (newBpm / bpm > 1.25 || newBpm / bpm < 0.8);
      bpm = bpm === 0 || jump ? newBpm : bpm + (newBpm - bpm) * 0.35;
      const period = 60000 / bpm;
      if (!locked) beatPeriodMs = period; else beatPeriodMs += (period - beatPeriodMs) * 0.5;
      // Where the beat falls: slide a comb at the beat period across the onset curve and take the offset that collects the most onset
      // strength. Matching the whole pattern (not just the latest onset) stops a hat on the off-beat being taken for the beat.
      const step = 1000 / ENV_RATE;
      const periodCells = beatPeriodMs / step;
      let lowSum = 0; const raw = new Float32Array(n);
      for (let i = 0; i < n; i++) { const k = (curveHead - n + 1 + i + curve.length) % curve.length; lowSum += lowCurve[k]; raw[i] = lowCurve[k] * lowCurve[k]; }  // squared, so the louder kick outweighs a quieter bass note
      if (lowSum < 1e-6) for (let i = 0; i < n; i++) raw[i] = curve[(curveHead - n + 1 + i + curve.length) % curve.length];
      let bestOff = 0, bestSum = -1;
      for (let off = 0; off < periodCells; off += 0.5) {
        let sum = 0; for (let k = off; k < n; k += periodCells) { const j = Math.round(k); sum += raw[j] + 0.5 * (raw[j - 1] ?? 0) + 0.5 * (raw[j + 1] ?? 0); }
        if (sum > bestSum) { bestSum = sum; bestOff = off; }
      }
      const base = curveClock - (n - 1) * step;       // time of the oldest cell
      const target = base + bestOff * step;
      if (!locked) { beatT0 = target; locked = true; }
      else {
        // move the grid toward the target by the shortest way round the beat, not all at once
        let d = (target - beatT0) % beatPeriodMs; if (d > beatPeriodMs / 2) d -= beatPeriodMs; if (d < -beatPeriodMs / 2) d += beatPeriodMs;
        const cap = beatPeriodMs * 0.08;       // never swing the grid far in one go: a wrong comb match then cannot throw the beat off
        beatT0 += Math.max(-cap, Math.min(cap, d * 0.5));
      }
    }
    if (confidence < 0.05 && bpm > 0 && curveCount > ENV_RATE * 5) { bpm = 0; locked = false; }
  }

  function onOnset(nowMs: number, strength: number) {
    if (!locked || beatPeriodMs <= 0) return;
    // pull the beat grid toward this onset if it is close to a predicted beat
    const idx = Math.round((nowMs - beatT0) / beatPeriodMs);
    const predicted = beatT0 + idx * beatPeriodMs;
    const err = nowMs - predicted;
    if (Math.abs(err) < beatPeriodMs * 0.22) beatT0 += err * (0.25 + 0.25 * Math.min(1, strength));
  }

  function update(spectrumDb: Float32Array, nowMs: number): AudioEngineState {
    const dt = lastMs ? Math.max(1, nowMs - lastMs) : 16; lastMs = nowMs;
    const lo = opts.startBin ?? 1, hi = Math.min(opts.endBin ?? spectrumDb.length, spectrumDb.length);
    // normalised magnitude per bin, weighted toward the low end where beats live
    const cur = new Float32Array(hi - lo);
    let level = 0;
    for (let i = lo; i < hi; i++) {
      const m = Math.max(0, Math.min(1, (spectrumDb[i] - DB_FLOOR) / (DB_CEIL - DB_FLOOR)));
      cur[i - lo] = m;
      level += m * (i < lo + (hi - lo) * 0.25 ? 2 : 1);
    }
    level /= (hi - lo) * 1.25;
    // spectral flux per band: only increases count
    const nyq = (opts.sampleRate ?? 44100) / 2, binHz = nyq / spectrumDb.length;
    const lowEnd = Math.max(lo + 2, Math.min(hi, Math.round(250 / binHz)));
    const midEnd = Math.max(lowEnd + 2, Math.min(hi, Math.round(2500 / binHz)));
    const highEnd = Math.max(midEnd + 2, Math.min(hi, Math.round(10000 / binHz)));
    const edges = [lo, lowEnd, midEnd, highEnd];
    const flux = [0, 0, 0];
    if (prev && prev.length === cur.length) for (let b = 0; b < 3; b++) {
      for (let i = edges[b]; i < edges[b + 1]; i++) { const d = cur[i - lo] - prev[i - lo]; if (d > 0) flux[b] += d; }
      flux[b] /= Math.max(1, edges[b + 1] - edges[b]);
    }
    prev = cur;

    // auto-gain: the peak jumps up to loud and eases down over a few seconds; the floor drops to quiet at once and rises slowly
    peak = level > peak ? level : peak - (peak - Math.max(level, floor + 0.05)) * (1 - Math.exp(-dt / 3500));
    floor = level < floor ? level : floor + (level - floor) * (1 - Math.exp(-dt / 4000));
    const span = Math.max(0.02, peak - floor);
    const norm = Math.max(0, Math.min(1, (level - floor) / span));
    // quick to rise, slower to fall, so a kick lifts the energy at once and it relaxes between hits
    loud += (norm - loud) * (1 - Math.exp(-dt / (norm > loud ? 35 : 170)));
    // silent when the level has been squeezed flat, or at once when the signal is truly empty (a paused file reads as -100 dB)
    const silent = peak - floor < 0.02 || level < 0.003;
    presence += ((silent ? 0 : 1) - presence) * (1 - Math.exp(-dt / (silent ? 700 : 120)));

    // onset per band: flux well above that band's own recent average
    const weight = [1, 0.8, 0.65];
    const strengths = [0, 0, 0];
    for (let b = 0; b < 3; b++) {
      const st = bands[b]; st.hist.push(flux[b]); if (st.hist.length > 90) st.hist.shift();
      let m = 0; for (const f of st.hist) m += f; m /= st.hist.length;
      let v = 0; for (const f of st.hist) v += (f - m) * (f - m); const sd = Math.sqrt(v / st.hist.length);
      const thr = m + Math.max(1.4 * sd, 0.004);
      if (!silent && flux[b] > thr && nowMs - st.lastOnset > REFRACTORY_MS) {
        st.lastOnset = nowMs; strengths[b] = Math.min(1, (flux[b] - thr) / (thr + 1e-6) + 0.4);
      }
    }
    const strength = Math.max(strengths[0] * weight[0], strengths[1] * weight[1], strengths[2] * weight[2]);
    const onset = strength > 0;
    if (onset) { lastOnsetMs = nowMs; hit = Math.max(hit, strength); onOnset(nowMs, strength); }
    hit *= Math.exp(-dt / HIT_DECAY_MS);
    pushCurve(nowMs, strengths[0] + 0.5 * strengths[1] + 0.3 * strengths[2], strengths[0]);
    if (nowMs >= nextTempoAt) { estimateTempo(nowMs); nextTempoAt = nowMs + 400; }

    let beatPhase = 0, barPhase = 0;
    if (locked && beatPeriodMs > 0) {
      const t = (nowMs - beatT0) / beatPeriodMs;
      const idx = Math.floor(t);
      beatPhase = t - idx;
      if (idx !== lastBeatIdx) { beatCount += 1; lastBeatIdx = idx; }
      barPhase = (((idx % 4) + 4) % 4 + beatPhase) / 4;
    }
    return { energy: silent ? 0 : loud, hit: silent ? 0 : hit, bpm: locked ? bpm : 0, confidence, beatPhase, barPhase, beat: beatCount, presence };
  }

  return { update, reset() { prev = null; peak = 0.2; floor = 0; loud = 0; presence = 0; for (const b of bands) { b.hist.length = 0; b.lastOnset = -1e9; } lastOnsetMs = -1e9; curve.fill(0); lowCurve.fill(0); curveCount = 0; curveClock = 0; bpm = 0; confidence = 0; locked = false; hit = 0; beatCount = 0; lastBeatIdx = -1; } };
}
