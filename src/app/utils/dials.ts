import { EFFECT_LABELS, EFFECT_MOD_CATEGORY } from '../constants/effectRegistry';
import { GRADIENT_DISPLAY_NAMES, STYLE_FIELD_GRADIENT_TYPES, type GradientType } from '../constants/gradientEffects';
import { GRADIENT_MOD_CATEGORY, STYLED_GRADIENTS_CATEGORY } from '../constants/gradientModCategories';
import { LOOK_SLIDERS } from '../constants/lookSliders';
import { MODULATABLE_PARAMS, resolveModulationKey } from '../constants/modulatableParams';
import { SHAPE_MAX, SHAPE_MIN, STYLE_SHAPE_CONTROLS } from '../constants/styleShapeControls';
import { EFFECT_SPEED_KEYS } from '../constants/effectSpeeds';

// The seven simple sliders of Look. Each one moves a set of the real sliders of whatever is on, all in one go, and opens to show them.
// The middle is the look as it was; either end is most of the way to each slider's own end. Nothing is stored in a look but the real
// settings, so saved looks, links and Shuffle know nothing about these.
export type DialId = 'scale' | 'detail' | 'motion' | 'finish' | 'color' | 'range' | 'music';
export const DIALS: { id: DialId; label: string; title: string }[] = [
  { id: 'scale', label: 'Scale', title: 'How big and how far apart things are' },
  { id: 'detail', label: 'Detail', title: 'How much there is, and how it is shaped' },
  { id: 'motion', label: 'Motion', title: 'How fast everything moves' },
  { id: 'finish', label: 'Finish', title: 'How strong the effects are' },
  { id: 'color', label: 'Color', title: 'Turns every color around the wheel together' },
  { id: 'range', label: 'Range', title: 'Softer and flatter, or more contrast' },
  { id: 'music', label: 'Music', title: 'How much sound moves the picture' },
];

export interface DialControl { key: string; label: string; min: number; max: number; step: number; category: string; owner: string }
export type DialControls = Record<DialId, DialControl[]>;

const MOTION = /speed|drift|flow|spin|rotat|turn|pace|sway|scroll|swing|wobble|roam|roll|flicker|refresh|strobe|breath|change/i;
const COLOR = /hue|tint|rainbow|chroma|colou?r|theme/i;
const RANGE = /contrast|bands$|repeats|palette|level|exposure|bias|bright|whiteness|shade/i;
const SCALE = /scale|size|zoom|width|height|radius|length|reach|spread|spacing|thick|gap|period|offset/i;

/** Which of the seven a slider belongs to, by its name. An effect's are all its finish, apart from how fast it moves. */
export function dialOf(label: string, isEffect: boolean): DialId {
  if (isEffect) return /speed|pace|drift/i.test(label) ? 'motion' : 'finish';
  return MOTION.test(label) ? 'motion' : COLOR.test(label) ? 'color' : RANGE.test(label) ? 'range' : SCALE.test(label) ? 'scale' : 'detail';
}

/** Gradients that move, so have the one shared Speed: the styled ones, and these. Angle, Grid, Windmill, Radial Burst and Tiling move by
 *  turning (or, for Tiling, drifting) when Play is on, and Speed sets that pace too. */
const ANIMATED_GRADIENTS = ['caustics', 'lava-lamp', 'marble', 'metaballs', 'truchet', 'attractor', 'particles', 'reaction-diffusion', 'julia', 'shapes', 'noise', 'radial', 'voronoi', 'angle', 'grid', 'windmill', 'radial-burst', 'tiling'];
export const hasSpeed = (g: string): boolean => (STYLE_FIELD_GRADIENT_TYPES as readonly string[]).includes(g) || ANIMATED_GRADIENTS.includes(g);

/** Gradients that take the palette through the shared Contrast and Palette settings. */
const isMapped = (g: string) => (STYLE_FIELD_GRADIENT_TYPES as readonly string[]).includes(g) || ['caustics', 'marble', 'reaction-diffusion', 'topographic', 'julia'].includes(g);

export interface DialModes { particlesMode?: string; shapesMode?: string; windmillMode?: string; blurType?: string; paletteMode?: string }
/** Categories of a gradient that has modes: only the one that is on. */
function gradientCategories(g: string, m: DialModes): string[] {
  if (g === 'particles') return [m.particlesMode === 'flow-field' ? 'Flow Field' : m.particlesMode === 'marks' ? 'Marks' : 'Particles'];
  if (g === 'shapes') return [m.shapesMode === 'polar-grid' ? 'Polar Grid' : 'Shapes'];
  if (g === 'windmill') return [m.windmillMode === 'helix' ? 'Helix' : 'Windmill'];
  const own = GRADIENT_MOD_CATEGORY[g] ?? [];
  return (STYLE_FIELD_GRADIENT_TYPES as readonly string[]).includes(g) ? [...own, STYLED_GRADIENTS_CATEGORY] : own;
}
const isHiddenByMode = (key: string, m: DialModes) =>
  (key === 'paletteBands' && (m.paletteMode ?? 'linear') === 'linear')
  || (key.startsWith('blur') && !!m.blurType && !key.startsWith({ gaussian: 'blurGaussian', motion: 'blurMotion' }[m.blurType] ?? 'blurRadial'));

/** Every real slider behind the seven, for what is on now. */
export function dialControls(gradient: string, effects: readonly string[], modes: DialModes = {}): DialControls {
  const out: DialControls = { scale: [], detail: [], motion: [], finish: [], color: [], range: [], music: [] };
  const seen = new Set<string>();
  const add = (category: string, owner: string, isEffect: boolean) => {
    for (const p of MODULATABLE_PARAMS) {
      if (p.category !== category) continue;
      const key = resolveModulationKey(p.key);
      if (seen.has(key) || isHiddenByMode(key, modes)) continue;
      const shape = ['fieldShapeA', 'fieldShapeB', 'fieldShapeC'].indexOf(key);
      const own = shape >= 0 ? STYLE_SHAPE_CONTROLS[gradient as GradientType]?.[shape] : undefined;
      const speed = EFFECT_SPEED_KEYS.find(k => key === `${k}Speed`);
      const spec = shape >= 0 ? own && { label: own.label, min: own.min ?? SHAPE_MIN, max: own.max ?? SHAPE_MAX, step: own.step ?? 0.05 }
        : speed ? { label: 'Speed', min: 0, max: 4, step: 0.1 } : LOOK_SLIDERS[key];
      if (!spec) continue;
      seen.add(key);
      out[dialOf(spec.label, isEffect)].push({ key, ...spec, category, owner });
    }
  };
  const name = GRADIENT_DISPLAY_NAMES[gradient as GradientType] ?? gradient;
  if (hasSpeed(gradient)) out.motion.push({ key: 'vcrPlaybackSpeed', label: 'Speed', min: 0.1, max: 4, step: 0.1, category: '', owner: name });
  if (isMapped(gradient)) add('Palette Mapping', name, false);
  for (const c of gradientCategories(gradient, modes)) add(c, name, false);
  for (const e of effects) for (const c of EFFECT_MOD_CATEGORY[e] ?? []) add(c, EFFECT_LABELS[e as keyof typeof EFFECT_LABELS] ?? e, true);
  return out;
}

export const MIDDLE = 50;
/** How much of the way to a slider's own end the far end of a simple one goes: enough to see, short of the settings that break a look. */
const REACH: Partial<Record<DialId, number>> = { motion: 1, finish: 0.9 };

/** Where one real slider goes when its simple one is at `at` (0-100, 50 is where it started). */
export function dialValue(id: DialId, at: number, start: number, c: Pick<DialControl, 'min' | 'max' | 'step'>): number {
  if (at === MIDDLE) return start;
  const by = ((at - MIDDLE) / MIDDLE) * (REACH[id] ?? 0.75);
  const v = by > 0 ? start + (Math.max(c.max, start) - start) * by : start + (start - Math.min(c.min, start)) * by;
  return Number((c.min + Math.round((v - c.min) / c.step) * c.step).toFixed(4));
}

type Values = Record<string, number>;
const near = (a: number, b: number) => Math.abs(a - b) < 1e-3;
/** Remembers where each simple slider is and what the look was before it moved. It lets go as soon as something else has changed those
 *  settings (Shuffle, a preset, undo, the real sliders), and is then back in the middle. */
export function createDialMemory() {
  const kept = new Map<DialId, { at: number; start: Values; put: Map<string, number[]> }>();
  const isOurs = (id: DialId, now: Values) => {
    const k = kept.get(id), keys = Object.keys(now);
    return !!k && keys.length === Object.keys(k.start).length && keys.every(key => key in k.start && (near(now[key], k.start[key]) || (k.put.get(key) ?? []).some(v => near(v, now[key]))));
  };
  return {
    /** Where the slider should be drawn. */
    at(id: DialId, now: Values): number {
      const k = kept.get(id);
      return k && isOurs(id, now) && !Object.keys(now).every(key => near(now[key], k.start[key])) ? k.at : MIDDLE;
    },
    /** Moves it, and says what each real slider should now be. */
    move(id: DialId, at: number, controls: DialControl[], now: Values): Values {
      if (!isOurs(id, now)) kept.set(id, { at: MIDDLE, start: { ...now }, put: new Map() });
      const k = kept.get(id)!, out: Values = {};
      k.at = at;
      for (const c of controls) {
        out[c.key] = dialValue(id, at, k.start[c.key], c);
        k.put.set(c.key, [...(k.put.get(c.key) ?? []), out[c.key]].slice(-40));
      }
      return out;
    },
  };
}
