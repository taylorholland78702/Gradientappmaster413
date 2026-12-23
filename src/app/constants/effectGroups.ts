import type { EffectType } from './effectRegistry';

/** The phone Effects panel sorts the effects into these groups. Every effect is in exactly one (see effectGroups.test.ts). */
export const EFFECT_GROUPS: { id: string; label: string; effects: EffectType[] }[] = [
  { id: 'light', label: 'Light', effects: [
    'aura-glow', 'bloom', 'chromatic', 'duotone', 'focushunt', 'heat-halo', 'invert', 'neon-edges',
    'point-bloom', 'posterize', 'thin-film', 'vignette',
  ] },
  { id: 'screen', label: 'Screen', effects: [
    'crt', 'chromatic-trails', 'datamosh', 'film', 'screenshot', 'glitch', 'grain', 'pedal',
    'row-slide', 'shift', 'signalloss', 'vhs',
  ] },
  { id: 'print', label: 'Print', effects: [
    'ascii', 'beads', 'dither', 'emoji', 'engrave', 'grid-effect', 'halftone', 'pixelate',
    'quad-mosaic', 'stipple', 'tile-wall', 'triangulate',
  ] },
  { id: 'texture', label: 'Texture', effects: [
    'blur', 'frostglass', 'gesso', 'glass-lens', 'impasto', 'oil-paint', 'slats', 'smear',
  ] },
  { id: 'warp', label: 'Warp', effects: [
    'checker-warp', 'droste', 'feedback', 'floor', 'kaleidoscope', 'liquid', 'mirror', 'nested-frames',
    'polar-warp', 'slit-scan', 'vanish', 'wave',
  ] },
  { id: 'collage', label: 'Collage', effects: [
    'annotate', 'backdrop', 'caption', 'dada', 'layer', 'layersplit', 'photo', 'shatter',
    'tile-puzzle', 'track',
  ] },
];

export const groupOfEffect = (id: string) => EFFECT_GROUPS.find(g => (g.effects as string[]).includes(id))?.id;

/** Where each effect's picture is in src/assets/effect-pictures.webp: cells of 240 x 150, left to right, top to bottom. The
 *  pictures were taken in the app on the striped Globe, some with stronger settings than an effect starts with so that it
 *  shows at this size. Caption and Photo have none: they need the person's own words or image. A new picture goes at the end. */
export const PICTURE_COLUMNS = 8;
export const PICTURE_ORDER: EffectType[] = [
  'annotate', 'ascii', 'aura-glow', 'backdrop', 'beads', 'bloom', 'blur', 'checker-warp',
  'chromatic', 'chromatic-trails', 'crt', 'dada', 'datamosh', 'dither', 'droste', 'duotone',
  'emoji', 'engrave', 'feedback', 'film', 'floor', 'focushunt', 'frostglass', 'gesso',
  'glass-lens', 'glitch', 'grain', 'grid-effect', 'halftone', 'heat-halo', 'impasto', 'invert',
  'kaleidoscope', 'layer', 'layersplit', 'liquid', 'mirror', 'neon-edges', 'nested-frames', 'oil-paint',
  'pedal', 'pixelate', 'point-bloom', 'polar-warp', 'posterize', 'quad-mosaic', 'row-slide', 'screenshot',
  'shatter', 'shift', 'signalloss', 'slats', 'slit-scan', 'smear', 'stipple', 'thin-film',
  'tile-puzzle', 'tile-wall', 'track', 'triangulate', 'vanish', 'vhs', 'vignette', 'wave',
];
