import { useSyncExternalStore } from 'react';

/** The effect whose area is being painted on the picture, or null. */
let effect: string | null = null;
const listeners = new Set<() => void>();
export const getAreaPainting = () => effect;
export function setAreaPainting(next: string | null) { if (next === effect) return; effect = next; listeners.forEach(l => l()); }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useAreaPainting = () => useSyncExternalStore(subscribe, getAreaPainting, getAreaPainting);
