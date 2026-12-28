// Level, loudness and stereo of whatever is playing, measured as mastering meters do (ITU-R BS.1770-4, EBU R 128).
const FLOOR = -70; // quieter than this never counts towards the whole song's loudness
const BIN = 0.1, BINS = 900; // 90 LU above the floor

export const toDb = (amp: number): number => (amp > 0 ? 20 * Math.log10(amp) : -Infinity);
const toLufs = (power: number): number => (power > 0 ? -0.691 + 10 * Math.log10(power) : -Infinity);

/** The two filters that make loudness follow the ear: a lift at the top for the head, and less of the lowest bass. */
function weighting(rate: number): number[][] {
  let k = Math.tan((Math.PI * 1681.974450955533) / rate), q = 0.7071752369554196;
  const high = 10 ** (3.999843853973347 / 20), mid = high ** 0.4996667741545416;
  let a0 = 1 + k / q + k * k;
  const shelf = [(high + (mid * k) / q + k * k) / a0, (2 * (k * k - high)) / a0, (high - (mid * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0];
  k = Math.tan((Math.PI * 38.13547087602444) / rate); q = 0.5003270373238773;
  a0 = 1 + k / q + k * k;
  return [shelf, [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]];
}

export interface MeterReading {
  /** Whether sound is arriving at all. */
  active: boolean;
  /** The loudest sample of each side just now, falling back slowly, and the highest since Reset. 1 is full scale. */
  level: [number, number]; peak: [number, number];
  /** LUFS over the last 0.4 s, the last 3 s and since Reset. -Infinity: silence, or not heard for long enough. */
  momentary: number; shortTerm: number; integrated: number;
  /** 1: both sides alike. 0: unrelated. Below: they cancel out in mono. */
  correlation: number;
  /** The share of the sound that differs between the sides, 0 to 1. */
  width: number;
}
/** The stereo in a word or two. */
export const describeStereo = (r: Pick<MeterReading, 'active' | 'correlation' | 'width' | 'level'>): string =>
  !r.active ? 'Waiting for sound'
    : r.correlation < -0.1 ? 'Partly cancels out in mono'
    : r.width < 0.02 ? 'Mono'
    // The same sound on both sides, only louder on one: off center, not wide.
    : r.correlation > 0.98 ? (r.level[0] > r.level[1] ? 'Mono, leans left' : 'Mono, leans right')
    : r.width < 0.2 ? 'Narrow' : r.width < 0.4 ? 'Wide' : 'Very wide';
const nothing = (): MeterReading => ({ active: false, level: [0, 0], peak: [0, 0], momentary: -Infinity, shortTerm: -Infinity, integrated: -Infinity, correlation: 1, width: 0 });

/** Pairs of samples kept for the stereo picture. */
export const PAIRS = 1024;
const FALL_DB = 24; // a second
const STEREO_SEC = 0.3;

export class LoudnessMeter {
  reading = nothing();
  readonly pairs = new Float32Array(PAIRS * 2);
  private pairAt = 0;
  private rate = 0;
  private filters: number[][] = [];
  private memory = new Float64Array(8);
  private steps: number[] = []; // power of each tenth of a second, newest last, 3 s of them
  private sum = 0; private count = 0;
  private loud = { count: new Float64Array(BINS), power: new Float64Array(BINS) };
  private stereo = { lr: 0, ll: 0, rr: 0 };

  /** Starts the highest level and the whole song's loudness again. */
  reset(): void {
    this.loud.count.fill(0); this.loud.power.fill(0);
    this.steps = []; this.sum = 0; this.count = 0;
    this.reading = { ...this.reading, peak: [0, 0], momentary: -Infinity, shortTerm: -Infinity, integrated: -Infinity };
  }
  /** Nothing is arriving any more. What was measured since Reset stays. */
  stop(): void {
    if (!this.reading.active) return;
    this.steps = []; this.sum = 0; this.count = 0;
    this.memory.fill(0); this.pairs.fill(0); this.stereo = { lr: 0, ll: 0, rr: 0 };
    this.reading = { ...nothing(), peak: this.reading.peak, integrated: this.reading.integrated };
  }

  /** `peaks`: the true highest samples, when what is passed in has been cut off at full scale or thinned out. */
  push(left: Float32Array, right: Float32Array, rate: number, peaks?: readonly number[]): void {
    const n = left.length;
    if (!n || !(rate > 0)) return;
    if (rate !== this.rate) { this.rate = rate; this.filters = weighting(rate); this.memory.fill(0); this.steps = []; this.sum = 0; this.count = 0; }
    const [[b0, b1, b2, a1, a2], [, , , c1, c2]] = this.filters, m = this.memory, step = Math.round(rate / 10), s = this.stereo;
    const keep = Math.exp(-1 / (STEREO_SEC * rate));
    let topL = 0, topR = 0;
    for (let i = 0; i < n; i++) {
      const l = left[i], r = right[i];
      topL = Math.max(topL, Math.abs(l)); topR = Math.max(topR, Math.abs(r));
      s.lr = s.lr * keep + l * r; s.ll = s.ll * keep + l * l; s.rr = s.rr * keep + r * r;
      let x = b0 * l + m[0]; m[0] = b1 * l - a1 * x + m[1]; m[1] = b2 * l - a2 * x;
      let y = x + m[2]; m[2] = -2 * x - c1 * y + m[3]; m[3] = x - c2 * y;
      this.sum += y * y;
      x = b0 * r + m[4]; m[4] = b1 * r - a1 * x + m[5]; m[5] = b2 * r - a2 * x;
      y = x + m[6]; m[6] = -2 * x - c1 * y + m[7]; m[7] = x - c2 * y;
      this.sum += y * y;
      if (++this.count >= step) this.endStep();
    }
    for (let i = Math.max(0, n - PAIRS); i < n; i++) { this.pairs[this.pairAt * 2] = left[i]; this.pairs[this.pairAt * 2 + 1] = right[i]; this.pairAt = (this.pairAt + 1) % PAIRS; }

    const now = this.reading, fall = 10 ** ((-FALL_DB * n) / rate / 20);
    const heardL = peaks?.[0] ?? topL, heardR = peaks?.[1] ?? topR;
    now.active = true;
    now.level = [Math.max(heardL, now.level[0] * fall), Math.max(heardR, now.level[1] * fall)];
    now.peak = [Math.max(heardL, now.peak[0]), Math.max(heardR, now.peak[1])];
    const both = s.ll + s.rr, alike = Math.sqrt(s.ll * s.rr);
    // Too quiet to tell: rest in the middle of the picture.
    const isHeard = both > 1e-6;
    now.correlation = isHeard && alike > 0 ? Math.max(-1, Math.min(1, s.lr / alike)) : isHeard ? 0 : 1;
    const mid = Math.sqrt(Math.max(0, both + 2 * s.lr)), side = Math.sqrt(Math.max(0, both - 2 * s.lr));
    now.width = isHeard ? side / (mid + side) : 0;
  }

  private endStep(): void {
    this.steps.push(this.sum / this.count);
    this.sum = 0; this.count = 0;
    if (this.steps.length > 30) this.steps.shift();
    const last = (k: number) => { let t = 0; for (let i = this.steps.length - k; i < this.steps.length; i++) t += this.steps[i]; return t / k; };
    if (this.steps.length < 4) return;
    const power = last(4), lufs = toLufs(power);
    this.reading.momentary = lufs;
    this.reading.shortTerm = this.steps.length >= 30 ? toLufs(last(30)) : -Infinity;
    if (!(lufs > FLOOR)) return;
    const bin = Math.min(BINS - 1, Math.floor((lufs - FLOOR) / BIN));
    this.loud.count[bin]++; this.loud.power[bin] += power;
    // The song's loudness leaves out silence, then everything more than 10 LU quieter than the rest.
    const mean = (from: number) => { let c = 0, p = 0; for (let i = from; i < BINS; i++) { c += this.loud.count[i]; p += this.loud.power[i]; } return c ? p / c : 0; };
    this.reading.integrated = toLufs(mean(Math.max(0, Math.round((toLufs(mean(0)) - 10 - FLOOR) / BIN))));
  }
}
export const meter = new LoudnessMeter();
