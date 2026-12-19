import { useCallback, useEffect, useSyncExternalStore } from 'react';

// "Keep screen awake": asks the browser not to dim or lock the screen while WĀV is open (Screen Wake Lock API). Handy on the
// Live output window and on a phone propped up as a light show. Kept per device like Calm, so it never touches a look or export.
// The browser drops the lock whenever the tab is hidden, so it is asked for again when the tab comes back.
const KEY = 'wavKeepAwake';

const read = (): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
let value = read();
const listeners = new Set<() => void>();
export function setKeepAwake(on: boolean): void {
  if (on === value) return;
  value = on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getKeepAwake = (): boolean => value;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

// Whether this browser can hold the screen awake at all (not every one can).
export const canKeepAwake = (): boolean => typeof navigator !== 'undefined' && 'wakeLock' in navigator;

export function useKeepAwakeSetting(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, getKeepAwake, () => false);
  return [on, useCallback((n: boolean) => setKeepAwake(n), [])];
}

// Mount once, high in the app: holds the lock while the setting is on and the tab is visible.
export function useKeepAwakeLock(): void {
  const on = useSyncExternalStore(subscribe, getKeepAwake, () => false);
  useEffect(() => {
    if (!on || !canKeepAwake()) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== 'visible' || sentinel) return;
      try {
        const s = await navigator.wakeLock.request('screen');
        if (cancelled) { void s.release(); return; }
        sentinel = s;
        s.addEventListener('release', () => { if (sentinel === s) sentinel = null; });
      } catch { /* refused (low battery, or not allowed): the next visibility change tries again */ }
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', acquire);
      if (sentinel) { void sentinel.release(); sentinel = null; }
    };
  }, [on]);
}
