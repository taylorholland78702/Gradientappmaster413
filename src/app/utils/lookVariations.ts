import { useSyncExternalStore } from 'react';
import { MODULATABLE_PARAMS, resolveModulationKey } from '../constants/modulatableParams';
import { GRADIENT_MOD_CATEGORY, GLOBAL_CATEGORIES, STYLED_GRADIENTS_CATEGORY } from '../constants/gradientModCategories';
import { EFFECT_MOD_CATEGORY, ALL_EFFECTS, type EffectType } from '../constants/effectRegistry';
import { EFFECT_GROUPS } from '../constants/effectGroups';
import { STYLE_SHAPE_CONTROLS, SHAPE_MAX, SHAPE_MIN } from '../constants/styleShapeControls';
import type { ColorRGB, GradientType } from '../constants/gradientEffects';
import { hslToRgb, rgbToHsl } from './color';
import { RECOLORING_EFFECTS, type Holds, type LookPart } from './shuffleHolds';

// "More like this": six looks a small step away from the one on screen. Each one changes one thing you can see and name, so the six
// differ from each other as well as from where they started.
export const VARIATION_COUNT = 6;
type Look = Record<string, unknown>;
type Rnd = () => number;
const between = (rnd: Rnd, min: number, max: number) => min + rnd() * (max - min);
/** A step of between half and all of `size`, either way. */
const step = (rnd: Rnd, size: number) => (rnd() < 0.5 ? -1 : 1) * between(rnd, size / 2, size);

// Moves a value by up to `amount` of its slider's range. One that was already outside the range is not pulled back in.
function moved(value: number, min: number, max: number, amount: number, rnd: Rnd): number {
  let next = value + step(rnd, amount * (max - min));
  if (next < Math.min(min, value) || next > Math.max(max, value)) next = 2 * value - next; // the other way, when there is no room
  next = Math.min(Math.max(max, value), Math.max(Math.min(min, value), next));
  return Number.isInteger(value) && max - min >= 4 ? Math.round(next) : Math.round(next * 1000) / 1000;
}

function moveSliders(look: Look, categories: Set<string>, amount: number, rnd: Rnd): Look {
  const out = { ...look };
  const done = new Set<string>();
  for (const p of MODULATABLE_PARAMS) {
    const key = resolveModulationKey(p.key);
    const value = look[key];
    if (!categories.has(p.category) || done.has(key) || typeof value !== 'number') continue;
    done.add(key);
    out[key] = moved(value, p.min, p.max, /speed$/i.test(key) ? amount / 3 : amount, rnd);
  }
  return out;
}

function moveShape(look: Look, amount: number, rnd: Rnd): Look {
  const type = look.gradientType as GradientType;
  const categories = new Set([...(GRADIENT_MOD_CATEGORY[type] ?? []), STYLED_GRADIENTS_CATEGORY]);
  const out = moveSliders(look, STYLE_SHAPE_CONTROLS[type] ? categories : new Set(GRADIENT_MOD_CATEGORY[type] ?? []), amount, rnd);
  const controls = STYLE_SHAPE_CONTROLS[type];
  if (controls) {
    const all = (look.fieldShapes ?? {}) as Record<string, number[]>;
    out.fieldShapes = { ...all, [type]: controls.map((c, i) => moved(all[type]?.[i] ?? c.initial ?? 1, c.min ?? SHAPE_MIN, c.max ?? SHAPE_MAX, amount, rnd)) };
  }
  const turn = step(rnd, amount * 180);
  for (const key of ['gradientAngle', 'targetAngle']) if (typeof look[key] === 'number') out[key] = ((look[key] as number) + turn + 360) % 360;
  return out;
}

function moveColors(look: Look, turn: number, light: number, rich: number): Look {
  const shift = (c: ColorRGB) => {
    const [h, s, l] = rgbToHsl(c.r, c.g, c.b);
    return hslToRgb((h + turn + 360) % 360, Math.min(100, Math.max(0, s * (1 + rich))), Math.min(96, Math.max(3, l + light * (l < 8 ? 0.2 : 1))));
  };
  const list = ((look.targetColors ?? look.gradientColors) as ColorRGB[]).map(shift);
  return { ...look, gradientColors: list, targetColors: list.map(c => ({ ...c })) };
}

const effectsOf = (look: Look) => (Array.isArray(look.activeEffects) ? look.activeEffects as EffectType[] : []);
function moveEffects(look: Look, amount: number, rnd: Rnd): Look {
  const own = new Set(effectsOf(look).flatMap(e => EFFECT_MOD_CATEGORY[e] ?? []).filter(c => !(GLOBAL_CATEGORIES as readonly string[]).includes(c)));
  // The Grid effect shares the Grid gradient's sliders, which are part of the shape.
  own.delete('Grid');
  return moveSliders(look, own, amount, rnd);
}
/** One effect traded for a neighbor from the same group, or a gentle one added when there is none. */
function swapEffect(look: Look, holds: Holds, rnd: Rnd): Look {
  const list = effectsOf(look);
  const allowed = (e: EffectType) => ALL_EFFECTS.includes(e) && !list.includes(e) && !(holds.has('colors') && RECOLORING_EFFECTS.includes(e));
  const pick = (from: EffectType[]) => from[Math.floor(rnd() * from.length)];
  const at = Math.floor(rnd() * list.length);
  const group = EFFECT_GROUPS.find(g => g.items.includes(list[at]));
  const next = pick((group?.items ?? (['bloom', 'vignette', 'grain', 'chromatic', 'mirror', 'liquid'] as EffectType[])).filter(allowed));
  if (!next) return look;
  return { ...look, activeEffects: list.length ? list.map((e, i) => (i === at ? next : e)) : [next] };
}

// Some effects have no sliders of their own to move, so those are swapped instead.
function moveOrSwap(look: Look, holds: Holds, rnd: Rnd): Look {
  const next = moveEffects(look, 0.24, rnd);
  return Object.keys(next).some(k => next[k] !== look[k]) ? next : swapEffect(look, holds, rnd);
}

const RECIPES: { part: LookPart; make: (look: Look, holds: Holds, rnd: Rnd) => Look }[] = [
  { part: 'colors', make: (l, _h, r) => moveColors(l, step(r, 28), 0, 0) },
  { part: 'gradient', make: (l, _h, r) => moveShape(l, 0.16, r) },
  { part: 'effects', make: moveOrSwap },
  { part: 'colors', make: (l, _h, r) => moveColors(l, step(r, 8), step(r, 11), step(r, 0.25)) },
  { part: 'effects', make: swapEffect },
  { part: 'gradient', make: (l, _h, r) => ({ ...moveShape(l, 0.24, r), structuralSeed: Math.floor(r() * 1_000_000) }) },
];
export const canVary = (holds: Holds): boolean => RECIPES.some(r => !holds.has(r.part));

/** Six looks near this one, leaving the kept parts alone. */
export function lookVariations<T extends object>(look: T, holds: Holds, rnd: Rnd = Math.random): T[] {
  const usable = RECIPES.filter(r => !holds.has(r.part));
  if (!usable.length) return [];
  const seen = new Set([JSON.stringify(look)]);
  return Array.from({ length: VARIATION_COUNT }, (_, i) => {
    let next = look as Look;
    // Chance can land on the same one twice; roll again when it does.
    for (let t = 0; t < 8 && seen.has(JSON.stringify(next)); t++) next = usable[i % usable.length].make(look as Look, holds, rnd);
    seen.add(JSON.stringify(next));
    return next as T;
  });
}

// What Presets > Combine shows. `trying` is true for the moment the six are being drawn behind a still copy of the picture: Shuffle,
// Undo, loading a look and the Live output window wait for it.
export interface Variation { url: string; data: object }
interface State { list: Variation[]; picked: number | null; trying: boolean }
let state: State = { list: [], picked: null, trying: false };
const listeners = new Set<() => void>();
export function setVariations(patch: Partial<State>): void { state = { ...state, ...patch }; listeners.forEach(l => l()); }
export const getVariations = (): State => state;
export const isTrying = (): boolean => state.trying;
/** The look on screen was replaced by another one, so its variations no longer belong to it. */
export const forgetVariations = (): void => { if (state.list.length) setVariations({ list: [], picked: null }); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useVariations = (): State => useSyncExternalStore(subscribe, getVariations, getVariations);
