import type { ColorRGB } from '../constants/gradientEffects';
import { rotateHue } from '../hooks/useCanvasDraw';
import { MIDDLE } from './dials';

const clamp = (v: number) => Math.min(255, Math.max(0, v));
const light = (c: ColorRGB) => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
const average = (n: number[]) => n.reduce((s, v) => s + v, 0) / n.length;
/** Lights lighter, darks darker and all a little richer, each color keeping its own hue. A color goes only as light or dark as it can with
 *  nearly all its strength left, so an orange stays an orange (pushing red, green and blue out one by one turns it lime, and pushing its
 *  lightness alone turns it cream). */
function pull(colors: ColorRGB[], apart: number, richer: number): ColorRGB[] {
  const middle = average(colors.map(light));
  return colors.map(c => {
    const l = light(c), off = [c.r - l, c.g - l, c.b - l], up = Math.max(...off), down = -Math.min(...off);
    const want = middle + (l - middle) * apart;
    const to = want > l ? Math.max(l, Math.min(want, 255 - up * 0.9)) : Math.min(l, Math.max(want, down * 0.9));
    const most = Math.min(richer, up > 0.01 ? (255 - to) / up : richer, down > 0.01 ? to / down : richer);
    return { r: clamp(to + off[0] * most), g: clamp(to + off[1] * most), b: clamp(to + off[2] * most) };
  });
}
/** Draws every color towards their average, or away from it. */
function gather(colors: ColorRGB[], by: number): ColorRGB[] {
  const r = average(colors.map(c => c.r)), g = average(colors.map(c => c.g)), b = average(colors.map(c => c.b));
  return colors.map(c => ({ r: clamp(r + (c.r - r) * by), g: clamp(g + (c.g - g) * by), b: clamp(b + (c.b - b) * by) }));
}
/** The colors with Range at `at`. Every gradient is painted with these, so it works on all of them. */
export function spreadColors(colors: ColorRGB[], at: number, isBack = false): ColorRGB[] {
  const by = (at - MIDDLE) / MIDDLE;
  if (!by || !colors.length) return colors;
  const amounts = by > 0 ? [1 + by * 0.9, 1 + by * 0.4] : [1 + by * 0.7];
  const [apart, richer] = isBack ? amounts.map(n => 1 / n) : amounts;
  return by > 0 ? pull(colors, apart, richer) : gather(colors, apart);
}

export type ColorDial = 'color' | 'range';
type Places = Record<ColorDial, number>;
const degrees = (at: number) => (at - MIDDLE) * 3.6;
const paint = (start: ColorRGB[], at: Places) => spreadColors(rotateHue(start, degrees(at.color)), at.range);
/** The colors `paint` would have started from, near enough: one pushed to black or white cannot be brought all the way back. */
const unpaint = (colors: ColorRGB[], at: Places) => rotateHue(spreadColors(colors, at.range, true), -degrees(at.color));
/** How far apart two sets of colors are, by the red, green or blue that differs most. */
const gap = (a: ColorRGB[], b: ColorRGB[]) => a.length !== b.length ? Infinity : Math.max(...a.map((c, i) => Math.max(Math.abs(c.r - b[i].r), Math.abs(c.g - b[i].g), Math.abs(c.b - b[i].b))));
/** The furthest colors go in one step when they change by themselves (hooks/useAutoColor.ts). */
const WANDER = 31;
const NOWHERE: Places = { color: MIDDLE, range: MIDDLE };
/** `start` is the colors without the sliders, `seen` what they were when last looked at. */
interface Kept { start: ColorRGB[]; at: Places; seen: ColorRGB[] }

/** Color and Range both change the colors, so they share one memory: either can move without the other losing its place. */
export function createColorMemory() {
  let kept: Kept | null = null;
  let past: Kept[] = [];
  /** Colors wander a little all the time by themselves, and the sliders stay where they are and wander with them. Undo puts back both the
   *  colors and the places from before. Anything else is a new look, with both in the middle. */
  const see = (now: ColorRGB[]): Kept | null => {
    const off = kept ? gap(kept.seen, now) : Infinity;
    if (off < 0.01) return kept;
    const before = past.reduce<{ by: number; it?: Kept }>((best, it) => { const by = gap(it.seen, now); return by <= best.by ? { by, it } : best; }, { by: 3 });
    const from = before.it && before.by < off ? before.it : kept;
    if (from && (from !== kept || off < WANDER)) {
      const was = from.seen;
      kept = { at: from.at, seen: now, start: from.start.map((c, i) => ({ r: clamp(c.r + now[i].r - was[i].r), g: clamp(c.g + now[i].g - was[i].g), b: clamp(c.b + now[i].b - was[i].b) })) };
    } else kept = null;
    return kept;
  };
  const begin = (at: Places, now: ColorRGB[]): Kept => (kept = { start: unpaint(now, at), at, seen: now });
  return {
    /** Where the slider should be drawn. Held, it stays under the finger whatever the colors do. */
    at: (id: ColorDial, now: ColorRGB[], isHeld = false): number => ((isHeld ? kept : see(now))?.at ?? NOWHERE)[id],
    /** Moves it, and says what the colors should now be. If they have become quite different while it is held, it works on those. */
    move(id: ColorDial, at: number, now: ColorRGB[], isHeld = false): ColorRGB[] {
      const places = (isHeld && kept?.at) || NOWHERE;
      const from = see(now) ?? begin(places, now);
      if (!isHeld) past = [...past, from].slice(-60);
      const next = { ...from.at, [id]: at }, put = paint(from.start, next);
      kept = { start: from.start, at: next, seen: put };
      return put;
    },
    /** Takes the colors as they are for this slider's middle, and keeps the other one's place. */
    settle(id: ColorDial, now: ColorRGB[]): void { begin({ ...(see(now)?.at ?? NOWHERE), [id]: MIDDLE }, now); },
  };
}
