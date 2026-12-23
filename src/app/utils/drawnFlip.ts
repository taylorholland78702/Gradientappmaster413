import { useSyncExternalStore } from 'react';

// Each hand-off in the chained shader route (glEffectPipeline.ts) turns the picture upside down, so a gradient drawn that way
// is upside down when the number of steps is even: Angle alone is, Angle with Liquid is not. Righting it would change every
// saved look, so instead the drawing says which way up the picture is, and the Center pad puts its dot where the center is.
let flipped = false;
const listeners = new Set<() => void>();

export const chainFlips = (steps: number) => steps % 2 === 0;

export function setDrawnFlipped(next: boolean) {
  if (next === flipped) return;
  flipped = next;
  listeners.forEach(l => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const isDrawnFlipped = () => flipped;
export const useDrawnFlipped = () => useSyncExternalStore(subscribe, isDrawnFlipped, () => false);

/** Between the saved Y (0-100) and the Y on the pad. The same both ways. */
export const padY = (y: number, flip: boolean) => (flip ? 100 - y : y);
