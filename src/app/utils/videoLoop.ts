// A video that repeats without a jump, made the way the looping GIF is: the first moment is recorded but held back, and faded into the
// last moment. The clip then starts right after the held part and ends on it, so its last frame leads into its first.

import { endMoveTake } from './sliderMoves';

/** The frames held back are kept as full pictures, so a looping video is at most this big (30 of them at 4K would be 1 GB). */
export const LOOP_MAX_EDGE = 1920;
/** Resizing the canvas restarts effects that build up over time (trails, feedback). They get this long before anything is recorded. */
export const LOOP_SETTLE_SEC = 0.7;
export const videoLoopBlend = (len: number, isPhone: boolean): number => Math.min(isPhone ? 0.5 : 1, len / 3);

/** Set before a take starts; sec 0 is an ordinary take. onEnd is called once the loop is complete. */
export const recordLoop: { sec: number; blend: number; onEnd: (() => void) | null } = { sec: 0, blend: 0, onEnd: null };
export const clearRecordLoop = (): void => { recordLoop.sec = 0; recordLoop.blend = 0; recordLoop.onEnd = null; endMoveTake(); };

export type LoopStep =
  | { do: 'wait' } | { do: 'hold' } | { do: 'end' }
  /** Encode at `at` seconds into the clip, with the frame held at `heldAt` over it at strength `mix`. */
  | { do: 'encode'; at: number; heldAt: number; mix: number };

/** What to do with the frame drawn `t` seconds into the take. `base` is when the first frame of the clip was drawn, or null before it. */
export function loopStep(t: number, base: number | null, len: number, blend: number): LoopStep {
  if (t < LOOP_SETTLE_SEC) return { do: 'wait' };
  if (base === null) return t < LOOP_SETTLE_SEC + blend ? { do: 'hold' } : { do: 'encode', at: 0, heldAt: 0, mix: 0 };
  const at = t - base;
  if (at >= len) return { do: 'end' };
  return { do: 'encode', at, heldAt: t - len, mix: Math.max(0, (at - (len - blend)) / blend) };
}

/** The held frame drawn nearest to time t. */
export function nearestHeld<T extends { t: number }>(held: T[], t: number): T | undefined {
  let best: T | undefined;
  for (const h of held) if (!best || Math.abs(h.t - t) < Math.abs(best.t - t)) best = h;
  return best;
}

/** The size of a looping take of the whole screen: its shape, long edge 1920, even sides (H.264 needs them). */
export function loopFrameSize(cssW: number, cssH: number): { w: number; h: number } {
  const k = LOOP_MAX_EDGE / Math.max(cssW, cssH, 1);
  const even = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2);
  return { w: even(cssW), h: even(cssH) };
}

/** The same join for the ffmpeg path, which has every frame at once: `len + blend` seconds in, `len` seconds out. */
export const loopFilter = (len: number, blend: number, fps: number): string => {
  const b = Math.round(blend * fps), n = Math.round(len * fps);
  return `[0:v]format=yuv420p,split[a][b];[a]trim=start_frame=${b}:end_frame=${b + n},setpts=PTS-STARTPTS,fps=${fps},settb=AVTB[body];`
    + `[b]trim=end_frame=${b},setpts=PTS-STARTPTS,fps=${fps},settb=AVTB[held];`
    + `[body][held]xfade=transition=fade:duration=${b / fps}:offset=${(n - b) / fps}[v]`;
};
