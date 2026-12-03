import type { EffectType } from './gradientEffects';

// The Effects list is grouped into families: one button per family, and a Mode grid under it for the effects inside. Each
// member is still its own effect underneath, with its own settings, Looks and saved presets, so nothing saved changes.
// Families are alphabetical by label, and so are the modes inside each one.
export interface EffectFamily {
  id: string;
  label: string;
  members: { type: EffectType; label: string }[];
}

const m = (type: string, label: string) => ({ type: type as EffectType, label });

export const EFFECT_FAMILIES: EffectFamily[] = [
  { id: 'analog', label: 'Analog', members: [m('crt', 'Cathode'), m('datamosh', 'Datamosh'), m('film', 'Film'), m('glitch', 'Glitch'), m('grain', 'Grain'), m('vhs', 'VHS')] },
  { id: 'colour', label: 'Colour', members: [m('chromatic', 'Chromatic'), m('duotone', 'Duotone'), m('invert', 'Invert'), m('photo', 'Photo'), m('posterize', 'Posterize'), m('thin-film', 'Thin Film')] },
  { id: 'dots', label: 'Dots & Points', members: [m('beads', 'Beads'), m('dither', 'Dither'), m('grid-effect', 'Grid'), m('halftone', 'Halftone'), m('point-bloom', 'Point Bloom'), m('stipple', 'Stipple')] },
  { id: 'glow', label: 'Glow & Soften', members: [m('aura-glow', 'Aura Glow'), m('bloom', 'Bloom'), m('blur', 'Blur'), m('heat-halo', 'Heat Halo'), m('neon-edges', 'Neon Edges'), m('vignette', 'Vignette')] },
  { id: 'mosaic', label: 'Mosaic', members: [m('dada', 'Dada'), m('pixelate', 'Pixelate'), m('quad-mosaic', 'Quad Mosaic'), m('slats', 'Slats'), m('tile-puzzle', 'Tile Puzzle'), m('triangulate', 'Triangulate')] },
  { id: 'paint', label: 'Paint & Print', members: [m('engrave', 'Engrave'), m('gesso', 'Gesso'), m('impasto', 'Impasto'), m('oil-paint', 'Oil Paint')] },
  { id: 'perspective', label: 'Perspective', members: [m('checker-warp', 'Checker Warp'), m('floor', 'Floor'), m('nested-frames', 'Nested Frames'), m('vanish', 'Vanish')] },
  { id: 'trails', label: 'Trails', members: [m('chromatic-trails', 'Chroma Trails'), m('feedback', 'Feedback'), m('slit-scan', 'Slit-Scan'), m('smear', 'Smear')] },
  { id: 'type', label: 'Type', members: [m('annotate', 'Annotate'), m('ascii', 'ASCII'), m('caption', 'Caption'), m('emoji', 'Emoji')] },
  { id: 'warp', label: 'Warp', members: [m('kaleidoscope', 'Kaleido'), m('liquid', 'Liquid'), m('mirror', 'Mirror'), m('polar-warp', 'Polar Warp'), m('shift', 'Shift'), m('wave', 'Wave')] },
];

export const effectFamilyOf = (type: string): EffectFamily | undefined =>
  EFFECT_FAMILIES.find(f => f.members.some(x => x.type === type));
