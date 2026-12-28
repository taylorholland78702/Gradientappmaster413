import type { EffectType, GradientType } from './gradientEffects';

// Hand-made taste for Shuffle. Random effects on random gradients land on a good look only part of the time; this
// records which effects flatter which kinds of gradient, which pairs fight each other, and the moods a shuffle can
// take. It is data, so changing what Shuffle likes means editing this file and nothing else.

// The learner (utils/shuffleLearning.ts) still records what you keep, love and undo, but its odds multipliers only steer
// Shuffle while this is true. Off for now; flip it back to bring learned taste back.
export const USE_LEARNED_TASTE = false;

export type GradientKind = 'dark-ground' | 'smooth' | 'pattern' | 'particles';

// How a gradient looks, for choosing effects: a few bright shapes on black, a soft full-frame field, a repeating
// pattern or geometry, or scattered points. Anything not listed is a smooth field.
const KIND_MEMBERS: Record<Exclude<GradientKind, 'smooth'>, GradientType[]> = {
  'dark-ground': ['metalblobs', 'metalsea', 'fractalbulb', 'fractalhalls', 'smokecolumn', 'smokeburst', 'crystalcluster', 'crystalcave', 'laserfans', 'lasersheets', 'cloudstorm', 'bokeh', 'eclipse', 'edge-glow', 'embers', 'rays', 'vortex', 'curtains', 'lava-lamp', 'tunnel', 'corridor', 'globe', 'wormhole', 'horizon', 'shells', 'linefield', 'globedots', 'globewire', 'globecheck', 'orb', 'growth', 'planet', 'wires', 'globemirror', 'curtainrain', 'dotrings', 'orbits', 'urchin', 'globecraters', 'globecontour', 'metasplit', 'ripples', 'bubbles', 'discoballs', 'specbars', 'specscope', 'specring', 'rosecurves', 'dotmandala', 'slice', 'beams', 'spectral', 'particlering', 'glassblob', 'bubblering', 'crumple', 'beadcorridor', 'gyro', 'hextunnel', 'bokehhex', 'bokehring', 'bokehclear', 'ptsphere', 'pttorus', 'orbitgrid', 'arccells', 'glyphfield', 'ptvase', 'dotdissolve', 'fibsphere', 'armillary', 'starfield', 'constellation', 'breathingorb', 'epicycle', 'phyllo', 'lightrails', 'prismspokes'],
  pattern: ['grid', 'shapes', 'tiling', 'truchet', 'voronoi', 'topographic', 'windmill', 'julia', 'reaction-diffusion', 'radial-burst', 'automata', 'flowlines', 'isoblocks', 'sprouts',
    // Flat, hard-edged shapes in a few distinct colours (and the stripe and ring fields built the same way).
    'warpgrid', 'petaltiles', 'crossstitch', 'splitrings', 'halfmoons', 'overlaprosette', 'sawswirl', 'orbfield', 'echostack', 'overlapdots', 'shearquad', 'fanfold', 'brushbloom', 'beadspokes', 'linemaze', 'isogrid', 'gzhelbrush', 'capsulestack', 'litcaps', 'wirereveal', 'facetdrift', 'contentcorridor', 'contentdrum'],
  particles: ['particles', 'attractor', 'fireworks', 'lightning'],
};

export const gradientKind = (gradient: string | null | undefined): GradientKind => {
  for (const [kind, members] of Object.entries(KIND_MEMBERS) as [GradientKind, GradientType[]][]) {
    if (members.includes(gradient as GradientType)) return kind;
  }
  return 'smooth';
};

// How well an effect suits each kind of gradient: +2 flatters it, 0 is neutral, -2 usually hurts it (hides the
// gradient, clutters it, or fights what it already does). Effects not listed are neutral.
export const EFFECT_AFFINITY: Record<GradientKind, Partial<Record<EffectType, number>>> = {
  'dark-ground': {
    bloom: 2, 'aura-glow': 2, halftone: 2, ascii: 2, grain: 1, chromatic: 1, shift: 1, crt: 1, mirror: 1, kaleidoscope: 1,
    wave: -1, vignette: -1, posterize: -1, dither: -1, invert: -1, 'grid-effect': -1, vhs: -1, 'slit-scan': -1, feedback: -1,
    smear: 1,
    duotone: -2, 'oil-paint': -2, impasto: -2, gesso: -2,
    stipple: 1, engrave: 1, 'quad-mosaic': -1,
  },
  smooth: {
    grain: 2, bloom: 1, chromatic: 1, liquid: 1, shift: 1, mirror: 1, kaleidoscope: 1,
    'oil-paint': 1, wave: -1, vignette: -1, blur: -1, feedback: -1, vhs: -1, 'slit-scan': -1,
    stipple: 1, beads: 1, 'quad-mosaic': 1,
  },
  pattern: {
    halftone: 2, ascii: 2, grain: 1, chromatic: 1, bloom: 1, shift: 1, crt: 1, liquid: 1, mirror: 1,
    wave: -1, vignette: -1, pixelate: -1, triangulate: -1, blur: -1, 'slit-scan': -1, vhs: -1, feedback: -1,
    smear: -1,
    'grid-effect': -2,
    beads: -1, 'quad-mosaic': -1, stipple: -1, engrave: -1,
  },
  particles: {
    bloom: 2, 'aura-glow': 2, chromatic: 1, grain: 1, mirror: 1,
    wave: -1, vignette: -1, blur: -1, posterize: -2, dither: -2, halftone: -2, 'oil-paint': -2, impasto: -2, duotone: -2, pixelate: -2,
    'quad-mosaic': -2, beads: -1, stipple: -1, smear: 1,
  },
};

// Pairs that work against each other (negative) or work well together (positive), added to a look's score once
// when both are in the stack.
export const EFFECT_PAIRS: readonly [EffectType, EffectType, number][] = [
  ['kaleidoscope', 'mirror', -3], ['kaleidoscope', 'triangulate', -2],
  ['pixelate', 'halftone', -3], ['halftone', 'dither', -3], ['posterize', 'dither', -2], ['posterize', 'halftone', -2],
  ['blur', 'pixelate', -2], ['ascii', 'emoji', -3], ['ascii', 'pixelate', -2],
  ['feedback', 'chromatic-trails', -2], ['feedback', 'slit-scan', -2], ['chromatic-trails', 'slit-scan', -2],
  ['oil-paint', 'impasto', -3], ['impasto', 'gesso', -2], ['duotone', 'posterize', -1],
  ['bloom', 'aura-glow', -1], ['wave', 'liquid', -1], ['chromatic', 'shift', -1],
  ['bloom', 'chromatic', 1], ['vhs', 'crt', 1],
  ['smear', 'feedback', -3], ['smear', 'chromatic-trails', -3], ['smear', 'slit-scan', -2], ['smear', 'blur', -1], ['smear', 'bloom', 1],
  ['quad-mosaic', 'pixelate', -3], ['quad-mosaic', 'triangulate', -2], ['beads', 'pixelate', -3], ['beads', 'halftone', -3],
  ['stipple', 'halftone', -3], ['stipple', 'dither', -2], ['engrave', 'halftone', -3], ['engrave', 'ascii', -2],
  ['beads', 'quad-mosaic', -2], ['stipple', 'engrave', -2], ['beads', 'stipple', -2],
];

export type MoodId = 'calm' | 'soft' | 'cinematic' | 'bold' | 'dense' | 'glitchy';

export interface Mood {
  id: MoodId;
  // Playback speeds this mood picks from (repeats make a speed likelier).
  speeds: readonly number[];
  // 0-1: how hard effects hit (chromatic offset, pixel size, grain), scaling their usual ranges.
  strength: number;
  // Range for a styled gradient's two shape sliders.
  shape: readonly [number, number];
  // Chance a styled gradient gets a twist.
  swirlChance: number;
  maxEffects: number;
  // Chance the stack includes one heavy shape-changing effect (kaleidoscope, pixelate, ...).
  shapeChangerChance: number;
  // Added to an effect's score (and weight) under this mood.
  effectBias: Partial<Record<EffectType, number>>;
}

export const MOODS: readonly Mood[] = [
  { id: 'calm', speeds: [1, 2, 2, 3], strength: 0.3, shape: [0.8, 1.2], swirlChance: 0.15, maxEffects: 3, shapeChangerChance: 0.2,
    effectBias: { bloom: 1, grain: 1, chromatic: -1, vhs: -1 } },
  { id: 'soft', speeds: [1, 2, 2, 3], strength: 0.25, shape: [0.8, 1.1], swirlChance: 0.2, maxEffects: 3, shapeChangerChance: 0.1,
    effectBias: { bloom: 1, 'aura-glow': 1, blur: 1, posterize: -1, dither: -1, pixelate: -1 } },
  { id: 'cinematic', speeds: [1, 2, 2, 3], strength: 0.5, shape: [0.8, 1.3], swirlChance: 0.2, maxEffects: 4, shapeChangerChance: 0.15,
    effectBias: { grain: 1, bloom: 1, chromatic: 1, crt: -1, smear: 1 } },
  { id: 'bold', speeds: [2, 3, 3, 4, 5], strength: 0.8, shape: [0.7, 1.6], swirlChance: 0.45, maxEffects: 5, shapeChangerChance: 0.5,
    effectBias: { kaleidoscope: 1, mirror: 1, chromatic: 1, shift: 1, liquid: 1, beads: 1 } },
  { id: 'dense', speeds: [2, 3, 3, 4], strength: 0.6, shape: [1.2, 1.9], swirlChance: 0.3, maxEffects: 4, shapeChangerChance: 0.45,
    effectBias: { grain: 1, halftone: 1, dither: 1, kaleidoscope: 1, mirror: 1, blur: -1, stipple: 1, engrave: 1 } },
  { id: 'glitchy', speeds: [3, 4, 4, 5, 6, 8], strength: 1, shape: [0.7, 1.7], swirlChance: 0.5, maxEffects: 5, shapeChangerChance: 0.7,
    effectBias: { chromatic: 1, crt: 1, shift: 1, pixelate: 1, 'slit-scan': 1, 'chromatic-trails': 1, bloom: -1, 'quad-mosaic': 1, stipple: 1, smear: 1 } },
];

// Where each mood sits between calm (0) and wild (1), so Shuffle can favour the moods near the Intensity setting.
export const MOOD_ENERGY: Record<MoodId, number> = { soft: 0.1, calm: 0.2, cinematic: 0.4, dense: 0.55, bold: 0.75, glitchy: 0.95 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// A mood stretched or relaxed by the Intensity setting (0 calm, 0.5 as the mood is written, 1 wild): the speeds it picks
// from, how hard effects hit, how many stack and how often a shape-changer or twist turns up. At 0.5 it returns the mood unchanged.
export function tuneMood(mood: Mood, intensity: number): Mood {
  const i = clamp(intensity, 0, 1);
  if (Math.abs(i - 0.5) < 1e-9) return mood;
  const speedScale = 0.5 + i;
  return {
    ...mood,
    speeds: mood.speeds.map(s => Math.max(1, Math.round(s * speedScale))),
    strength: clamp(mood.strength * (0.6 + 0.8 * i), 0.05, 1),
    maxEffects: clamp(Math.round(mood.maxEffects * (0.5 + i)), 1, 8),
    shapeChangerChance: clamp(mood.shapeChangerChance * (0.4 + 1.2 * i), 0, 1),
    swirlChance: clamp(mood.swirlChance * (0.4 + 1.2 * i), 0, 1),
  };
}

export const moodById = (id: MoodId): Mood => MOODS.find(m => m.id === id) ?? MOODS[0];
