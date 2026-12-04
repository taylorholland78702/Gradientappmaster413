import { useCallback, useSyncExternalStore } from 'react';

// "Calm": one dial, 0 to 1, that takes the edge off the whole app. It is kept per device like Reduce flashing (how you like to
// watch, not part of a look), so it never changes a saved preset or what an export contains. At 0 nothing changes. As it rises:
//  - motion slows (every gradient and effect clock),
//  - the picture reacts less to sound,
//  - colour and contrast ease off a little,
//  - from CALM_FLASH_THRESHOLD up it also acts as Reduce flashing,
//  - and Shuffle holds back from its wildest looks.
// It lives in a small store, not a prop, so the drawing code and the popout can both read it without wiring through the app.
const KEY = 'wavCalm';
export const CALM_FLASH_THRESHOLD = 0.4;
export const CALM_PRESETS = [
  { id: 0, label: 'Off', title: 'The app as it is' },
  { id: 0.35, label: 'Gentle', title: 'A little slower and softer' },
  { id: 0.65, label: 'Calm', title: 'Slow, soft and quiet; flashing reduced' },
  { id: 1, label: 'Still', title: 'As slow and gentle as it goes' },
] as const;

// How much each part is eased at a given calm (1 = unchanged).
export const calmMotion = (c: number): number => 1 - 0.8 * c;
export const calmAudio = (c: number): number => 1 - 0.65 * c;
export const calmShuffleCap = (c: number): number => 1 - 0.7 * c;
export const calmFilter = (c: number): string => (c <= 0.01 ? 'none' : `saturate(${(1 - 0.3 * c).toFixed(3)}) contrast(${(1 - 0.15 * c).toFixed(3)})`);

const clamp = (v: number) => Math.max(0, Math.min(1, v));
function read(): number {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored !== null) { const v = Number(stored); if (Number.isFinite(v)) return clamp(v); }
  } catch { /* storage blocked: fall through */ }
  return 0;
}

let value = read();
const listeners = new Set<() => void>();
export function setCalm(next: number): void {
  const v = clamp(next);
  if (v === value) return;
  value = v;
  try { localStorage.setItem(KEY, String(v)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
// The current setting, for drawing code that has no access to the app's state. Cheap enough to call every frame.
export const getCalm = (): number => value;

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useCalm(): [number, (v: number) => void] {
  const v = useSyncExternalStore(subscribe, getCalm, () => 0);
  const set = useCallback((n: number) => setCalm(n), []);
  return [v, set];
}
