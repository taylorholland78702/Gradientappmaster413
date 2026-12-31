import { useSyncExternalStore } from 'react';
import type { DialId } from '../dials';

// Listen: the app hears what is playing and keeps moving the look with it (see hooks/useListen.ts).
export type ListenPhase = 'off' | 'loading' | 'failed' | 'silent' | 'starting' | 'music' | 'unsure' | 'quiet' | 'talk';
/** How far the look may travel, 0 to 1. Low down only the sliders drift; higher up effects come and go, and near the top the gradient itself can change over a long song. */
export const TRAVELS = 0.34, ROAMS = 0.7;
export interface ListenRow { name: string; why: string }
export interface ListenState {
  phase: ListenPhase;
  /** Of the ear's file, 0 to 1. */ loaded: number;
  /** What it hears, and what that is like: "Piano", "quiet and tender · 68 bpm". */
  heard: string; under: string;
  gradient: ListenRow; colors: ListenRow; effects: ListenRow; reactions: ListenRow;
  /** The sliders with the furthest to go right now. */ moving: string[];
  isStaying: boolean; keepsReactions: boolean;
  howFar: number;
  /** What Try another turned down. */ learned: string;
}
const NONE: ListenRow = { name: '', why: '' };
const KEY = 'wavListenHowFar';
const readHowFar = (): number => { try { const v = Number(localStorage.getItem(KEY) ?? NaN); return v >= 0 && v <= 1 ? v : 0.5; } catch { return 0.5; } };
const OFF: Omit<ListenState, 'howFar'> = { phase: 'off', loaded: 0, heard: '', under: '', gradient: NONE, colors: NONE, effects: NONE, reactions: NONE, moving: [], isStaying: false, keepsReactions: false, learned: '' };
let state: ListenState = { ...OFF, howFar: readHowFar() };
const listeners = new Set<() => void>();
export const getListen = (): ListenState => state;
export function setListen(patch: Partial<ListenState>): void {
  const old = state as unknown as Record<string, unknown>;
  if (Object.entries(patch).every(([k, v]) => old[k] === v || JSON.stringify(old[k]) === JSON.stringify(v))) return;
  state = { ...state, ...patch };
  if (patch.howFar !== undefined) try { localStorage.setItem(KEY, String(patch.howFar)); } catch { /* it lasts until the page closes */ }
  listeners.forEach(l => l());
}
export const isListening = (): boolean => state.phase !== 'off';
/** Asks for Listen to be on or off. Everything else that moves the look by itself makes way, and the other way round. */
export const startListen = (): void => { if (!isListening()) setListen({ ...OFF, phase: 'loading' }); };
export const stopListen = (): void => { if (isListening()) setListen({ ...OFF }); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useListenState = (): ListenState => useSyncExternalStore(subscribe, getListen, getListen);
export const useIsListening = (): boolean => useSyncExternalStore(subscribe, isListening, isListening);

/** Presses of Try another, which the engine answers. */
export const listenAsks = { another: 0 };

// ── What is on screen ───────────────────────────────────────────────────────
/** Where Listen has the sliders right now. Moving the real settings sixty times a second is too much work, so the drawing, the sliders on
 *  screen and anything that saves the look read them from here; the settings themselves catch up when Listen is turned off. */
export const listenLive: { on: boolean; values: Record<string, number>; weights: Record<string, number>; dials: Partial<Record<DialId, number>> } = { on: false, values: {}, weights: {}, dials: {} };
/** Sliders taken over by hand: Listen leaves them alone until the gradient changes. */
export const heldByHand = new Set<string>();
export function clearLive(): void { listenLive.on = false; listenLive.values = {}; listenLive.weights = {}; listenLive.dials = {}; heldByHand.clear(); }
export function takeByHand(key: string | null | undefined): void {
  if (!key || !listenLive.on || !(key in listenLive.values)) return;
  heldByHand.add(key);
  const rest = { ...listenLive.values };
  delete rest[key];
  listenLive.values = rest;
}
export function applyListen(target: object): void {
  if (!listenLive.on) return;
  const t = target as Record<string, unknown>;
  for (const [k, v] of Object.entries(listenLive.values)) if (typeof t[k] === 'number') t[k] = v;
}

/** Set just before Listen changes the gradient: the picture then takes a few seconds to dissolve into it, where Shuffle takes a third of one. */
export const listenSwitch = { isSlow: false };
export const SLOW_FADE_MS = 2500;

const SHAPES = ['fieldShapeA', 'fieldShapeB', 'fieldShapeC'];
interface Kept { gradientType?: string; activeEffects?: readonly string[]; fieldShapes?: Record<string, number[]>; blendEffects?: Record<string, number> }
/** A look about to be kept (saved, shared, undone to), as it is on screen rather than as its settings were when Listen began. */
export function withListen<T extends object>(look: T): T {
  if (!listenLive.on) return look;
  const from = look as Kept, out = { ...look } as Record<string, unknown>;
  for (const [key, v] of Object.entries(listenLive.values)) {
    const shape = SHAPES.indexOf(key), g = from.gradientType ?? '';
    if (shape >= 0) {
      const now = (out.fieldShapes as Record<string, number[]> | undefined)?.[g] ?? [1, 1];
      out.fieldShapes = { ...(out.fieldShapes as object), [g]: Array.from({ length: Math.max(now.length, shape + 1) }, (_, i) => (i === shape ? v : now[i] ?? 1)) };
    } else if (typeof out[key] === 'number') out[key] = v;
  }
  if (from.activeEffects && Object.keys(listenLive.weights).length) {
    out.activeEffects = from.activeEffects.filter(e => (listenLive.weights[e] ?? 1) > 0.05);
    out.blendEffects = { ...from.blendEffects, ...Object.fromEntries(Object.entries(listenLive.weights).filter(([, w]) => w > 0.05 && w < 1)) };
  }
  return out as T;
}
