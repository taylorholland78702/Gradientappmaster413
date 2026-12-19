import { useCallback, useSyncExternalStore } from 'react';

// "Noise floor": how much steady background sound (room tone, fan hiss, a noisy mic) the picture ignores, 0 (hears everything) to
// 1 (ignores a lot). Each band's level has this much taken off before anything else reads it, so a quiet room settles to still
// while real music, a beat or a voice still moves it. It describes your room and mic, not a look, so it is kept per device like
// Sync delay and never changes a saved preset or an export.
const KEY = 'wavNoiseFloor';
export const NOISE_FLOOR_MAX_CUT = 0.3; // at 1, the lowest 30% of the analyser's range is dropped

const clamp = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
function read(): number {
  try { const s = localStorage.getItem(KEY); if (s !== null) return clamp(Number(s)); } catch { /* storage blocked: fall through */ }
  return 0;
}

let value = read();
const listeners = new Set<() => void>();
export function setNoiseFloor(v: number): void {
  const n = Math.round(clamp(v) * 100) / 100;
  if (n === value) return;
  value = n;
  try { localStorage.setItem(KEY, String(n)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getNoiseFloor = (): number => value;
const subscribe = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** A band level (0-1) with the noise floor taken off and the rest stretched back to 0-1. */
export function gateLevel(level: number, floorSetting: number): number {
  const cut = clamp(floorSetting) * NOISE_FLOOR_MAX_CUT;
  if (cut <= 0) return level;
  return Math.max(0, (level - cut) / (1 - cut));
}

export function useNoiseFloor(): [number, (v: number) => void] {
  const v = useSyncExternalStore(subscribe, getNoiseFloor, () => 0);
  const set = useCallback((n: number) => setNoiseFloor(n), []);
  return [v, set];
}
