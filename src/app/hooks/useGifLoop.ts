import { useSyncExternalStore } from 'react';

// "GIF loop": 0 = the GIF records until you press the button again (as before); otherwise it records that many seconds and
// blends the end into the start, so the clip repeats without a visible jump. Kept per device, like the other export settings.
const KEY = 'wavGifLoopSeconds';
export const GIF_LOOP_LENGTHS = [0, 3, 5, 8] as const;
export type GifLoopLength = (typeof GIF_LOOP_LENGTHS)[number];

// How long the end is blended into the start, in seconds (kept within a third of the clip so short loops still move).
export const loopBlendSeconds = (len: number): number => Math.min(1, len / 3);

function loopSetting<T extends number>(key: string, lengths: readonly T[]) {
  let value = ((): T => {
    try { const n = Number(localStorage.getItem(key)); return lengths.find(l => l === n) ?? lengths[0]; } catch { return lengths[0]; }
  })();
  const listeners = new Set<() => void>();
  const get = (): T => value;
  const set = (v: T): void => {
    if (v === value) return;
    value = v;
    try { localStorage.setItem(key, String(v)); } catch { /* not saved this time */ }
    listeners.forEach(l => l());
  };
  const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
  const use = (): [T, (v: T) => void] => [useSyncExternalStore(subscribe, get, () => lengths[0]), set];
  return { get, set, use };
}
const gif = loopSetting<GifLoopLength>(KEY, GIF_LOOP_LENGTHS);
export const getGifLoop = gif.get;
export const setGifLoop = gif.set;
export const useGifLoop = gif.use;

// The same choice for Record video (see utils/videoLoop.ts).
export const VIDEO_LOOP_LENGTHS = [0, 5, 10, 15] as const;
export type VideoLoopLength = (typeof VIDEO_LOOP_LENGTHS)[number];
const video = loopSetting<VideoLoopLength>('wavVideoLoopSeconds', VIDEO_LOOP_LENGTHS);
export const getVideoLoop = video.get;
export const setVideoLoop = video.set;
export const useVideoLoop = video.use;

// out = tail * (1 - w) + head * w, for w from 0 (all tail) to 1 (all head). Writes into `tail` in place.
export function blendInto(tail: Uint8ClampedArray, head: Uint8ClampedArray, w: number): void {
  const a = Math.max(0, Math.min(1, w));
  for (let i = 0; i < tail.length; i++) tail[i] = tail[i] * (1 - a) + head[i] * a;
}
