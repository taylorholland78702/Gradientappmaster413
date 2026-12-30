import { isPicturePaused } from '../utils/pictureClock';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { getShow } from './useShows';
import { barPosition } from '../utils/modSources';

// Playlists: any Presets folder can be played as a show. The player loads each look in turn, holds it for a while, then moves on,
// handing over with the chosen gradient switch (Fade, Push, Grow or Snap) just as Shuffle does. How long to hold and whether to go in
// order or at random are kept per device, like the other ways you like to watch. Which folder is playing is not kept: a reload never
// starts a show by itself.
export const PLAYLIST_HOLDS = [8, 15, 30, 60] as const;
export type PlaylistHold = (typeof PLAYLIST_HOLDS)[number];
export type PlaylistOrder = 'order' | 'shuffle';
export const PLAYLIST_ORDERS: { id: PlaylistOrder; label: string; hint: string }[] = [
  { id: 'order', label: 'In order', hint: 'Plays the folder from top to bottom, then starts again' },
  { id: 'shuffle', label: 'Shuffle', hint: 'Plays the folder in a random order, never the same look twice in a row' },
];
export const PLAYLIST_MIN_LOOKS = 2;

type State = { folder: string | null; showId: string | null; now: string | null; hold: PlaylistHold; order: PlaylistOrder };
const KEY = 'wavPlaylist';

function read(): Pick<State, 'hold' | 'order'> {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<State>;
    return {
      hold: (PLAYLIST_HOLDS as readonly number[]).includes(Number(o.hold)) ? (Number(o.hold) as PlaylistHold) : 15,
      order: o.order === 'shuffle' ? 'shuffle' : 'order',
    };
  } catch { return { hold: 15, order: 'order' }; }
}
let state: State = { folder: null, showId: null, now: null, ...read() };
const listeners = new Set<() => void>();
function set(next: Partial<State>): void {
  const merged = { ...state, ...next };
  if (merged.folder === state.folder && merged.showId === state.showId && merged.now === state.now && merged.hold === state.hold && merged.order === state.order) return;
  state = merged;
  try { localStorage.setItem(KEY, JSON.stringify({ hold: state.hold, order: state.order })); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getPlaylist = (): State => state;
export const playFolder = (folder: string): void => set({ folder, showId: null, now: null });
// A saved show plays its own steps, each for its own hold time.
export const playShow = (showId: string): void => set({ showId, folder: null, now: null });
export const stopPlaylist = (): void => set({ folder: null, showId: null, now: null });
export const setPlaylistHold = (hold: PlaylistHold): void => set({ hold });
export const setPlaylistOrder = (order: PlaylistOrder): void => set({ order });
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const SERVER: State = { folder: null, showId: null, now: null, hold: 15, order: 'order' };

export function usePlaylist(): State {
  return useSyncExternalStore(subscribe, getPlaylist, () => SERVER);
}

// A bar-timed step is over once the bar count has moved on by its length.
export const BAR_POLL_MS = 100;
export const barsDue = (start: number, now: number, bars: number): boolean => now - start >= bars;

// The next look to play: the one after `cur` in order (wrapping), or a random other one when shuffling.
export function nextIndex(len: number, cur: number, order: PlaylistOrder, rnd: () => number = Math.random): number {
  if (len <= 1) return 0;
  if (cur < 0) return order === 'shuffle' ? Math.min(len - 1, Math.floor(rnd() * len)) : 0;
  if (order === 'order') return (cur + 1) % len;
  const pick = Math.min(len - 2, Math.floor(rnd() * (len - 1)));
  return pick >= cur ? pick + 1 : pick;
}

export interface PlaylistItem { name: string; folder?: string }
export const UNCATEGORIZED_FOLDER = 'Uncategorized';

// The looks in a folder, in the order the Presets panel lists them.
export function folderItems<T extends PlaylistItem>(presets: T[], folder: string): T[] {
  return presets
    .filter(p => (p.folder?.trim() || UNCATEGORIZED_FOLDER) === folder)
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Drives the show. Mounted once, in the app; the Presets panel only starts and stops it through the store.
export function usePlaylistPlayer<T extends PlaylistItem>(presets: T[], load: (p: T) => void): void {
  const { folder, hold, order } = usePlaylist();
  const presetsRef = useRef(presets); presetsRef.current = presets;
  const loadRef = useRef(load); loadRef.current = load;
  const step = useCallback((cur: { i: number }) => {
    const f = getPlaylist().folder;
    if (!f) return;
    const items = folderItems(presetsRef.current, f);
    if (items.length < PLAYLIST_MIN_LOOKS) { stopPlaylist(); return; }
    cur.i = nextIndex(items.length, cur.i, getPlaylist().order);
    loadRef.current(items[cur.i]);
    set({ now: items[cur.i].name });
  }, []);
  // A saved show: each step is held for its own time, then the next is loaded.
  const { showId } = usePlaylist();
  useEffect(() => {
    if (!showId) return;
    let cur = -1;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A paused picture stays on its step until it moves again.
    const next = () => { if (isPicturePaused()) timer = setTimeout(next, BAR_POLL_MS); else run(); };
    const run = () => {
      const show = getShow(showId);
      if (!show || show.steps.length === 0) { stopPlaylist(); return; }
      cur = nextIndex(show.steps.length, cur, show.order);
      const step = show.steps[cur];
      loadRef.current({ name: step.name, data: step.data, builtin: step.builtin, clip: step.clip } as unknown as T);
      set({ now: step.name });
      if (show.timing === 'bars') {
        // Held for a number of bars: watch the music's bar count and move on when it has come round.
        const start = barPosition(performance.now() / 1000);
        timer = setInterval(() => { if (!isPicturePaused() && barsDue(start, barPosition(performance.now() / 1000), step.bars)) { clearInterval(timer); run(); } }, BAR_POLL_MS);
      } else timer = setTimeout(next, step.hold * 1000);
    };
    run();
    return () => { if (timer) { clearTimeout(timer); clearInterval(timer); } };
  }, [showId]);
  useEffect(() => {
    if (!folder) return;
    const cur = { i: -1 };
    step(cur);
    const id = setInterval(() => { if (!isPicturePaused()) step(cur); }, hold * 1000);
    return () => clearInterval(id);
  }, [folder, hold, order, step]);
}
