import { useSyncExternalStore } from 'react';

// The two looks the Refine panel is blending, and how far along the slider is. It outlives the panel, so closing it to see the whole
// picture and coming back carries on from the same place.
export interface BlendSide { id: string; name: string; data: object; /** A small picture, when there is one. */ url?: string }
interface State { from: BlendSide | null; to: BlendSide | null; amount: number; started: boolean }
const EMPTY: State = { from: null, to: null, amount: 0.5, started: false };
let state = EMPTY;
const listeners = new Set<() => void>();
export function setLookBlend(patch: Partial<State>): void { state = { ...state, ...patch }; listeners.forEach(l => l()); }
export const getLookBlend = (): State => state;
/** Another look took over the screen. */
export const forgetLookBlend = (): void => { if (state !== EMPTY) { state = EMPTY; listeners.forEach(l => l()); } };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useLookBlendState = (): State => useSyncExternalStore(subscribe, getLookBlend, getLookBlend);
