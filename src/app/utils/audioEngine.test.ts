import { describe, it, expect } from 'vitest';
import { createAudioEngine, type AudioEngineState } from './audioEngine';

// Synthetic music: a kick on every beat (low bins), hats on the off-beats (high bins), a steady pad and a noise floor.
function track(bpm: number, seconds: number, opts: { gainDb?: number; hats?: boolean; swing?: number; fps?: number; jitter?: number; offsetMs?: number; silent?: boolean } = {}) {
  const { gainDb = 0, hats = true, swing = 0, fps = 60, jitter = 3, offsetMs = 130, silent = false } = opts;
  const period = 60000 / bpm;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const frames: { t: number; spec: Float32Array; state?: AudioEngineState }[] = [];
  const beats: number[] = [];
  for (let b = 0; offsetMs + b * period < seconds * 1000; b++) beats.push(offsetMs + b * period);
  const eng = createAudioEngine();
  for (let t = 0; t < seconds * 1000; t += 1000 / fps) {
    const tt = t + (rnd() - 0.5) * jitter;
    const spec = new Float32Array(256);
    for (let i = 0; i < 256; i++) spec[i] = silent ? -100 : -88 + gainDb + rnd() * 3 + (i < 40 ? 6 : 0); // pad + noise
    if (!silent) {
      for (const bt of beats) {
        const since = tt - bt;
        if (since >= 0 && since < 400) { const env = Math.exp(-since / 70); for (let i = 1; i < 10; i++) spec[i] = Math.max(spec[i], -38 + gainDb - since * 0.01 + 0 * env - (1 - env) * 40); }
        if (hats) {
          const hs = tt - (bt + period / 2 + swing * period);
          if (hs >= 0 && hs < 120) { const env = Math.exp(-hs / 30); for (let i = 90; i < 160; i++) spec[i] = Math.max(spec[i], -60 + gainDb - (1 - env) * 30); }
        }
      }
    }
    frames.push({ t: tt, spec, state: eng.update(spec, tt) });
  }
  return { frames, beats, period };
}

const phaseErrMs = (frames: { t: number; state?: AudioEngineState }[], beats: number[], period: number, from: number) => {
  // the engine's beat phase 0 should coincide with real beats; measure the signed distance at the real beat times
  const errs: number[] = [];
  for (const bt of beats) {
    if (bt < from) continue;
    const f = frames.reduce((a, b) => (Math.abs(b.t - bt) < Math.abs(a.t - bt) ? b : a));
    const ph = f.state!.beatPhase; const e = (ph > 0.5 ? ph - 1 : ph) * period; errs.push(e);
  }
  return errs;
};

describe('audio engine', () => {
  for (const bpm of [90, 120, 140]) {
    it(`finds ${bpm} BPM and locks the beat within a tenth of a beat`, () => {
      const { frames, beats, period } = track(bpm, 14);
      const last = frames[frames.length - 1].state!;
      expect(Math.abs(last.bpm - bpm), `bpm ${last.bpm}`).toBeLessThan(bpm * 0.025);
      expect(last.confidence).toBeGreaterThan(0.2);
      const errs = phaseErrMs(frames, beats, period, 8000);
      const mean = errs.reduce((a, b) => a + Math.abs(b), 0) / errs.length;
      expect(mean, `mean phase error ${mean.toFixed(0)} ms of ${period.toFixed(0)}`).toBeLessThan(period * 0.12);
    });
  }

  it('hits on the kick: high at the beat, low between beats', () => {
    const { frames, beats } = track(120, 10);
    const at = (t: number) => frames.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)).state!;
    const onBeat = beats.filter(b => b > 4000 && b < 9500).map(b => Math.max(at(b + 20).hit, at(b + 40).hit));
    const between = beats.filter(b => b > 4000 && b < 9500).map(b => at(b + 215).hit);
    expect(onBeat.reduce((a, b) => a + b, 0) / onBeat.length).toBeGreaterThan(0.45);
    expect(between.reduce((a, b) => a + b, 0) / between.length).toBeLessThan(0.2);
  });

  it('auto-levels: music 25 dB quieter still moves the energy at least half as much', () => {
    const range = (gainDb: number) => { const { frames } = track(120, 12, { gainDb }); const e = frames.filter(f => f.t > 6000).map(f => f.state!.energy); return Math.max(...e) - Math.min(...e); };
    const loud = range(0), quiet = range(-25);
    expect(loud).toBeGreaterThan(0.4);
    // without levelling a signal this much lower would barely register (the swing would be a few hundredths)
    expect(quiet).toBeGreaterThan(0.2);
    expect(quiet).toBeGreaterThan(loud * 0.5);
  });

  it('reports nothing for silence: no energy, no hits, no tempo', () => {
    const { frames } = track(120, 8, { silent: true });
    for (const f of frames.slice(60)) { expect(f.state!.energy).toBeLessThan(0.05); expect(f.state!.hit).toBeLessThan(0.05); }
    expect(frames[frames.length - 1].state!.bpm).toBe(0);
  });

  it('keeps moving between beats: the beat phase runs smoothly 0 to 1 once locked', () => {
    const { frames } = track(120, 12);
    const ph = frames.filter(f => f.t > 8000).map(f => f.state!.beatPhase);
    const wraps = ph.filter((p, i) => i > 0 && p < ph[i - 1] - 0.5).length;
    expect(wraps).toBeGreaterThanOrEqual(5); // 120 BPM over about 4 s is about 8 beats
    const steps = ph.map((p, i) => (i ? ((p - ph[i - 1] + 1) % 1) : 0)).slice(1);
    expect(Math.max(...steps)).toBeLessThan(0.2); // never jumps a big way within a frame
  });

  it('survives a different frame rate and frame-time jitter', () => {
    const { frames } = track(128, 14, { fps: 30, jitter: 12 });
    const last = frames[frames.length - 1].state!;
    expect(Math.abs(last.bpm - 128)).toBeLessThan(5);
  });
});
