import { getAudioSyncMs } from '../hooks/useAudioSync';

const FFT = 2048, KEEP = 65536; // KEEP is over a second at any rate the plugin sends, which covers the longest Sync delay
const MIN_DB = -100, MAX_DB = -30; // the Web Audio analyser's own defaults
/** No sound for this long means the music program has stopped sending, not that the last note is still ringing. */
const STALE_MS = 150;

/** In place, for a length that is a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const r = re[i]; re[i] = re[j]; re[j] = r; const m = im[i]; im[i] = im[j]; im[j] = m; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = (-2 * Math.PI) / len;
    for (let k = 0; k < half; k++) {
      const c = Math.cos(step * k), s = Math.sin(step * k);
      for (let i = k; i < n; i += len) {
        const b = i + half, r = re[b] * c - im[b] * s, m = re[b] * s + im[b] * c;
        re[b] = re[i] - r; im[b] = im[i] - m; re[i] += r; im[i] += m;
      }
    }
  }
}

const WINDOW = Float64Array.from({ length: FFT }, (_, i) => 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / FFT) + 0.08 * Math.cos((4 * Math.PI * i) / FFT));

/** Gives the sound the plugin receives in the same form as an AnalyserNode with smoothing off, so everything that listens works on it
 *  unchanged. It needs no AudioContext: a web view may keep one asleep until the first click. */
export class HostAnalyser {
  readonly fftSize = FFT;
  readonly frequencyBinCount = FFT / 2;
  readonly context = { sampleRate: 48000 };
  private kept = new Float32Array(KEEP);
  private written = 0;
  private lastAt = -Infinity;
  private wave = new Float32Array(FFT);
  private db = new Float32Array(FFT / 2);
  private doneFor = '';

  constructor(private now: () => number = () => performance.now(), private delayMs: () => number = getAudioSyncMs) {}

  write(samples: Float32Array, rate: number, at: number): void {
    this.context.sampleRate = rate;
    for (let i = 0; i < samples.length; i++) this.kept[(this.written + i) % KEEP] = samples[i];
    this.written += samples.length;
    this.lastAt = at;
  }

  /** The newest sound, for what needs more of it at once. Silence when the music program has stopped. */
  lastSound(seconds: number): Float32Array {
    const out = new Float32Array(Math.min(KEEP, Math.round(seconds * this.context.sampleRate)));
    if (this.now() - this.lastAt <= STALE_MS) for (let i = 0, from = this.written - out.length; i < out.length; i++) out[i] = from + i < 0 ? 0 : this.kept[(from + i) % KEEP];
    return out;
  }

  private readWave(): boolean {
    const isStale = this.now() - this.lastAt > STALE_MS;
    const delay = Math.min(KEEP - FFT, Math.round((this.delayMs() / 1000) * this.context.sampleRate));
    const key = isStale ? 'silent' : `${this.written}:${delay}`;
    if (key === this.doneFor) return false;
    this.doneFor = key;
    const from = this.written - delay - FFT;
    for (let i = 0; i < FFT; i++) this.wave[i] = isStale || from + i < 0 ? 0 : this.kept[(from + i) % KEEP];
    return true;
  }
  private spectrum(): Float32Array {
    if (this.readWave()) this.isSpectrumOld = true;
    if (this.isSpectrumOld) {
      this.isSpectrumOld = false;
      const re = new Float64Array(FFT), im = new Float64Array(FFT);
      for (let i = 0; i < FFT; i++) re[i] = this.wave[i] * WINDOW[i];
      fft(re, im);
      for (let i = 0; i < FFT / 2; i++) this.db[i] = 20 * Math.log10(Math.hypot(re[i], im[i]) / FFT);
    }
    return this.db;
  }
  private isSpectrumOld = true;

  getFloatFrequencyData(out: Float32Array): void { out.set(this.spectrum().subarray(0, out.length)); }
  getByteFrequencyData(out: Uint8Array): void {
    const db = this.spectrum();
    for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(255, Math.floor(((db[i] - MIN_DB) * 255) / (MAX_DB - MIN_DB))));
  }
  getFloatTimeDomainData(out: Float32Array): void { if (this.readWave()) this.isSpectrumOld = true; out.set(this.wave.subarray(0, out.length)); }
  getByteTimeDomainData(out: Uint8Array): void {
    if (this.readWave()) this.isSpectrumOld = true;
    for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(255, Math.floor(128 * (1 + this.wave[i]))));
  }
}
