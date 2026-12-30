import type { EffectType } from './effectRegistry';
import type { GradientType } from './gradientEffects';

/** Look's front door: every gradient under one of twelve forms. `front` is the one its picture stands for and turns on; the rest are a
 *  press away in the library. Every gradient is in exactly one form (see forms.test.ts), so nothing is only found by Shuffle. */
export const FORMS: { id: string; label: string; front: GradientType; items: GradientType[] }[] = [
  { id: 'blend', label: 'Blend', front: 'flow-mesh', items: ['mesh', 'flow-mesh', 'drape', 'radial', 'angle', 'washes', 'shearquad', 'spectral'] },
  { id: 'waves', label: 'Waves', front: 'waves', items: ['waves', 'ribbon', 'strata', 'prism', 'tullecurtain', 'specscope', 'contour', 'gradstripes', 'bands', 'blinds', 'terrace', 'skyline'] },
  { id: 'liquid', label: 'Liquid', front: 'metalblobs', items: ['lava-lamp', 'liquidlight', 'oilcells', 'mercury', 'metalblobs', 'metalsea', 'metasplit', 'iridescent', 'holographic', 'caustics', 'pearlblob', 'glassdrops'] },
  { id: 'cloud', label: 'Cloud', front: 'marble', items: ['noise', 'smoke', 'marble', 'cloudsunrise', 'smokecolumn', 'smokeburst', 'cloudstorm', 'flowlines', 'inkplume', 'inkblots'] },
  { id: 'light', label: 'Light', front: 'bokeh', items: ['curtains', 'edge-glow', 'rays', 'bokeh', 'beams', 'embers', 'fanfold', 'bokehhex', 'bokehring', 'bokehclear', 'urchin', 'paperwires', 'brushbloom', 'beadspokes', 'lightrails', 'prismspokes', 'curtainrain', 'specbars'] },
  { id: 'rings', label: 'Rings', front: 'vortex', items: ['eclipse', 'vortex', 'ripples', 'specring', 'gyro', 'radial-burst', 'squircles', 'shells', 'dotrings', 'orbits', 'splitrings', 'breathingorb', 'epicycle', 'rosecurves', 'particlering', 'overlaprosette', 'dotmandala', 'slice'] },
  { id: 'sphere', label: 'Sphere', front: 'globe', items: ['globe', 'globemirror', 'globecraters', 'globecontour', 'ptsphere', 'planet', 'orb', 'globedots', 'globewire', 'globecheck', 'pttorus', 'fibsphere', 'armillary', 'fractalbulb'] },
  { id: 'tunnel', label: 'Tunnel', front: 'tunnel', items: ['tunnel', 'corridor', 'wormhole', 'horizon', 'beadcorridor', 'fractalhalls', 'sawswirl', 'linefield', 'wires', 'hextunnel', 'contentcorridor', 'contentdrum'] },
  { id: 'glass', label: 'Glass', front: 'glassblob', items: ['glassblob', 'glass', 'glassbricks', 'satin', 'crystalcluster', 'crystalcave', 'cloth', 'shards', 'crumple', 'discs', 'lenses', 'bubblering', 'frost', 'scales'] },
  { id: 'pattern', label: 'Pattern', front: 'warpgrid', items: ['grid', 'truchet', 'warpgrid', 'voronoi', 'shapes', 'meshweave', 'softcells', 'topographic', 'pastelmaze', 'chains', 'discoballs', 'orbitgrid', 'arccells', 'halfmoons', 'orbfield', 'glyphfield', 'glyphtiles', 'lozenges', 'tiling', 'windmill', 'petaltiles', 'echostack', 'linemaze', 'isogrid', 'capsulestack', 'litcaps', 'colorblocks', 'softbarrel', 'wirereveal', 'facetdrift', 'sprouts', 'crossstitch', 'isoblocks', 'prismfold'] },
  { id: 'growth', label: 'Growth', front: 'dandelion', items: ['reaction-diffusion', 'julia', 'growth', 'phyllo', 'anemone', 'dandelion', 'colony', 'automata', 'wake', 'parasite', 'growthink', 'gzhelbrush'] },
  { id: 'points', label: 'Points', front: 'constellation', items: ['particles', 'attractor', 'starfield', 'constellation', 'pointcloud', 'model3d', 'bubbles', 'ptvase', 'dotdissolve', 'overlapdots'] },
];

/** The same for effects. Color and Layers have no picture on the front: their effects are also in the Color and Layers pages. */
export const FINISHES: { id: string; label: string; front?: EffectType; items: EffectType[] }[] = [
  { id: 'glow', label: 'Glow', front: 'bloom', items: ['aura-glow', 'bloom', 'heat-halo', 'neon-edges', 'point-bloom', 'vignette'] },
  { id: 'glass', label: 'Glass', front: 'frostglass', items: ['blur', 'focushunt', 'frostglass', 'smear', 'glass-lens', 'thin-film'] },
  { id: 'film', label: 'Film', front: 'film', items: ['film', 'grain', 'chromatic', 'chromatic-trails'] },
  { id: 'tape', label: 'Tape', front: 'vhs', items: ['crt', 'vhs', 'signalloss', 'screenshot'] },
  { id: 'glitch', label: 'Glitch', front: 'glitch', items: ['glitch', 'datamosh', 'pixelsort', 'pedal'] },
  { id: 'dots', label: 'Dots', front: 'beads', items: ['halftone', 'beads', 'stipple', 'dither', 'engrave', 'grid-effect'] },
  { id: 'blocks', label: 'Blocks', front: 'pixelate', items: ['pixelate', 'quad-mosaic', 'triangulate', 'ascii', 'emoji', 'row-slide'] },
  { id: 'paint', label: 'Paint', front: 'oil-paint', items: ['oil-paint', 'impasto', 'gesso'] },
  { id: 'mirror', label: 'Mirror', front: 'kaleidoscope', items: ['kaleidoscope', 'mirror', 'polar-warp', 'tile-wall', 'slit-scan', 'slats'] },
  { id: 'echo', label: 'Echo', front: 'droste', items: ['droste', 'nested-frames', 'feedback', 'vanish'] },
  { id: 'bend', label: 'Bend', front: 'liquid', items: ['liquid', 'wave', 'checker-warp', 'floor'] },
  { id: 'cut', label: 'Cut', front: 'shatter', items: ['dada', 'shatter', 'tile-puzzle', 'layersplit'] },
  { id: 'color', label: 'Color', items: ['duotone', 'invert', 'posterize', 'shift'] },
  { id: 'layers', label: 'Layers', items: ['backdrop', 'photo'] },
];

export const formOf = (gradient: string) => FORMS.find(f => (f.items as string[]).includes(gradient));
export const finishOf = (effect: string) => FINISHES.find(f => (f.items as string[]).includes(effect));
