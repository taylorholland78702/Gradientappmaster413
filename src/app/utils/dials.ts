import { EFFECT_LABELS, EFFECT_MOD_CATEGORY } from '../constants/effectRegistry';
import { GRADIENT_DISPLAY_NAMES, STYLE_FIELD_GRADIENT_TYPES, type GradientType } from '../constants/gradientEffects';
import { GRADIENT_MOD_CATEGORY, STYLED_GRADIENTS_CATEGORY } from '../constants/gradientModCategories';
import { FINISH_REVERSED, FINISH_STILL, finishPart, gradientPlace } from '../constants/dialTuning';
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
  { id: 'range', label: 'Range', title: 'Colors closer together, or more contrast' },
  { id: 'music', label: 'Music', title: 'How much sound moves the picture' },
];

export interface DialControl { key: string; label: string; min: number; max: number; step: number; category: string; owner: string;
  /** -1 when the real slider goes down as the simple one goes up, 0 when the simple one shows it but never moves it. */
  turn?: -1 | 0;
  /** Goes only this much of the usual way. */
  part?: number }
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
  if (g === 'shapes') return [...(m.shapesMode === 'polar-grid' ? ['Polar Grid'] : []), 'Shapes'];
  if (g === 'windmill') return [m.windmillMode === 'helix' ? 'Helix' : 'Windmill'];
  const own = GRADIENT_MOD_CATEGORY[g] ?? [];
  return (STYLE_FIELD_GRADIENT_TYPES as readonly string[]).includes(g) ? [...own, STYLED_GRADIENTS_CATEGORY] : own;
}
const isHiddenByMode = (key: string, m: DialModes) =>
  (!!m.shapesMode && (m.shapesMode === 'polar-grid' ? ['concentricRingWidth', 'shapesSides', 'shapesCount'].includes(key) : key === 'concentricRingCount'))
  || (key === 'paletteBands' && (m.paletteMode ?? 'linear') === 'linear')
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
      const place = isEffect ? undefined : gradientPlace(gradient, key, spec.label);
      if (place === 'none') continue;
      const isStill = isEffect ? FINISH_STILL.has(key) : place === 'still';
      const isReversed = isEffect ? FINISH_REVERSED.has(key) : !!place?.startsWith('-');
      const id = place && !isStill ? place.replace('-', '') as DialId : dialOf(spec.label, isEffect);
      // Contrast crowds out the colors in the middle of the palette, and Range has the colors themselves to move as well.
      const part = isEffect ? finishPart(key) : key === 'fieldContrast' ? 0.5 : undefined;
      out[id].push({ key, ...spec, category, owner, ...(isStill ? { turn: 0 as const } : isReversed ? { turn: -1 as const } : {}), ...(part ? { part } : {}) });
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
const REACH: Partial<Record<DialId, number>> = { motion: 0.9, finish: 0.85 };
/** The real sliders a simple one moves; the rest of its list is only shown. */
export const moved = (controls: readonly DialControl[]): DialControl[] => controls.filter(c => c.turn !== 0);

/** Where one real slider goes when its simple one is at `at` (0-100, 50 is where it started). `share` is how many it moves with: sliders
 *  that all make things bigger add up, so each goes less far. */
export function dialValue(id: DialId, at: number, start: number, c: Pick<DialControl, 'min' | 'max' | 'step' | 'turn' | 'part'>, share = 1): number {
  if (at === MIDDLE || c.turn === 0) return start;
  const by = ((at - MIDDLE) / MIDDLE) * (REACH[id] ?? 0.75) * (c.turn ?? 1) * (c.part ?? 1) / (id === 'scale' ? Math.sqrt(share) : 1);
  const end = by > 0 ? Math.max(c.max, start) : Math.min(c.min, start);
  // A slider that runs from 2 to 200 is felt in doublings, so it moves in them; otherwise the first nudge would be most of the change.
  const v = c.min > 0 && c.max / c.min >= 6 ? start * (end / start) ** Math.abs(by) : start + (end - start) * Math.abs(by);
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
      if (!k || !isOurs(id, now)) return MIDDLE;
      const isAt = (v: (key: string) => number | undefined) => Object.keys(now).every(key => near(now[key], v(key) ?? NaN));
      // A nudge too small to change anything yet still counts; back at the start any other way (undo) is the middle.
      return isAt(key => k.put.get(key)?.at(-1)) || !isAt(key => k.start[key]) ? k.at : MIDDLE;
    },
    /** Moves it, and says what each real slider should now be. */
    move(id: DialId, at: number, controls: DialControl[], now: Values): Values {
      if (!isOurs(id, now)) kept.set(id, { at: MIDDLE, start: { ...now }, put: new Map() });
      const k = kept.get(id)!, out: Values = {};
      k.at = at;
      // Turning Finish up makes what is there stronger. A part that is off (dust, a tint) stays off, unless its effect has nothing on.
      const isOff = (c: DialControl) => c.min === 0 && k.start[c.key] === 0;
      const isLeftOff = (c: DialControl) => id === 'finish' && isOff(c) && controls.some(o => o.owner === c.owner && o.turn !== 0 && !isOff(o));
      for (const c of moved(controls)) {
        out[c.key] = isLeftOff(c) ? 0 : dialValue(id, at, k.start[c.key], c, moved(controls).length);
        k.put.set(c.key, [...(k.put.get(c.key) ?? []), out[c.key]].slice(-40));
      }
      return out;
    },
    /** Takes the look as it is for this slider's middle. */
    settle(id: DialId): void { kept.delete(id); },
  };
}
