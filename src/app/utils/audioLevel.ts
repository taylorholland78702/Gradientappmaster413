// A plain level meter for the sound a take will record, independent of the reactivity settings (a band at zero sensitivity
// would otherwise look like silence).

/** RMS of a block of samples (0-1). */
export function rms(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return samples.length ? Math.sqrt(sum / samples.length) : 0;
}
/** Peak of a block of samples (0-1). */
export function peak(samples: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < samples.length; i++) { const a = Math.abs(samples[i]); if (a > m) m = a; }
  return m;
}
/** Meter position 0-1 for an RMS level: -60 dBFS is empty, 0 dBFS is full. */
export function levelToMeter(level: number): number {
  if (level <= 0) return 0;
  const db = 20 * Math.log10(level);
  return Math.max(0, Math.min(1, (db + 60) / 60));
}

export type AudioStatus = 'no-source' | 'silent' | 'hot' | 'ok';
export const SILENT_AFTER_MS = 2000;
export const SILENT_METER = 0.08; // about -55 dBFS
export const HOT_PEAK = 0.99;

/** What to tell the person about the sound a take would record. */
export function audioStatus(hasSource: boolean, meter: number, silentForMs: number, recentPeak: number): AudioStatus {
  if (!hasSource) return 'no-source';
  if (recentPeak >= HOT_PEAK) return 'hot';
  if (meter < SILENT_METER && silentForMs >= SILENT_AFTER_MS) return 'silent';
  return 'ok';
}
export const AUDIO_STATUS_TEXT: Record<AudioStatus, string> = {
  'no-source': 'No sound source. A take will have no audio. Pick Tab audio, a mic or a file in the Audio panel.',
  'silent': 'No sound is arriving. Check the music is playing and the right source is chosen.',
  'hot': 'The sound is peaking. Turn the music down a little, or it will distort in the clip.',
  'ok': 'Sound is arriving.',
};
