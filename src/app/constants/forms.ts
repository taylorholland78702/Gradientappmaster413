import type { EffectType } from './effectRegistry';
import type { GradientType } from './gradientEffects';

/** Look's front door: every gradient under one of twelve forms, sorted by what is seen at a glance (not by how it is made). `front` is the one its picture stands for and turns on; the rest are a
 *  press away in the library. Every gradient is in exactly one form (see forms.test.ts), so nothing is only found by Shuffle. */
export const FORMS: { id: string; label: string; front: GradientType; items: GradientType[] }[] = [
  { id: 'blend', label: 'Blend', front: 'flow-mesh', items: ['mesh', 'flow-mesh', 'drape', 'radial', 'angle', 'spectral', 'noise', 'breathingorb', 'radial-burst', 'orb', 'edge-glow', 'curtains'] },
  { id: 'waves', label: 'Waves', front: 'waves', items: ['waves', 'ribbon', 'strata', 'prism', 'tullecurtain', 'washes', 'bands', 'terrace', 'gradstripes', 'blinds', 'contour', 'topographic', 'flowlines', 'specscope', 'specbars', 'skyline'] },
  { id: 'liquid', label: 'Liquid', front: 'metalblobs', items: ['lava-lamp', 'liquidlight', 'oilcells', 'mercury', 'metalblobs', 'metalsea', 'metasplit', 'iridescent', 'holographic', 'caustics', 'pearlblob', 'glassdrops'] },
  { id: 'cloud', label: 'Cloud', front: 'smoke', items: ['smoke', 'marble', 'cloudsunrise', 'cloudstorm', 'smokecolumn', 'smokeburst', 'inkplume', 'inkblots'] },
  { id: 'burst', label: 'Burst', front: 'rays', items: ['rays', 'beams', 'fanfold', 'prismspokes', 'lightrails', 'beadspokes', 'urchin', 'brushbloom', 'paperwires', 'windmill', 'rosecurves', 'overlaprosette', 'gzhelbrush', 'anemone', 'dandelion'] },
  { id: 'rings', label: 'Rings', front: 'vortex', items: ['eclipse', 'vortex', 'ripples', 'specring', 'gyro', 'squircles', 'shells', 'dotrings', 'orbits', 'splitrings', 'shapes', 'epicycle', 'particlering', 'wake', 'echostack', 'dotmandala', 'slice', 'bubblering'] },
  { id: 'objects', label: 'Objects', front: 'globe', items: ['globe', 'globemirror', 'globecraters', 'globecontour', 'globedots', 'globewire', 'globecheck', 'planet', 'ptsphere', 'fibsphere', 'armillary', 'pttorus', 'ptvase', 'pointcloud', 'model3d', 'fractalbulb'] },
  { id: 'tunnel', label: 'Tunnel', front: 'tunnel', items: ['tunnel', 'corridor', 'wormhole', 'horizon', 'beadcorridor', 'fractalhalls', 'sawswirl', 'linefield', 'wires', 'hextunnel', 'contentcorridor', 'contentdrum'] },
  { id: 'glass', label: 'Glass', front: 'glassblob', items: ['glassblob', 'glass', 'glassbricks', 'satin', 'cloth', 'crystalcluster', 'crystalcave', 'shards', 'crumple', 'discs', 'lenses', 'frost'] },
  { id: 'pattern', label: 'Pattern', front: 'warpgrid', items: ['grid', 'truchet', 'warpgrid', 'voronoi', 'shearquad', 'colorblocks', 'meshweave', 'softcells', 'pastelmaze', 'scales', 'chains', 'glyphtiles', 'tiling', 'petaltiles', 'linemaze', 'isogrid', 'isoblocks', 'prismfold', 'facetdrift', 'wirereveal', 'capsulestack', 'crossstitch'] },
  { id: 'points', label: 'Points', front: 'bokeh', items: ['bokeh', 'bokehhex', 'bokehring', 'bokehclear', 'embers', 'curtainrain', 'starfield', 'constellation', 'particles', 'attractor', 'bubbles', 'dotdissolve', 'overlapdots', 'discoballs', 'orbitgrid', 'arccells', 'halfmoons', 'orbfield', 'glyphfield', 'lozenges', 'litcaps', 'softbarrel'] },
  { id: 'growth', label: 'Growth', front: 'growth', items: ['growth', 'growthink', 'reaction-diffusion', 'julia', 'colony', 'automata', 'parasite', 'phyllo', 'sprouts'] },
];

/** The same for effects. Color and Layers have no picture on the front: their effects are also in the Color and Layers pages. */
export const FINISHES: { id: string; label: string; front?: EffectType; items: EffectType[] }[] = [
  { id: 'glow', label: 'Glow', front: 'bloom', items: ['bloom', 'aura-glow', 'heat-halo', 'neon-edges', 'thin-film', 'pedal'] },
  { id: 'blur', label: 'Blur', front: 'frostglass', items: ['blur', 'frostglass', 'focushunt', 'smear'] },
  { id: 'film', label: 'Film', front: 'film', items: ['film', 'grain', 'vignette'] },
  { id: 'screen', label: 'Screen', front: 'vhs', items: ['vhs', 'crt', 'screenshot'] },
  { id: 'glitch', label: 'Glitch', front: 'glitch', items: ['glitch', 'datamosh', 'pixelsort', 'signalloss', 'chromatic', 'chromatic-trails'] },
  { id: 'dots', label: 'Dots', front: 'beads', items: ['halftone', 'beads', 'point-bloom', 'stipple', 'dither', 'engrave'] },
  { id: 'blocks', label: 'Blocks', front: 'pixelate', items: ['pixelate', 'quad-mosaic', 'triangulate', 'grid-effect', 'ascii', 'emoji'] },
  { id: 'paint', label: 'Paint', front: 'oil-paint', items: ['oil-paint', 'impasto', 'gesso'] },
  { id: 'mirror', label: 'Mirror', front: 'kaleidoscope', items: ['kaleidoscope', 'mirror', 'polar-warp', 'tile-wall'] },
  { id: 'echo', label: 'Echo', front: 'droste', items: ['droste', 'nested-frames', 'feedback', 'vanish'] },
  { id: 'bend', label: 'Bend', front: 'liquid', items: ['liquid', 'wave', 'glass-lens', 'slit-scan', 'checker-warp', 'floor'] },
  { id: 'cut', label: 'Cut', front: 'shatter', items: ['shatter', 'dada', 'tile-puzzle', 'layersplit', 'slats', 'row-slide'] },
  { id: 'color', label: 'Color', items: ['duotone', 'invert', 'posterize', 'shift'] },
  { id: 'layers', label: 'Layers', items: ['backdrop', 'photo'] },
];

export const formOf = (gradient: string) => FORMS.find(f => (f.items as string[]).includes(gradient));
export const finishOf = (effect: string) => FINISHES.find(f => (f.items as string[]).includes(effect));
