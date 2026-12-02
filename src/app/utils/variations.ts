import type { ColorRGB, EffectType } from '../constants/gradientEffects';
import { GRADIENT_LOOKS } from '../constants/gradientLooks';
import { EFFECT_MOD_CATEGORY } from '../constants/effectRegistry';
import { modCategoriesFor } from '../constants/gradientModCategories';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import type { Snapshot } from '../hooks/snapshotTypes';
import { hexToRgb, hslToRgb, rgbToHsl } from './color';

// Nine looks around the one you have: eight neighbours made by small, named moves (cooler, warmer, darker, lighter, busier,
// smoother, a tweak of the sliders that matter, a look from the same family). Nothing is random on its own: each move is a
// step away from the current look, so the field reads as nearby options rather than a new roll. `strength` (0.1 to 1)
// is how far each step goes.
export interface Variation { label: string; snapshot: Snapshot }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const GENTLE_EFFECTS: EffectType[] = ['bloom', 'vignette', 'grain', 'chromatic', 'gloss', 'thin-film'] as EffectType[];

type NumKey = keyof Snapshot;
function shiftColors(colors: ColorRGB[] | undefined, fn: (h: number, s: number, l: number) => [number, number, number]): ColorRGB[] | undefined {
  return colors?.map(c => { const [h, s, l] = rgbToHsl(c.r, c.g, c.b); const [nh, ns, nl] = fn(h, s, l); return hslToRgb(((nh % 360) + 360) % 360, clamp(ns, 0, 100), clamp(nl, 0, 100)); });
}
function recolor(snap: Snapshot, fn: (h: number, s: number, l: number) => [number, number, number]): Snapshot {
  return { ...snap, gradientColors: shiftColors(snap.gradientColors, fn), targetColors: shiftColors(snap.targetColors ?? snap.gradientColors, fn) };
}
function withColors(snap: Snapshot, colors: ColorRGB[]): Snapshot {
  return { ...snap, gradientColors: colors.map(c => ({ ...c })), targetColors: colors.map(c => ({ ...c })) };
}

// The sliders that matter for what is on screen now: those of the gradient and effects in use, with the key the snapshot stores them under.
export function relevantParams(snap: Snapshot): { key: NumKey; min: number; max: number }[] {
  const cats = modCategoriesFor(snap.gradientType, (snap.activeEffects ?? []) as string[], EFFECT_MOD_CATEGORY);
  cats.delete('Palette Mapping');
  const out: { key: NumKey; min: number; max: number }[] = [];
  const seen = new Set<string>();
  for (const p of MODULATABLE_PARAMS) {
    if (!cats.has(p.category)) continue;
    const key = (p.target ?? p.key) as NumKey;
    if (seen.has(key as string) || typeof snap[key] !== 'number') continue;
    seen.add(key as string);
    out.push({ key, min: p.min, max: p.max });
  }
  return out;
}

function tweak(snap: Snapshot, amount: number, rng: () => number): Snapshot {
  const out: Record<string, unknown> = { ...snap };
  for (const { key, min, max } of relevantParams(snap)) {
    const v = snap[key] as number, span = max - min;
    const step = Math.abs(v) >= span * 0.05 ? Math.abs(v) * amount : span * amount * 0.35;
    const moved = clamp(v + (rng() * 2 - 1) * step, min, max);
    const whole = Number.isInteger(v) && Number.isInteger(min) && Number.isInteger(max);
    out[key as string] = whole ? Math.round(moved) : Math.round(moved * 1000) / 1000;
  }
  return out as Snapshot;
}

export function makeVariations(base: Snapshot, strength = 0.5, rng: () => number = Math.random): Variation[] {
  const s = clamp(strength, 0.1, 1);
  const hue = 18 + 50 * s, light = 0.1 + 0.2 * s;
  const list: Variation[] = [];
  list.push({ label: 'cooler', snapshot: recolor(base, (h, sat, l) => [h - hue, sat, l]) });
  list.push({ label: 'warmer', snapshot: recolor(base, (h, sat, l) => [h + hue, sat, l]) });
  list.push({ label: 'darker', snapshot: recolor(base, (h, sat, l) => [h, sat, l * (1 - light)]) });
  list.push({ label: 'lighter', snapshot: recolor(base, (h, sat, l) => [h, sat * (1 - light * 0.4), l + (100 - l) * light]) });
  // busier / smoother: the scale slider the gradient already has
  const scaleKey = (typeof base.fieldScale === 'number' ? 'fieldScale' : null) as NumKey | null;
  list.push({ label: 'busier', snapshot: scaleKey ? ({ ...tweak(base, s * 0.5, rng), [scaleKey]: clamp((base[scaleKey] as number) * (1 + 0.6 * s), 0.3, 3) } as Snapshot) : tweak(base, s, rng) });
  list.push({ label: 'smoother', snapshot: scaleKey ? ({ ...tweak(base, s * 0.5, rng), [scaleKey]: clamp((base[scaleKey] as number) * (1 - 0.45 * s), 0.3, 3) } as Snapshot) : tweak(base, s, rng) });
  // a look from the same gradient's family, if it has one that differs from the current colours
  const looks = (base.gradientType && GRADIENT_LOOKS[base.gradientType]) || [];
  const first = base.gradientColors?.[0];
  const other = looks.find(l => { const c = hexToRgb(l.colors[0]); return !first || Math.abs(c.r - first.r) + Math.abs(c.g - first.g) + Math.abs(c.b - first.b) > 30; });
  if (other) list.push({ label: other.name.toLowerCase(), snapshot: withColors(base, other.colors.map(hexToRgb)) });
  else list.push({ label: 'tweaked', snapshot: tweak(base, s, rng) });
  // one more effect from a small set that suits almost anything, or a wilder tweak when they are all on already
  const active = (base.activeEffects ?? []) as EffectType[];
  const add = GENTLE_EFFECTS.filter(e => !active.includes(e));
  if (add.length > 0) { const e = add[Math.floor(rng() * add.length)]; list.push({ label: '+ ' + String(e).replace('-', ' '), snapshot: { ...tweak(base, s * 0.4, rng), activeEffects: [...active, e] } }); }
  else list.push({ label: 'wilder', snapshot: tweak(base, Math.min(1, s * 1.6), rng) });
  return list;
}
