import { useCallback, useSyncExternalStore } from 'react';

// How one gradient hands over to the next (Shuffle, Auto Shuffle, picking a new one):
//  - fade: the old picture dissolves away (the default, as it has always been),
//  - push: the new picture pushes the old one out from a side, a different side each time,
//  - snap: a hard cut with no blending at all (and Auto Shuffle lands it on a kick when there is sound).
// Kept per device like Calm and Reduce flashing (how you like to watch, not part of a look), so it never changes a saved
// preset or an export. It lives in a small store so the drawing code and the Auto Shuffle popout can both read it.
export type SwitchTransition = 'fade' | 'push' | 'snap';
export const SWITCH_TRANSITIONS: { id: SwitchTransition; label: string; hint: string }[] = [
  { id: 'fade', label: 'Fade', hint: 'The old picture dissolves into the new one' },
  { id: 'push', label: 'Push', hint: 'The new picture pushes the old one out from a side' },
  { id: 'snap', label: 'Snap', hint: 'A hard cut with no blending; Auto Shuffle waits for the next kick when there is sound' },
];
const KEY = 'wavSwitchTransition';
const valid = (v: unknown): v is SwitchTransition => v === 'fade' || v === 'push' || v === 'snap';

function read(): SwitchTransition {
  try { const s = localStorage.getItem(KEY); if (valid(s)) return s; } catch { /* storage blocked: fall through */ }
  return 'fade';
}
let value: SwitchTransition = read();
const listeners = new Set<() => void>();
export function setSwitchTransition(next: SwitchTransition): void {
  if (!valid(next) || next === value) return;
  value = next;
  try { localStorage.setItem(KEY, next); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
// The current setting, for drawing code that has no access to the app's state. Cheap enough to call every frame.
export const getSwitchTransition = (): SwitchTransition => value;

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useSwitchTransition(): [SwitchTransition, (v: SwitchTransition) => void] {
  const v = useSyncExternalStore(subscribe, getSwitchTransition, () => 'fade' as SwitchTransition);
  const set = useCallback((n: SwitchTransition) => setSwitchTransition(n), []);
  return [v, set];
}

// Push geometry. The old picture leaves in direction `dir` (left, up, right, down, in turn) and the new one comes in from
// the opposite edge, both following the same ease so the seam between them stays put. `p` runs 0 (start) to 1 (done).
export const PUSH_MS = 520;
const DIRS: [number, number][] = [[-1, 0], [0, -1], [1, 0], [0, 1]];
export const pushEase = (p: number): number => {
  const c = Math.min(1, Math.max(0, p));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
export function pushOffsets(p: number, dirIndex: number, w: number, h: number): { old: [number, number]; next: [number, number] } {
  const [dx, dy] = DIRS[((dirIndex % 4) + 4) % 4];
  const e = pushEase(p);
  return { old: [dx * e * w, dy * e * h], next: [-dx * (1 - e) * w, -dy * (1 - e) * h] };
}

// Snap lands on the beat: when Auto Shuffle is due, and the style is Snap, and there is sound to follow, it holds the
// change until the next kick, but never longer than this, so a quiet stretch can't stall the shuffle.
export const SNAP_MAX_WAIT_MS = 1500;
export const shouldWaitForKick = (style: SwitchTransition, audioActive: boolean): boolean => style === 'snap' && audioActive;
