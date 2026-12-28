import { mixLayers, type Layers } from './layers';
import { NO_AREAS, mixAreas } from './effectAreas';
import { activeCategories, isRelevant, isClock, SHARE_AUDIO_ONLY, SHARE_NEVER } from '../constants/shareRelevance';
import { SHARE_DEFAULTS_V1 } from '../constants/shareDefaults';
import { STYLE_FIELD_GRADIENT_TYPES, type ColorRGB, type GradientType } from '../constants/gradientEffects';
import { MODULATABLE_PARAMS, resolveModulationKey } from '../constants/modulatableParams';
import { STYLE_SHAPE_CONTROLS } from '../constants/styleShapeControls';
import { adjustColorArrayLength, blendRgb, evenStops } from './color';
import { partsOf } from './shuffleHolds';

/** The second gradient of a blend. `over` is the gradient it was made for: with any other one on screen it is ignored.
 *  `params` are the settings both gradients read that can't meet halfway (a mode, the random arrangement), as the second one had them. */
export interface BlendGradient { over: string; type: string; amount: number; params: Record<string, string | number | boolean>; /** Which of the two looks this gradient is from, while they are being blended. */ side?: 'from' | 'to' }
/** How strongly an effect shows, 0 to 1. One that is not listed is fully on. */
export type BlendEffects = Record<string, number>;
export const NO_WEIGHTS: BlendEffects = {};

type Look = Record<string, unknown>;
const ANGLES = new Set(['gradientAngle', 'targetAngle']);
// Settings of the app or the room rather than of the picture: a blend leaves them as they are now.
const isLive = (key: string) => SHARE_NEVER.has(key) || isClock(key) || SHARE_AUDIO_ONLY.has(key) || key === 'isAudioEnabled' || key === 'canvasAspect';
// Settings a gradient is drawn with: its own, and how the palette is laid out on it.
const steersGradient = (key: string) => key !== 'submittedAIPrompt' && key !== 'gradientType' && partsOf(key).some(p => p === 'gradient' || p === 'colors');
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const effectsOf = (l: Look): string[] => (Array.isArray(l.activeEffects) ? l.activeEffects as string[] : []);
const colorsOf = (l: Look): ColorRGB[] => (l.targetColors ?? l.gradientColors ?? []) as ColorRGB[];

// Rows, sides and the like only come whole. The settings table has no step size, so a short range or a name that can't be a count says not.
const RANGE = new Map(MODULATABLE_PARAMS.map(p => [resolveModulationKey(p.key), p.max - p.min]));
const isCount = (key: string) => (RANGE.get(key) ?? 100) >= 4 && !/speed|scale|zoom|opacity|amount|strength|intensity/i.test(key);

function mixNumber(key: string, a: number, b: number, t: number): number {
  if (ANGLES.has(key)) return a + ((((b - a) % 360) + 540) % 360 - 180) * t; // the short way round
  const v = lerp(a, b, t);
  return Number.isInteger(a) && Number.isInteger(b) && isCount(key) ? Math.round(v) : v;
}

// The first look's effects in their order, with the second's own ones slotted in after the effect they followed there.
function mergeEffects(a: string[], b: string[]): string[] {
  const out = [...a];
  b.forEach((e, i) => { if (!out.includes(e)) out.splice(i === 0 ? 0 : out.indexOf(b[i - 1]) + 1, 0, e); });
  return out;
}

function shapesFor(type: string, look: Look): Record<string, number> {
  const own = ((look.fieldShapes ?? {}) as Record<string, number[]>)[type];
  const controls = STYLE_SHAPE_CONTROLS[type as GradientType];
  return Object.fromEntries(['fieldShapeA', 'fieldShapeB', 'fieldShapeC'].map((k, i) => [k, own?.[i] ?? controls?.[i]?.initial ?? 1]));
}

/** The look `t` (0 to 1) of the way from one to the other. `live` is what is on screen, for the settings a blend leaves alone. */
export function blendLooks(from: object, to: object, t: number, live: object): Look {
  const a = from as Look, b = to as Look, now = live as Look;
  const out: Look = {};
  const near = t < 0.5 ? a : b, far = t < 0.5 ? b : a;
  const nearType = String(near.gradientType ?? 'angle'), farType = String(far.gradientType ?? 'angle');
  const fxA = effectsOf(a), fxB = effectsOf(b);
  const none = new Set<string>();
  const lookOf = (l: Look) => ({ gradientType: String(l.gradientType ?? 'angle'), effects: effectsOf(l), audioOn: false, bound: none });
  const la = lookOf(a), lb = lookOf(b);
  const ca = activeCategories(la.gradientType, fxA), cb = activeCategories(lb.gradientType, fxB);
  const params: BlendGradient['params'] = {};
  const ends = t <= 0 || t >= 1;

  for (const key of new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(now)])) {
    if (isLive(key)) { if (key in now) out[key] = now[key]; continue; }
    const va = a[key] ?? SHARE_DEFAULTS_V1[key], vb = b[key] ?? SHARE_DEFAULTS_V1[key];
    const vNear = t < 0.5 ? va : vb, vFar = t < 0.5 ? vb : va;
    if (ends || va === undefined || vb === undefined) { out[key] = vNear ?? vFar; continue; }
    // A setting only one of them uses keeps that one's value for as long as it shows.
    const inA = isRelevant(key, la, ca), inB = isRelevant(key, lb, cb);
    if (inA !== inB) { out[key] = inA ? va : vb; continue; }
    if (typeof va === 'number' && typeof vb === 'number' && key !== 'structuralSeed' && inA) { out[key] = mixNumber(key, va, vb, t); continue; }
    out[key] = vNear;
    if (inA && !same(va, vb) && typeof vFar !== 'object' && steersGradient(key)) params[key] = vFar as string | number | boolean;
  }
  out.layers = mixLayers(a.layers as Layers | undefined, b.layers as Layers | undefined, t);
  if (ends) {
    out.blendGradient = near.blendGradient ?? null;
    out.blendEffects = near.blendEffects ?? NO_WEIGHTS;
    out.effectAreas = near.effectAreas ?? NO_AREAS;
    return out;
  }

  const colors = blendColors(a, b, t);
  if (colors) {
    const n = colors.length;
    out.gradientColors = colors;
    out.targetColors = colors.map(c => ({ ...c }));
    const stops = (l: Look) => (Array.isArray(l.paletteStops) && l.paletteStops.length === n && colorsOf(l).length === n ? l.paletteStops as number[] : null);
    const sa = stops(a), sb = stops(b), even = evenStops(n);
    out.paletteStops = sa || sb ? even.map((e, i) => lerp(sa?.[i] ?? e, sb?.[i] ?? e, t)) : [];
  }
  // Changing the drawing size at every step would stutter.
  out.resolutionMultiplier = Math.min(Number(a.resolutionMultiplier ?? 1), Number(b.resolutionMultiplier ?? 1));

  const shA = (a.fieldShapes ?? {}) as Record<string, number[]>, shB = (b.fieldShapes ?? {}) as Record<string, number[]>;
  out.fieldShapes = { ...shA, ...shB, [la.gradientType]: shA[la.gradientType], [lb.gradientType]: shB[lb.gradientType] };
  if (la.gradientType === lb.gradientType) {
    const pa = Object.values(shapesFor(nearType, a)), pb = Object.values(shapesFor(nearType, b));
    (out.fieldShapes as Record<string, number[]>)[nearType] = pa.map((v, i) => lerp(v, pb[i], t));
  }
  for (const [k, v] of Object.entries(out.fieldShapes as Look)) if (!v) delete (out.fieldShapes as Look)[k];

  out.gradientType = nearType;
  // Two shader gradients of one kind can also be drawn twice, so a different mode or arrangement fades as well. The older
  // gradients keep running state, one set each, so for those the setting changes over halfway.
  const styled = (STYLE_FIELD_GRADIENT_TYPES as string[]).includes(farType);
  out.blendGradient = farType !== nearType || (styled && Object.keys(params).length > 0)
    ? { over: nearType, type: farType, amount: t < 0.5 ? t : 1 - t, side: t < 0.5 ? 'to' : 'from', params: { ...params, ...(styled ? shapesFor(farType, out) : {}) } } satisfies BlendGradient
    : null;

  out.activeEffects = mergeEffects(fxA, fxB);
  out.blendEffects = blendWeights(a, b, t);
  out.effectAreas = t < 0.5 ? mixAreas(a, b) : mixAreas(b, a);
  return out;
}

/** The effects of both looks that are only partly on at `t`. */
export function blendWeights(from: object, to: object, t: number): BlendEffects {
  const weight = (l: Look, e: string) => (effectsOf(l).includes(e) ? ((l.blendEffects ?? NO_WEIGHTS) as BlendEffects)[e] ?? 1 : 0);
  const weights: BlendEffects = {};
  for (const e of new Set([...effectsOf(from as Look), ...effectsOf(to as Look)])) {
    const w = lerp(weight(from as Look, e), weight(to as Look, e), t);
    if (w < 1) weights[e] = w;
  }
  return weights;
}

/** Both palettes at `t`, as long as the longer one. */
export function blendColors(from: object, to: object, t: number): ColorRGB[] | null {
  const a = colorsOf(from as Look), b = colorsOf(to as Look), n = Math.max(a.length, b.length);
  if (!a.length || !b.length) return null;
  const toB = adjustColorArrayLength(b, n);
  return adjustColorArrayLength(a, n).map((c, i) => blendRgb(c, toB[i], t));
}

/** Cleans the two blend settings of a look that came from outside the app. */
export function cleanBlend(gradient: unknown, effects: unknown, knownGradient: (id: string) => boolean, knownEffect: (id: string) => boolean): { gradient: BlendGradient | null; effects: BlendEffects } {
  const unit = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null);
  const weights: BlendEffects = {};
  if (effects && typeof effects === 'object' && !Array.isArray(effects)) {
    for (const [id, v] of Object.entries(effects)) { const w = unit(v); if (knownEffect(id) && w !== null) weights[id] = w; }
  }
  const g = gradient as Partial<BlendGradient> | null;
  const amount = unit(g?.amount);
  if (!g || typeof g !== 'object' || amount === null || typeof g.type !== 'string' || typeof g.over !== 'string' || !knownGradient(g.type) || !knownGradient(g.over)) return { gradient: null, effects: weights };
  const params: BlendGradient['params'] = {};
  for (const [k, v] of Object.entries(g.params && typeof g.params === 'object' ? g.params : {})) {
    const shape = /^fieldShape[ABC]$/.test(k);
    if (typeof v === 'number' ? !Number.isFinite(v) || Math.abs(v) > 1e7 : typeof v !== 'string' && typeof v !== 'boolean') continue;
    if (shape ? typeof v !== 'number' : typeof v !== typeof SHARE_DEFAULTS_V1[k] || !steersGradient(k)) continue;
    params[k] = typeof v === 'string' ? v.slice(0, 40) : v as number | boolean;
  }
  return { gradient: { over: g.over, type: g.type, amount, ...(g.side === 'from' || g.side === 'to' ? { side: g.side } : {}), params }, effects: weights };
}
