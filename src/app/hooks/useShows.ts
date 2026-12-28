import { useSyncExternalStore } from 'react';
import { releaseLayerFiles } from '../utils/layerFiles';
import { asClipRef, releaseClip, type ClipRef } from '../utils/clipStore';

// Shows: scenes you put together yourself and keep. A show is a named list of steps; each step is a look (a full copy of its
// settings, so the show keeps working if a preset is later renamed or deleted) and how long to hold it. Kept per device, like
// the other settings that are about how you watch. Playing one is done by usePlaylistPlayer.
// A step is held for `hold` seconds, or, when its show is timed in bars, for `bars` bars of the music (the detected tempo, or 120 BPM
// when there is no music), so a look changes on the downbeat instead of at some arbitrary second.
export interface ShowStep { id: string; name: string; data: unknown; builtin?: boolean; hold: number; bars: number; clip?: ClipRef }
export type ShowOrder = 'order' | 'shuffle';
export type ShowTiming = 'time' | 'bars';
export interface Show { id: string; name: string; order: ShowOrder; timing: ShowTiming; steps: ShowStep[] }

export const STEP_HOLDS = [4, 8, 15, 30, 60, 120] as const;
export const STEP_BARS = [1, 2, 4, 8, 16, 32] as const;
export const DEFAULT_STEP_HOLD = 15;
export const DEFAULT_STEP_BARS = 8;
const KEY = 'wavShows';
const MAX_SHOWS = 40;
const MAX_STEPS = 60;

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const validHold = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.min(600, Math.max(1, Math.round(n))) : DEFAULT_STEP_HOLD);

const validBars = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.min(64, Math.max(1, Math.round(n))) : DEFAULT_STEP_BARS);

// The picture or video a step was made with, when it has one (utils/clipStore.ts).
const withClip = (raw: unknown): { clip?: ClipRef } => { const clip = asClipRef(raw); return clip ? { clip } : {}; };

export function sanitizeShows(raw: unknown): Show[] {
  if (!Array.isArray(raw)) return [];
  const out: Show[] = [];
  for (const s of raw.slice(0, MAX_SHOWS)) {
    if (!s || typeof s !== 'object' || typeof (s as Show).id !== 'string' || !Array.isArray((s as Show).steps)) continue;
    const show = s as Show;
    out.push({
      id: show.id,
      name: typeof show.name === 'string' && show.name.trim() ? show.name.slice(0, 60) : 'Untitled show',
      order: show.order === 'shuffle' ? 'shuffle' : 'order',
      timing: show.timing === 'bars' ? 'bars' : 'time',
      steps: show.steps.slice(0, MAX_STEPS)
        .filter(st => st && typeof st === 'object' && typeof st.id === 'string' && st.data && typeof st.data === 'object')
        .map(st => ({ id: st.id, name: typeof st.name === 'string' ? st.name.slice(0, 60) : 'Look', data: st.data, builtin: !!st.builtin, hold: validHold(st.hold), bars: validBars(st.bars), ...withClip(st.clip) })),
    });
  }
  return out;
}

function read(): Show[] {
  try { return sanitizeShows(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { return []; }
}
let shows: Show[] = read();
const listeners = new Set<() => void>();
function commit(next: Show[]): void {
  shows = next;
  try { localStorage.setItem(KEY, JSON.stringify(shows)); } catch { /* storage full or blocked: the show lasts until the page closes */ }
  listeners.forEach(l => l());
}
export const getShows = (): Show[] => shows;
export const getShow = (id: string | null): Show | undefined => (id ? shows.find(s => s.id === id) : undefined);
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useShows(): Show[] { return useSyncExternalStore(subscribe, getShows, () => [] as Show[]); }

const edit = (id: string, f: (s: Show) => Show) => commit(shows.map(s => (s.id === id ? f(s) : s)));

export function createShow(name: string): string | null {
  if (shows.length >= MAX_SHOWS) return null;
  const id = uid();
  commit([...shows, { id, name: name.trim().slice(0, 60) || 'New show', order: 'order', timing: 'time', steps: [] }]);
  return id;
}
export const renameShow = (id: string, name: string) => { if (name.trim()) edit(id, s => ({ ...s, name: name.trim().slice(0, 60) })); };
export const deleteShow = (id: string) => {
  const gone = getShow(id)?.steps ?? [];
  commit(shows.filter(s => s.id !== id));
  gone.forEach(st => { void releaseClip(st.clip); releaseLayerFiles(st.data); });
};
export const setShowOrder = (id: string, order: ShowOrder) => edit(id, s => ({ ...s, order }));
export const setShowTiming = (id: string, timing: ShowTiming) => edit(id, s => ({ ...s, timing }));

export function addSteps(id: string, items: { name: string; data: unknown; builtin?: boolean; clip?: ClipRef }[], hold = DEFAULT_STEP_HOLD): number {
  let added = 0;
  edit(id, s => {
    const room = Math.max(0, MAX_STEPS - s.steps.length);
    const take = items.slice(0, room);
    added = take.length;
    return { ...s, steps: [...s.steps, ...take.map(i => ({ id: uid(), name: i.name, data: i.data, builtin: !!i.builtin, hold: validHold(hold), bars: DEFAULT_STEP_BARS, ...withClip(i.clip) }))] };
  });
  return added;
}
export const removeStep = (id: string, stepId: string) => {
  const gone = getShow(id)?.steps.find(x => x.id === stepId);
  edit(id, s => ({ ...s, steps: s.steps.filter(x => x.id !== stepId) }));
  void releaseClip(gone?.clip);
  releaseLayerFiles(gone?.data);
};
export const setStepHold = (id: string, stepId: string, hold: number) => edit(id, s => ({ ...s, steps: s.steps.map(x => (x.id === stepId ? { ...x, hold: validHold(hold) } : x)) }));
export function moveStep(id: string, stepId: string, dir: -1 | 1): void {
  edit(id, s => {
    const i = s.steps.findIndex(x => x.id === stepId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= s.steps.length) return s;
    const steps = [...s.steps];
    [steps[i], steps[j]] = [steps[j], steps[i]];
    return { ...s, steps };
  });
}
// The next hold in the list of choices, up or down, stopping at the ends.
export function stepHold(hold: number, dir: -1 | 1): number {
  const i = (STEP_HOLDS as readonly number[]).findIndex(h => h >= hold);
  const cur = i < 0 ? STEP_HOLDS.length - 1 : i;
  return STEP_HOLDS[Math.max(0, Math.min(STEP_HOLDS.length - 1, cur + dir))];
}
export const setStepBars = (id: string, stepId: string, bars: number) => edit(id, s => ({ ...s, steps: s.steps.map(x => (x.id === stepId ? { ...x, bars: validBars(bars) } : x)) }));
// The next length in bars from the list of choices, up or down, stopping at the ends.
export function stepBars(bars: number, dir: -1 | 1): number {
  const i = (STEP_BARS as readonly number[]).findIndex(b => b >= bars);
  const cur = i < 0 ? STEP_BARS.length - 1 : i;
  return STEP_BARS[Math.max(0, Math.min(STEP_BARS.length - 1, cur + dir))];
}
export const showBars = (s: Show): number => s.steps.reduce((t, x) => t + x.bars, 0);
export const formatBars = (n: number): string => `${n} ${n === 1 ? 'bar' : 'bars'}`;
// How long a show runs, in the unit it is timed in.
export const showLength = (s: Show): string => (s.timing === 'bars' ? formatBars(showBars(s)) : formatDuration(showSeconds(s)));
// A show's own copy of what a link or file carries, given fresh ids. Null when nothing usable is in it.
export function importShow(raw: unknown): string | null {
  if (shows.length >= MAX_SHOWS || !raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Show>;
  const [clean] = sanitizeShows([{ ...r, id: 'import', steps: (Array.isArray(r.steps) ? r.steps : []).map((st, i) => ({ ...st, id: `i${i}` })) }]);
  if (!clean || clean.steps.length === 0) return null;
  const id = uid();
  commit([...shows, { ...clean, id, steps: clean.steps.map(st => ({ ...st, id: uid() })) }]);
  return id;
}
export const showSeconds = (s: Show): number => s.steps.reduce((t, x) => t + x.hold, 0);
export const formatDuration = (sec: number): string => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m${sec % 60 ? ` ${sec % 60}s` : ''}`);
export const resetShowsForTest = (next: Show[] = []): void => commit(next);
