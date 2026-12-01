// The live sound itself, for gradients that draw it (Spectrum Bars, Scope, Ring). Updated each frame by useAudioSpectrum, read by the
// style-field shaders as two small uniform arrays. When no sound is arriving `active` is false and the shaders animate a stand-in.
export const SPEC_BANDS = 32;
export const WAVE_POINTS = 64;
export interface AudioSpectrum { active: boolean; bands: Float32Array; wave: Float32Array; level: number }
export const audioSpectrum: AudioSpectrum = { active: false, bands: new Float32Array(SPEC_BANDS), wave: new Float32Array(WAVE_POINTS), level: 0 };

/** Bin edges for `count` log-spaced bands between loHz and hiHz, for an analyser with `bins` bins covering 0..sampleRate/2. */
export function bandEdges(bins: number, sampleRate: number, count = SPEC_BANDS, loHz = 40, hiHz = 12000): number[] {
  const hz = (i: number) => loHz * Math.pow(hiHz / loHz, i / count);
  const bin = (f: number) => Math.max(0, Math.min(bins - 1, Math.round((f / (sampleRate / 2)) * bins)));
  const edges: number[] = [];
  for (let i = 0; i <= count; i++) edges.push(bin(hz(i)));
  // every band holds at least one bin and they rise strictly, so a low-resolution analyser still fills all of them
  for (let i = 1; i <= count; i++) if (edges[i] <= edges[i - 1]) edges[i] = Math.min(bins, edges[i - 1] + 1);
  return edges;
}

/** Fills `out` (0-1 per band) from byte frequency data, levelled by a slow peak so quiet and loud music both fill the range. */
export function summarizeSpectrum(freq: ArrayLike<number>, edges: number[], out: Float32Array, state: { peak: number }, dt = 16): void {
  const count = edges.length - 1;
  let frameMax = 0;
  const raw = new Float32Array(count);
  for (let b = 0; b < count; b++) {
    let sum = 0, n = 0;
    for (let i = edges[b]; i < Math.max(edges[b + 1], edges[b] + 1); i++) { sum += freq[i] ?? 0; n++; }
    raw[b] = n ? sum / n / 255 : 0;
    if (raw[b] > frameMax) frameMax = raw[b];
  }
  state.peak = Math.max(frameMax, state.peak * Math.exp(-dt / 6000), 0.08);
  for (let b = 0; b < count; b++) {
    const v = Math.min(1, raw[b] / state.peak);
    // fast to rise, slower to fall, so bars jump and settle
    out[b] = v > out[b] ? out[b] + (v - out[b]) * 0.7 : out[b] + (v - out[b]) * 0.18;
  }
}

/** Down-samples the time-domain bytes (128 = zero) into `out` as -1..1. */
export function summarizeWave(timeData: ArrayLike<number>, out: Float32Array): void {
  const n = out.length, step = timeData.length / n;
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0; const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step));
    for (let j = a; j < b; j++) { s += ((timeData[j] ?? 128) - 128) / 128; c++; }
    out[i] = c ? s / c : 0;
  }
}
