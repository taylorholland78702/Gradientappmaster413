import { useCallback, useSyncExternalStore } from 'react';
import { exportSizing } from './exportSizing';

// "Smooth mode": when a look draws too slowly on this device, the picture on screen is drawn with less detail until it moves well, and
// goes back up when there is room. The GL gradients already do this for their own part (adaptiveQuality.ts); this covers the rest of
// the picture, the effects above all. Pictures, videos and GIFs are always drawn in full.
export const SMOOTH_STEPS = [1, 0.8, 0.64, 0.5] as const;
/** Slower than about 26 a second looks choppy. Phones saving power stop at 30, so that has to count as fine. */
export const SLOW_GAP_MS = 38.5;
const VERY_SLOW_GAP_MS = 80;
/** How much drawing time goes into one decision. */
const WINDOW_MS = 1500;
const MIN_SAMPLES = 8;
const LONG_WINDOW_MS = 4000;
/** A gap longer than this is a stall or a hidden tab, not a frame. */
const MAX_GAP_MS = 1000;
/** Less detail has to make each frame at least this much quicker, or it is given back: the time is going somewhere else. */
const WORTH_IT = 0.93;
const FIRST_WAIT = 6, LONGEST_WAIT = 64;

export interface SmoothController { sample(gapMs: number): void; readonly scale: number }

/** The decisions, for one look. Fed the time between draws; no clock or screen of its own. */
export function createSmoothController(): SmoothController {
  let step = 0, gaps: number[] = [], sum = 0;
  let tried: { from: number; gap: number } | null = null;  // the step down being judged
  let pointless = false, justWentUp = false, good = 0, wait = FIRST_WAIT;
  return {
    sample(gapMs) {
      if (!(gapMs > 0) || gapMs > MAX_GAP_MS) return;
      gaps.push(gapMs); sum += gapMs;
      if (sum < WINDOW_MS || (gaps.length < MIN_SAMPLES && sum < LONG_WINDOW_MS)) return;
      const gap = gaps.sort((a, b) => a - b)[gaps.length >> 1];
      gaps = []; sum = 0;
      const judged = tried;
      tried = null;
      if (gap <= SLOW_GAP_MS) {
        justWentUp = false;
        if (step > 0 && ++good >= wait) { step--; good = 0; justWentUp = true; }
        return;
      }
      good = 0;
      if (justWentUp) { wait = Math.min(LONGEST_WAIT, wait * 2); justWentUp = false; }
      if (judged && gap > judged.gap * WORTH_IT) { step = judged.from; pointless = true; return; }
      if (pointless || step === SMOOTH_STEPS.length - 1) return;
      tried = { from: step, gap };
      step = Math.min(SMOOTH_STEPS.length - 1, step + (gap > VERY_SLOW_GAP_MS ? 2 : 1));
    },
    get scale() { return SMOOTH_STEPS[step]; },
  };
}

const KEY = 'wavSmoothMode';
let on = ((): boolean => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })();
let held = 0;          // full detail while something is copying the screen
let lookKey = '', lastDraw = 0;
let drawnScale = 1;    // what the last draw used
let shownScale = 1;    // what the setting says is in use
const byLook = new Map<string, SmoothController>();
const listeners = new Set<() => void>();
const tell = () => { const s = wantedScale(); if (s !== shownScale) { shownScale = s; listeners.forEach(l => l()); } };

const wantedScale = (): number => (!on || held > 0 ? 1 : byLook.get(lookKey)?.scale ?? 1);

/** Called by the draw: how much of the usual detail to draw this frame with. What each look needs is remembered. */
export function smoothScale(look: string): number {
  if (look !== lookKey) { lookKey = look; lastDraw = 0; }
  if (!byLook.has(look)) { if (byLook.size > 40) byLook.clear(); byLook.set(look, createSmoothController()); }
  drawnScale = wantedScale();
  tell();
  return drawnScale;
}
/** Called by the clock on every tick: whether it drew, and when. Only back-to-back draws say anything about speed. */
export function smoothTick(now: number, drew: boolean): void {
  if (!drew || !on || held > 0 || exportSizing.multiplier > 0) { lastDraw = 0; return; }
  if (lastDraw) byLook.get(lookKey)?.sample(now - lastDraw);
  lastDraw = now;
  tell();
}
/** The detail has changed since the last draw, so a picture that is standing still needs one more. */
export const smoothNeedsDraw = (): boolean => wantedScale() !== drawnScale;

/** Full detail until the returned function is called, for anything that copies the screen as it is. */
export function holdFullDetail(): () => void {
  held++; tell();
  let done = false;
  return () => { if (!done) { done = true; held--; lastDraw = 0; tell(); } };
}

export function setSmoothMode(next: boolean): void {
  if (next === on) return;
  on = next;
  byLook.clear(); lastDraw = 0;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* not saved this time */ }
  shownScale = wantedScale();
  listeners.forEach(l => l());
}
export const getSmoothMode = (): boolean => on;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useSmoothMode(): { on: boolean; setOn: (on: boolean) => void; scale: number } {
  const isOn = useSyncExternalStore(subscribe, getSmoothMode, () => true);
  const scale = useSyncExternalStore(subscribe, () => shownScale, () => 1);
  return { on: isOn, setOn: useCallback((v: boolean) => setSmoothMode(v), []), scale };
}
