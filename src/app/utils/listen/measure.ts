import { EAR_RATE, EAR_SAMPLES } from './ear';

/** Brings the last second or so of sound to the rate the ear takes, with what it could not hear anyway filtered out first. */
export function resample(wave: Float32Array, rate: number): Float32Array {
  const step = rate / EAR_RATE, out = new Float32Array(EAR_SAMPLES), half = Math.ceil(8 * step), cut = Math.min(1, 1 / step);
  // The newest sound is at the end.
  const from = wave.length - 1 - (EAR_SAMPLES - 1) * step;
  if (step === 1) { for (let i = 0; i < EAR_SAMPLES; i++) out[i] = wave[from + i] ?? 0; return out; }
  for (let i = 0; i < EAR_SAMPLES; i++) {
    const at = from + i * step, mid = Math.floor(at);
    let sum = 0, all = 0;
    for (let k = mid - half + 1; k <= mid + half; k++) {
      const d = at - k, x = Math.PI * d * cut, w = (d === 0 ? 1 : Math.sin(x) / x) * (0.5 + 0.5 * Math.cos((Math.PI * d) / (half + 1)));
      sum += (wave[k] ?? 0) * w; all += w;
    }
    out[i] = all ? sum / all : 0;
  }
  return out;
}

export interface Measured { /** How loud, in dB below the loudest there is. */ db: number; /** Low and round (0) to high and sharp (1). */ bright: number; /** Still (0) to full of hits (1). */ busy: number }

const MELS = 64;
/** What can be measured without knowing what the sound is. `mel` is its log-mel picture. */
export function measure(wave: Float32Array, mel: Float32Array): Measured {
  let sum = 0;
  for (let i = 0; i < wave.length; i++) sum += wave[i] * wave[i];
  const frames = mel.length / MELS;
  let weight = 0, where = 0, rise = 0;
  for (let f = 0; f < frames; f++) for (let m = 0; m < MELS; m++) {
    const v = mel[f * MELS + m], p = Math.exp(v);
    weight += p; where += p * m;
    if (f) rise += Math.max(0, v - mel[(f - 1) * MELS + m] - 0.25);
  }
  const unit = (v: number, lo: number, hi: number) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return { db: 10 * Math.log10(sum / wave.length + 1e-10), bright: unit(weight ? where / weight : 0, 12, 36), busy: rise / ((frames - 1) * MELS) };
}
