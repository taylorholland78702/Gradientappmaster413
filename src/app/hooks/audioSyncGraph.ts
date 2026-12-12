import { AUDIO_SYNC_MAX_MS } from './useAudioSync';

// Wires one audio source for analysis: source -> delay -> analyser. Everything the app reads (bands, onsets, BPM, the spectrum)
// comes from the analyser, so delaying here delays all of it together, while what is heard is untouched. If the source should
// also be heard it goes straight to `output`, not through the delay.
export interface GraphNodes {
  connect(dest: unknown): unknown;
}
export interface GraphContext<D> {
  createDelay(maxDelayTime: number): D;
  currentTime: number;
}
export interface DelayLike extends GraphNodes {
  delayTime: { value: number; setTargetAtTime(v: number, t: number, tc: number): unknown };
}
export function wireAnalysis<D extends DelayLike>(ctx: GraphContext<D>, source: GraphNodes, analyser: unknown, output: unknown | null, delayMs: number): D {
  const delay = ctx.createDelay(AUDIO_SYNC_MAX_MS / 1000 + 0.1);
  delay.delayTime.value = delayMs / 1000;
  source.connect(delay);
  delay.connect(analyser);
  if (output) source.connect(output);
  return delay;
}
// Moves an already-wired delay to a new value without a click or a jump (only the analysis hears it, but a glide still avoids
// a burst of false onsets).
export function setDelayMs<D extends DelayLike>(delay: D | null, ctx: { currentTime: number } | null, ms: number): void {
  if (!delay || !ctx) return;
  delay.delayTime.setTargetAtTime(ms / 1000, ctx.currentTime, 0.05);
}
