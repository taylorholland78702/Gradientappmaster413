import { useCallback, useSyncExternalStore } from 'react';

// "GIF loop": 0 = the GIF records until you press the button again (as before); otherwise it records that many seconds and
// blends the end into the start, so the clip repeats without a visible jump. Kept per device, like the other export settings.
const KEY = 'wavGifLoopSeconds';
export const GIF_LOOP_LENGTHS = [0, 3, 5, 8] as const;
export type GifLoopLength = (typeof GIF_LOOP_LENGTHS)[number];

// How long the end is blended into the start, in seconds (kept within a third of the clip so short loops still move).
export const loopBlendSeconds = (len: number): number => Math.min(1, len / 3);

function read(): GifLoopLength {
  try {
    const n = Number(localStorage.getItem(KEY));
    return (GIF_LOOP_LENGTHS as readonly number[]).includes(n) ? (n as GifLoopLength) : 0;
  } catch { return 0; }
}
let value: GifLoopLength = read();
const listeners = new Set<() => void>();
export function setGifLoop(v: GifLoopLength): void {
  if (v === value) return;
  value = v;
  try { localStorage.setItem(KEY, String(v)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getGifLoop = (): GifLoopLength => value;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useGifLoop(): [GifLoopLength, (v: GifLoopLength) => void] {
  const v = useSyncExternalStore(subscribe, getGifLoop, () => 0 as GifLoopLength);
  const set = useCallback((n: GifLoopLength) => setGifLoop(n), []);
  return [v, set];
}

// out = tail * (1 - w) + head * w, for w from 0 (all tail) to 1 (all head). Writes into `tail` in place.
export function blendInto(tail: Uint8ClampedArray, head: Uint8ClampedArray, w: number): void {
  const a = Math.max(0, Math.min(1, w));
  for (let i = 0; i < tail.length; i++) tail[i] = tail[i] * (1 - a) + head[i] * a;
}
