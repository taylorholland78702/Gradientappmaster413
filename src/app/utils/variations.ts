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

// How many tiles fit is up to the screen, so this makes as many as asked for. The first eight are the named moves, the rest
// go further: stronger or combined moves, the family's other looks, other effects, then plain tweaks.
export function makeVariations(base: Snapshot, strength = 0.5, rng: () => number = Math.random, count = 8): Variation[] {
  const s = clamp(strength, 0.1, 1);
  const hue = 18 + 50 * s, light = 0.1 + 0.2 * s;
  const scaleKey = (typeof base.fieldScale === 'number' ? 'fieldScale' : null) as NumKey | null;
  const scaled = (mult: number): Snapshot => scaleKey
    ? ({ ...tweak(base, s * 0.5, rng), [scaleKey]: clamp((base[scaleKey] as number) * mult, 0.3, 3) } as Snapshot)
    : tweak(base, s, rng);
  const looks = (base.gradientType && GRADIENT_LOOKS[base.gradientType]) || [];
  const first = base.gradientColors?.[0];
  const differs = (hex: string) => { const c = hexToRgb(hex); return !first || Math.abs(c.r - first.r) + Math.abs(c.g - first.g) + Math.abs(c.b - first.b) > 30; };
  const otherLooks = looks.filter(l => differs(l.colors[0]));
  const active = (base.activeEffects ?? []) as EffectType[];
  const addable = GENTLE_EFFECTS.filter(e => !active.includes(e));
  const withEffect = (e: EffectType): Snapshot => ({ ...tweak(base, s * 0.4, rng), activeEffects: [...active, e] });
  const effectLabel = (e: EffectType) => '+ ' + String(e).replace('-', ' ');

  // each entry is built only if it is needed, in the order they are used
  const pool: (() => Variation)[] = [
    () => ({ label: 'cooler', snapshot: recolor(base, (h, sat, l) => [h - hue, sat, l]) }),
    () => ({ label: 'warmer', snapshot: recolor(base, (h, sat, l) => [h + hue, sat, l]) }),
    () => ({ label: 'darker', snapshot: recolor(base, (h, sat, l) => [h, sat, l * (1 - light)]) }),
    () => ({ label: 'lighter', snapshot: recolor(base, (h, sat, l) => [h, sat * (1 - light * 0.4), l + (100 - l) * light]) }),
    () => ({ label: 'busier', snapshot: scaled(1 + 0.6 * s) }),
    () => ({ label: 'smoother', snapshot: scaled(1 - 0.45 * s) }),
    () => (otherLooks[0] ? { label: otherLooks[0].name.toLowerCase(), snapshot: withColors(base, otherLooks[0].colors.map(hexToRgb)) } : { label: 'tweaked', snapshot: tweak(base, s, rng) }),
    () => (addable[0] ? { label: effectLabel(addable[0]), snapshot: withEffect(addable[0]) } : { label: 'wilder', snapshot: tweak(base, Math.min(1, s * 1.6), rng) }),
    () => ({ label: 'vivid', snapshot: recolor(base, (h, sat, l) => [h, sat * (1 + 0.6 * s), l]) }),
    () => ({ label: 'muted', snapshot: recolor(base, (h, sat, l) => [h, sat * (1 - 0.55 * s), l]) }),
    () => ({ label: 'cool and dark', snapshot: recolor(base, (h, sat, l) => [h - hue, sat, l * (1 - light)]) }),
    () => ({ label: 'warm and light', snapshot: recolor(base, (h, sat, l) => [h + hue, sat * (1 - light * 0.3), l + (100 - l) * light]) }),
    () => ({ label: 'much cooler', snapshot: recolor(base, (h, sat, l) => [h - hue * 2, sat, l]) }),
    () => ({ label: 'much warmer', snapshot: recolor(base, (h, sat, l) => [h + hue * 2, sat, l]) }),
    () => ({ label: 'deeper', snapshot: recolor(base, (h, sat, l) => [h, sat * 1.1, l * (1 - light * 1.8)]) }),
    () => ({ label: 'airier', snapshot: recolor(base, (h, sat, l) => [h, sat * 0.85, l + (100 - l) * light * 1.8]) }),
    () => ({ label: 'much busier', snapshot: scaled(1 + 1.2 * s) }),
    () => ({ label: 'much smoother', snapshot: scaled(1 - 0.7 * s) }),
    () => ({ label: 'opposite', snapshot: recolor(base, (h, sat, l) => [h + 180, sat, l]) }),
    () => ({ label: 'wilder', snapshot: tweak(base, Math.min(1, s * 1.6), rng) }),
  ];
  for (const l of otherLooks.slice(1)) pool.push(() => ({ label: l.name.toLowerCase(), snapshot: withColors(base, l.colors.map(hexToRgb)) }));
  for (const e of addable.slice(1)) pool.push(() => ({ label: effectLabel(e), snapshot: withEffect(e) }));
  let extra = 0;
  while (pool.length < count) { const k = ++extra; pool.push(() => ({ label: 'tweak ' + k, snapshot: tweak(base, Math.min(1, s * (0.8 + 0.15 * k)), rng) })); }
  // labels must be distinct even when two moves land on the same name
  const seen = new Set<string>();
  return pool.slice(0, Math.max(0, count)).map(make => {
    const v = make();
    let label = v.label, n = 2;
    while (seen.has(label)) label = `${v.label} ${n++}`;
    seen.add(label);
    return { ...v, label };
  });
}
