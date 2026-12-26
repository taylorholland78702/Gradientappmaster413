import { useSyncExternalStore } from 'react';
import { lookSignature } from '../constants/readyLooks';

// The last looks you moved on from, newest first, so one that went by too fast can be tapped back. A look is added at the moment it is
// left (by Shuffle, or by loading another look), just as it was, with a small picture of it. Kept on this device only.
export const RECENT_MAX = 12;
const KEY = 'wavRecentLooks';
export interface RecentLook { id: string; url: string; data: Record<string, unknown> }

export function sanitizeRecent(raw: unknown): RecentLook[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r): r is RecentLook => !!r && typeof r === 'object' && typeof r.id === 'string' && typeof r.url === 'string'
    && r.url.startsWith('data:image/') && !!r.data && typeof r.data === 'object' && !Array.isArray(r.data)).slice(0, RECENT_MAX);
}

interface State { looks: RecentLook[]; /** The one that was tapped and is on screen now. */ current: string | null }
let state: State = { looks: (() => { try { return sanitizeRecent(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { return []; } })(), current: null };
const listeners = new Set<() => void>();
function set(next: State): void {
  if (next.looks !== state.looks) { try { localStorage.setItem(KEY, JSON.stringify(next.looks)); } catch { /* they last until the page closes */ } }
  state = next;
  listeners.forEach(l => l());
}
const sameKind = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  lookSignature({ ...a, targetColors: [] }) === lookSignature({ ...b, targetColors: [] });
let count = 0;
const newId = () => `${Date.now().toString(36)}-${count++}`;

/** Leaving the look on screen. Going to another recent one keeps the row in order, so it doesn't move under the finger. */
export function leaveLook(data: Record<string, unknown>, url: string | null, goingTo: string | null = null): void {
  if (!url) { set({ ...state, current: goingTo }); return; }
  const of = lookSignature(data);
  // Tapped back and then turned into something else: that is a look of its own, and the first one stays as it was.
  const known = state.looks.find(l => l.id === state.current && sameKind(l.data, data)) ?? state.looks.find(l => l.id !== goingTo && lookSignature(l.data) === of);
  const entry: RecentLook = { id: known?.id ?? newId(), url, data };
  const looks = known && goingTo
    ? state.looks.map(l => (l === known ? entry : l))
    : [entry, ...state.looks.filter(l => l !== known)];
  // The one being opened stays, even when the row is full.
  while (looks.length > RECENT_MAX) looks.splice(looks[looks.length - 1].id === goingTo ? looks.length - 2 : looks.length - 1, 1);
  set({ looks, current: goingTo });
}
/** Undo and redo change the look without going through here. */
export const forgetCurrentRecent = (): void => { if (state.current) set({ ...state, current: null }); };
export const getRecentLooks = (): State => state;
export const resetRecentForTest = (): void => set({ looks: [], current: null });
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useRecentLooks = (): State => useSyncExternalStore(subscribe, getRecentLooks, getRecentLooks);
