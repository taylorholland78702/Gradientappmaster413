// The ear: a small sound-recognizing network (YAMNet by Google, Apache 2.0, see public/listen/NOTICE.txt) run in plain JavaScript,
// so nothing is sent anywhere and nothing extra is installed. It takes about a second of sound and says how likely each class is
// (music, speech, piano, reggae, ...). public/listen/ear.bin holds its weights, packed by scripts/build-ear.py.

export const EAR_RATE = 16000;
/** Samples it takes at a time: 96 frames of 25 ms, one every 10 ms. */
export const EAR_SAMPLES = 15600;
const FRAMES = 96, MELS = 64, WINDOW = 400, HOP = 160, FFT = 512, BINS = FFT / 2 + 1;
const FILTERS = [64, 128, 128, 256, 256, 512, 512, 512, 512, 512, 512, 1024, 1024];
const STRIDES = [1, 2, 1, 2, 1, 2, 1, 1, 1, 1, 1, 2, 1];

/** Which of the network's 521 classes were kept, in order (KEEP in scripts/build-ear.py). */
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
export const EAR_CLASSES: readonly number[] = [...range(0, 36), ...range(61, 65), ...range(132, 277), 494];

// ── Sound to picture ────────────────────────────────────────────────────────
const hann = Float32Array.from({ length: WINDOW }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WINDOW));
const melOf = (hz: number) => 1127 * Math.log(1 + hz / 700);
/** One triangular filter per mel band: where it starts and its weights. */
const melBank = (() => {
  const lo = melOf(125), hi = melOf(7500), edge = (i: number) => lo + ((hi - lo) * i) / (MELS + 1);
  return range(0, MELS).map(m => {
    const [a, b, c] = [edge(m), edge(m + 1), edge(m + 2)], w: number[] = [];
    let start = -1;
    for (let k = 1; k < BINS; k++) {
      const x = melOf((k * EAR_RATE) / FFT), v = Math.min((x - a) / (b - a), (c - x) / (c - b));
      if (v > 0) { if (start < 0) start = k; w.push(v); } else if (start >= 0) break;
    }
    return { start: Math.max(0, start), w: Float32Array.from(w) };
  });
})();

/** In-place radix-2 FFT. */
function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const a = re[i], b = im[i]; re[i] = re[j]; im[i] = im[j]; re[j] = a; im[j] = b; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const step = (-2 * Math.PI) / len, half = len >> 1;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos(step * k), wi = Math.sin(step * k);
      for (let i = k; i < n; i += len) {
        const j = i + half, xr = re[j] * wr - im[j] * wi, xi = re[j] * wi + im[j] * wr;
        re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi;
      }
    }
  }
}

/** The log-mel picture of a stretch of 16 kHz sound that the network looks at: 96 frames of 64 bands. */
export function logMel(wave: Float32Array): Float32Array {
  const out = new Float32Array(FRAMES * MELS), re = new Float32Array(FFT), im = new Float32Array(FFT);
  for (let f = 0; f < FRAMES; f++) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < WINDOW; i++) re[i] = (wave[f * HOP + i] ?? 0) * hann[i];
    fft(re, im);
    for (let k = 0; k < BINS; k++) re[k] = Math.hypot(re[k], im[k]);
    for (let m = 0; m < MELS; m++) {
      const { start, w } = melBank[m];
      let s = 0;
      for (let i = 0; i < w.length; i++) s += w[i] * re[start + i];
      out[f * MELS + m] = Math.log(s + 0.001);
    }
  }
  return out;
}

// ── The network ─────────────────────────────────────────────────────────────
interface Layer { w: Float32Array; b: Float32Array }
export interface EarAnswer { scores: Float32Array; embedding: Float32Array }

/** How much to pad before the first row or column, as the network was trained ("same" padding). */
const padOf = (n: number, stride: number) => Math.max(0, (Math.ceil(n / stride) - 1) * stride + 3 - n) >> 1;

/** Reads the packed weights. */
export function loadEar(file: ArrayBuffer): (mel: Float32Array) => EarAnswer {
  const head = new DataView(file);
  if (file.byteLength < 12 || head.getUint32(0, false) !== 0x45415231 || head.getUint32(8, true) !== EAR_CLASSES.length) throw new Error('Not an ear file');
  const count = head.getUint32(4, true), floats = new Float32Array(file.slice(12, 12 + count * 4)), ints = new Int8Array(file, 12 + count * 4);
  let f = 0, q = 0;
  const read = (rows: number, outs: number): Layer => {
    const scale = floats.subarray(f, f + outs), b = floats.subarray(f + outs, f + 2 * outs), w = new Float32Array(rows * outs);
    for (let r = 0; r < rows; r++) for (let o = 0; o < outs; o++) w[r * outs + o] = ints[q + r * outs + o] * scale[o];
    f += 2 * outs; q += rows * outs;
    return { w, b };
  };
  const first = read(9, 32);
  let ch = 32;
  const blocks = FILTERS.map((out, i) => { const b = { depth: read(9, ch), point: read(ch, out), ins: ch, out, stride: STRIDES[i] }; ch = out; return b; });
  const last = read(1024, EAR_CLASSES.length);
  if (q !== ints.length) throw new Error('The ear file is cut short');

  /** Multiplies every pixel's channels by a table, adds the bias and drops what is negative. */
  const mix = (x: Float32Array, pixels: number, ins: number, outs: number, { w, b }: Layer): Float32Array => {
    const y = new Float32Array(pixels * outs), row = new Float32Array(outs);
    for (let p = 0; p < pixels; p++) {
      row.set(b);
      for (let i = 0; i < ins; i++) {
        const v = x[p * ins + i];
        if (v === 0) continue;
        const at = i * outs;
        for (let o = 0; o < outs; o++) row[o] += v * w[at + o];
      }
      const to = p * outs;
      for (let o = 0; o < outs; o++) if (row[o] > 0) y[to + o] = row[o];
    }
    return y;
  };
  /** A 3 by 3 filter over the picture: one per channel, or (the first layer) from one channel to all of them. */
  const slide = (x: Float32Array, h: number, wd: number, ins: number, outs: number, stride: number, { w, b }: Layer) => {
    const oh = Math.ceil(h / stride), ow = Math.ceil(wd / stride), py = padOf(h, stride), px = padOf(wd, stride);
    const y = new Float32Array(oh * ow * outs), row = new Float32Array(outs);
    for (let r = 0; r < oh; r++) for (let c = 0; c < ow; c++) {
      row.set(b);
      for (let ky = 0; ky < 3; ky++) {
        const sy = r * stride - py + ky;
        if (sy < 0 || sy >= h) continue;
        for (let kx = 0; kx < 3; kx++) {
          const sx = c * stride - px + kx;
          if (sx < 0 || sx >= wd) continue;
          const from = (sy * wd + sx) * ins, at = (ky * 3 + kx) * outs;
          if (ins === outs) for (let o = 0; o < outs; o++) row[o] += x[from + o] * w[at + o];
          else { const v = x[from]; for (let o = 0; o < outs; o++) row[o] += v * w[at + o]; }
        }
      }
      const to = (r * ow + c) * outs;
      for (let o = 0; o < outs; o++) if (row[o] > 0) y[to + o] = row[o];
    }
    return { y, h: oh, w: ow };
  };

  return mel => {
    let s: { y: Float32Array; h: number; w: number } = slide(mel, FRAMES, MELS, 1, 32, 2, first);
    for (const b of blocks) {
      const d = slide(s.y, s.h, s.w, b.ins, b.ins, b.stride, b.depth);
      s = { ...d, y: mix(d.y, d.h * d.w, b.ins, b.out, b.point) };
    }
    const pixels = s.h * s.w, embedding = new Float32Array(1024);
    for (let p = 0; p < pixels; p++) for (let o = 0; o < 1024; o++) embedding[o] += s.y[p * 1024 + o] / pixels;
    const scores = Float32Array.from(last.b);
    for (let i = 0; i < 1024; i++) { const v = embedding[i]; if (v) for (let o = 0; o < scores.length; o++) scores[o] += v * last.w[i * scores.length + o]; }
    for (let o = 0; o < scores.length; o++) scores[o] = 1 / (1 + Math.exp(-scores[o]));
    return { scores, embedding };
  };
}
