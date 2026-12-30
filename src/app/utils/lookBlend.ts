import { useSyncExternalStore } from 'react';
import type { BlendEffects, BlendGradient } from './blendLooks';
import { listenLive } from './listen/listenState';

// The two looks Presets > Combine is blending, and how far along the slider is. It outlives the panel, so closing it to see the whole
// picture and coming back carries on from the same place.
export interface BlendSide { id: string; name: string; data: object; /** A small picture, when there is one. */ url?: string }
/** How long there and back takes: a number of seconds, or of bars of the music. */
export type BlendPace = 'seconds' | 'bars';
export const BLEND_SECONDS = [5, 10, 15, 30] as const;
export const BLEND_BARS = [2, 4, 8, 16] as const;
interface State { from: BlendSide | null; to: BlendSide | null; amount: number; started: boolean; moving: boolean; pace: BlendPace; seconds: number; bars: number }
const EMPTY: State = { from: null, to: null, amount: 0.5, started: false, moving: false, pace: 'seconds', seconds: 10, bars: 4 };
let state = EMPTY;
const listeners = new Set<() => void>();
export function setLookBlend(patch: Partial<State>): void {
  state = { ...state, ...patch };
  if (!state.moving) blendLive.on = false;
  listeners.forEach(l => l());
}
export const getLookBlend = (): State => state;
/** Another look took over the screen. */
export const forgetLookBlend = (): void => {
  if (state.from || state.to) setLookBlend({ ...EMPTY, pace: state.pace, seconds: state.seconds, bars: state.bars });
};
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useLookBlendState = (): State => useSyncExternalStore(subscribe, getLookBlend, getLookBlend);

/** A blend that moves by itself. Putting a whole look on screen is too much work for every frame, so that happens a few times a second
 *  and the drawing reads what shows most, the fades, from here in between. */
export const blendLive: { on: boolean; t: number; weights: BlendEffects } = { on: false, t: 0, weights: {} };
/** How much of the second gradient to show now. The gradient in front can be either look's, so which one is behind decides. */
export const liveAmount = (g: BlendGradient): number => (!blendLive.on || !g.side ? g.amount : g.side === 'to' ? blendLive.t : 1 - blendLive.t);
export const liveWeight = (effects: BlendEffects, id: string): number => (blendLive.on ? blendLive.weights[id] : (listenLive.on ? listenLive.weights[id] : undefined) ?? effects[id]) ?? 1;

/** Where a there-and-back movement is after `turns` round trips: eased at both ends, 0 at the start and 1 halfway. */
export const swing = (turns: number): number => 0.5 - 0.5 * Math.cos(turns * Math.PI * 2);
/** The turns at which swing() is `amount`, on the way out. */
export const turnsAt = (amount: number): number => Math.acos(1 - 2 * Math.min(1, Math.max(0, amount))) / (Math.PI * 2);
