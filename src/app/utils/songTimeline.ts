import { thirdShapeRange } from '../constants/styleShapeControls';
import { useSyncExternalStore } from 'react';
import { MODULATABLE_PARAMS, resolveModulationKey } from '../constants/modulatableParams';
import { asClipRef, type ClipRef } from './clipStore';
import { notify } from './notify';
import type { SongShape } from './songAnalysis';

/**
 * The song timeline: which look is on screen at each moment of a loaded song, and curves that move sliders along with it.
 * It is kept on this device under the song's file name and length, so dropping the same file in again brings it back.
 */
export interface SongLook { id: string; at: number; name: string; data: unknown; builtin?: boolean; clip?: ClipRef; pic?: string; /** The preset or ready-made look it came from, for its picture. */ from?: string }
/** Seconds into the song, and the slider's place between its lowest (0) and highest (1). */
export type CurvePoint = [number, number];
export interface SongCurve { id: string; param: string; points: CurvePoint[] }
export interface Timeline { looks: SongLook[]; curves: SongCurve[] }
export interface Song extends SongShape { key: string; name: string; duration: number }

export const EMPTY: Timeline = { looks: [], curves: [] };
/** Two looks are never closer than this, and a look put closer to another one takes its place. */
export const MIN_LOOK_SEC = 1;
export const MAX_LOOKS = 40, MAX_CURVES = 12;
export const newId = (): string => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const round = (n: number, d = 2) => Number(n.toFixed(d));
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// ── Looks ───────────────────────────────────────────────────────────────────
/** The first look always starts the song, so what plays never depends on what was on screen before. */
const settle = (looks: SongLook[]): SongLook[] => {
  const sorted = [...looks].sort((a, b) => a.at - b.at);
  return sorted.map((l, i) => (i === 0 && l.at !== 0 ? { ...l, at: 0 } : l));
};
export const lookIndexAt = (looks: SongLook[], t: number): number => { let i = -1; while (i + 1 < looks.length && looks[i + 1].at <= t + 0.001) i++; return i; };
export function putLook(line: Timeline, look: SongLook, at: number): Timeline {
  const near = line.looks.find(l => Math.abs(l.at - at) < MIN_LOOK_SEC);
  if (near) return { ...line, looks: line.looks.map(l => (l === near ? { ...look, at: near.at } : l)) };
  if (line.looks.length >= MAX_LOOKS) return line;
  return { ...line, looks: settle([...line.looks, { ...look, at: round(at) }]) };
}
export function moveLook(line: Timeline, id: string, at: number, duration: number): Timeline {
  const i = line.looks.findIndex(l => l.id === id);
  if (i < 1) return line;
  const lo = line.looks[i - 1].at + MIN_LOOK_SEC, hi = (line.looks[i + 1]?.at ?? duration) - MIN_LOOK_SEC;
  return hi < lo ? line : { ...line, looks: line.looks.map((l, k) => (k === i ? { ...l, at: round(clamp(at, lo, hi)) } : l)) };
}
export const removeLook = (line: Timeline, id: string): Timeline => ({ ...line, looks: settle(line.looks.filter(l => l.id !== id)) });
export const changeLook = (line: Timeline, id: string, to: Omit<SongLook, 'id' | 'at'>): Timeline =>
  ({ ...line, looks: line.looks.map(l => (l.id === id ? { ...to, id, at: l.at } : l)) });

// ── Curves ──────────────────────────────────────────────────────────────────
export function curveAt(points: CurvePoint[], t: number): number | null {
  if (!points.length) return null;
  if (t <= points[0][0]) return points[0][1];
  let lo = 0, hi = points.length - 1;
  if (t >= points[hi][0]) return points[hi][1];
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (points[mid][0] <= t) lo = mid; else hi = mid; }
  const [a, va] = points[lo], [b, vb] = points[hi];
  return b === a ? vb : va + (vb - va) * (t - a) / (b - a);
}
/** Drops the points a straight line passes close enough to anyway. */
export function simplify(points: CurvePoint[], off = 0.008): CurvePoint[] {
  if (points.length < 3) return points;
  const keep = new Set([0, points.length - 1]), todo: [number, number][] = [[0, points.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    let far = off, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(points[i][1] - (curveAt([points[a], points[b]], points[i][0]) ?? 0));
      if (d > far) { far = d; at = i; }
    }
    if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  return points.filter((_, i) => keep.has(i));
}
const EDGE = 0.02;
/** A line drawn by hand takes the place of what was there from its first moment to its last. The rest of the curve stays as it was. */
export function drawOver(points: CurvePoint[], stroke: CurvePoint[], duration: number): CurvePoint[] {
  if (!stroke.length) return points;
  // Going back over a moment redraws it.
  let line: CurvePoint[] = [];
  let last: number | null = null;
  for (const [t0, v0] of stroke) {
    const t = clamp(t0, 0, duration), v = clamp(v0, 0, 1);
    if (last !== null) { const a = Math.min(last, t), b = Math.max(last, t); line = line.filter(p => p[0] < a || p[0] > b || p[0] === last); }
    line = line.filter(p => p[0] !== t);
    line.push([t, v]);
    last = t;
  }
  line.sort((a, b) => a[0] - b[0]);
  line = simplify(line);
  const from = line[0][0], to = line[line.length - 1][0];
  const before = points.filter(p => p[0] < from - EDGE), after = points.filter(p => p[0] > to + EDGE);
  if (points.length && from > EDGE) before.push([from - EDGE, curveAt(points, from - EDGE)!]);
  if (points.length && to < duration - EDGE) after.unshift([to + EDGE, curveAt(points, to + EDGE)!]);
  return [...before, ...line, ...after].map(([t, v]) => [round(t, 3), round(v, 3)] as CurvePoint);
}
export function putPoint(points: CurvePoint[], t: number, v: number): CurvePoint[] {
  const at = round(t, 3);
  return [...points.filter(p => Math.abs(p[0] - at) > 0.04), [at, round(clamp(v, 0, 1), 3)] as CurvePoint].sort((a, b) => a[0] - b[0]);
}
/** A point can be moved anywhere between its neighbors. */
export function movePoint(points: CurvePoint[], i: number, t: number, v: number, duration: number): CurvePoint[] {
  const lo = i > 0 ? points[i - 1][0] + 0.01 : 0, hi = i < points.length - 1 ? points[i + 1][0] - 0.01 : duration;
  return points.map((p, k) => (k === i ? [round(clamp(t, lo, Math.max(lo, hi)), 3), round(clamp(v, 0, 1), 3)] : p));
}
export const setCurve = (line: Timeline, id: string, points: CurvePoint[]): Timeline => ({ ...line, curves: line.curves.map(c => (c.id === id ? { ...c, points } : c)) });

const PARAMS = new Map(MODULATABLE_PARAMS.map(p => [p.key, p]));
export const curveRange = (param: string): { min: number; max: number } => thirdShapeRange(param) ?? PARAMS.get(param) ?? { min: 0, max: 1 };
/** What every curve sets its slider to at `t`, by the name the picture is drawn with. */
export function curveValues(curves: SongCurve[], t: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of curves) {
    const v = curveAt(c.points, t), { min, max } = curveRange(c.param);
    if (v !== null) out[resolveModulationKey(c.param)] = min + (max - min) * v;
  }
  return out;
}

/** What the picture is drawn with right now. The output window gets a copy each frame. */
export const songLive: { on: boolean; values: Record<string, number> } = { on: false, values: {} };
/** Puts the curves' values in place of the sliders' own, before anything else moves them. */
export function applySongCurves(target: object): void {
  if (!songLive.on) return;
  const t = target as Record<string, unknown>;
  for (const [k, v] of Object.entries(songLive.values)) if (typeof t[k] === 'number') t[k] = v;
}

// ── Keeping it ──────────────────────────────────────────────────────────────
export const SONGS_KEY = 'wavSongs';
const MAX_SONGS = 10;
interface Kept extends Timeline { key: string; name: string }
export const songKey = (name: string, duration: number): string => `${name}|${Math.round(duration)}`;

export function sanitizeTimeline(raw: unknown): Timeline {
  const o = raw as Partial<Timeline> | null, num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!o || typeof o !== 'object') return EMPTY;
  const looks = (Array.isArray(o.looks) ? o.looks : []).slice(0, MAX_LOOKS)
    .filter(l => l && typeof l === 'object' && typeof l.id === 'string' && num(l.at) && l.at >= 0 && l.data && typeof l.data === 'object')
    .map(l => { const clip = asClipRef(l.clip); return {
      id: l.id, at: l.at, name: typeof l.name === 'string' ? l.name.slice(0, 60) : 'Look', data: l.data, ...(l.builtin ? { builtin: true } : {}), ...(clip ? { clip } : {}),
      ...(typeof l.from === 'string' ? { from: l.from } : {}),
      ...(typeof l.pic === 'string' && l.pic.startsWith('data:image/') ? { pic: l.pic } : {}),
    }; });
  const curves = (Array.isArray(o.curves) ? o.curves : []).slice(0, MAX_CURVES)
    .filter(c => c && typeof c === 'object' && typeof c.id === 'string' && PARAMS.has(c.param) && Array.isArray(c.points))
    .map(c => ({ id: c.id, param: c.param, points: c.points.filter(p => Array.isArray(p) && num(p[0]) && num(p[1])).map(p => [p[0], clamp(p[1], 0, 1)] as CurvePoint).sort((a, b) => a[0] - b[0]) }));
  return { looks: settle(looks), curves };
}
function readKept(): Kept[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(SONGS_KEY) ?? '[]');
    return Array.isArray(list) ? (list as Kept[]).filter(k => k && typeof k.key === 'string') : [];
  } catch { return []; }
}
let toldFull = false;
function keep(song: Song, line: Timeline): void {
  const isEmpty = !line.looks.length && !line.curves.length;
  const list = [...(isEmpty ? [] : [{ key: song.key, name: song.name, ...line }]), ...readKept().filter(k => k.key !== song.key)].slice(0, MAX_SONGS);
  try { localStorage.setItem(SONGS_KEY, JSON.stringify(list)); }
  catch {
    if (!toldFull) notify("This browser has no room left to keep the timeline. It lasts until you close the page.");
    toldFull = true;
  }
}

interface State { song: Song | null; line: Timeline; past: Timeline[]; isOpen: boolean }
let state: State = { song: null, line: EMPTY, past: [], isOpen: false };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach(l => l()); };
export const getTimeline = (): State => state;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useTimeline = (): State => useSyncExternalStore(subscribe, getTimeline, getTimeline);

export function setSong(name: string, duration: number, shape: SongShape): void {
  const key = songKey(name, duration);
  if (state.song?.key === key) return;
  set({ song: { key, name, duration, ...shape }, line: sanitizeTimeline(readKept().find(k => k.key === key)), past: [] });
}
export const setTimelineOpen = (isOpen: boolean): void => { if (isOpen !== state.isOpen) set({ isOpen }); };
/** Shows a change that is still being made with the pointer. editTimeline keeps it, with what was there `before` it. */
export const showTimeline = (line: Timeline): void => { if (state.song) set({ line }); };
let lastEdit = { what: '', at: 0 };
/** One step that Undo takes back. Edits with the same `what` in quick succession (a slider being dragged) count as one. */
export function editTimeline(line: Timeline, { before = state.line, what = '' }: { before?: Timeline; what?: string } = {}): void {
  if (!state.song || line === before) return;
  const now = Date.now(), isSame = !!what && what === lastEdit.what && now - lastEdit.at < 800;
  lastEdit = { what, at: now };
  set({ line, past: isSame ? state.past : [...state.past.slice(-49), before] });
  keep(state.song, line);
}
export function undoTimeline(): void {
  const line = state.past[state.past.length - 1];
  if (!line || !state.song) return;
  set({ line, past: state.past.slice(0, -1) });
  keep(state.song, line);
}
export const formatTime = (t: number): string => { const s = Math.max(0, Math.floor(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
