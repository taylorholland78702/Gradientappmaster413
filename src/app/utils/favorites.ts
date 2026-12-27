import { useSyncExternalStore } from 'react';

// The scenes someone starred in the scene browser, newest first. Kept on this device.
const KEY = 'wavFavorites';
const MAX = 500;

export function readFavorites(raw: string | null): string[] {
  try {
    const list = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? [...new Set(list.filter((k): k is string => typeof k === 'string'))].slice(0, MAX) : [];
  } catch { return []; }
}
export const toggled = (list: string[], key: string): string[] => (list.includes(key) ? list.filter(k => k !== key) : [key, ...list].slice(0, MAX));

let value: string[] = (() => { try { return readFavorites(localStorage.getItem(KEY)); } catch { return []; } })();
const listeners = new Set<() => void>();
export function toggleFavorite(key: string): void {
  value = toggled(value, key);
  try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useFavorites = (): string[] => useSyncExternalStore(subscribe, () => value, () => value);
