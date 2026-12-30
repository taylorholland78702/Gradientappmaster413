// Static data tables for gradient types and effects: what exists, what it's
// called, and which lists group them for randomization/audio-reactivity.
// Pulled out of InteractiveGradient.tsx so "what effects/gradients exist and
// what's their display name" can be found and edited in one place instead of
// scattered across a single 8000+ line component.

export interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

export type GradientType = 'model3d' | 'pointcloud' | 'angle' | 'attractor' | 'bands' | 'bokeh' | 'caustics' | 'contour' | 'corridor' | 'crystalcave' | 'crystalcluster' | 'smokeburst' | 'smokecolumn' | 'fractalbulb' | 'fractalhalls' | 'metalblobs' | 'metalsea' | 'cloudstorm' | 'cloudsunrise' | 'anemone' | 'parasite' | 'dandelion' | 'wake' | 'liquidlight' | 'oilcells' | 'contentdrum' | 'contentcorridor' | 'prismspokes' | 'lightrails' | 'facetdrift' | 'wirereveal' | 'phyllo' | 'epicycle' | 'litcaps' | 'capsulestack' | 'gzhelbrush' | 'softbarrel' | 'isogrid' | 'linemaze' | 'beadspokes' | 'brushbloom' | 'fanfold' | 'shearquad' | 'overlapdots' | 'echostack' | 'orbfield' | 'breathingorb' | 'sawswirl' | 'overlaprosette' | 'halfmoons' | 'splitrings' | 'crossstitch' | 'tullecurtain' | 'petaltiles' | 'warpgrid' | 'constellation' | 'starfield' | 'colorblocks' | 'washes' | 'armillary' | 'fibsphere' | 'dotdissolve' | 'ptvase' | 'glyphtiles' | 'glyphfield' | 'arccells' | 'orbitgrid' | 'pttorus' | 'ptsphere' | 'bokehclear' | 'bokehring' | 'bokehhex' | 'hextunnel' | 'gyro' | 'glassbricks' | 'frost' | 'terrace' | 'blinds' | 'skyline' | 'beadcorridor' | 'crumple' | 'bubblering' | 'glassblob' | 'cloth' | 'satin' | 'inkblots' | 'inkplume' | 'particlering' | 'beams' | 'slice' | 'dotmandala' | 'rosecurves' | 'specring' | 'specscope' | 'specbars' | 'gradstripes' | 'chains' | 'discoballs' | 'bubbles' | 'lenses' | 'shards' | 'ripples' | 'strata' | 'metasplit' | 'pastelmaze' | 'paperwires' | 'scales' | 'lozenges' | 'softcells' | 'squircles' | 'pearlblob' | 'globecontour' | 'globecraters' | 'flowlines' | 'urchin' | 'orbits' | 'dotrings' | 'curtainrain' | 'prismfold' | 'glassdrops' | 'meshweave' | 'globemirror' | 'sprouts' | 'colony' | 'isoblocks' | 'wires' | 'planet' | 'discs' | 'growthink' | 'growth' | 'automata' | 'orb' | 'globecheck' | 'globewire' | 'globedots' | 'linefield' | 'shells' | 'horizon' | 'wormhole' | 'globe' | 'curtains' | 'drape' | 'eclipse' | 'edge-glow' | 'embers' | 'fireworks' | 'flow-mesh' | 'glass' | 'grid' | 'holographic' | 'iridescent' | 'julia' | 'lava-lamp' | 'lightning' | 'marble' | 'mercury' | 'mesh' | 'metaballs' | 'noise' | 'particles' | 'prism' | 'radial' | 'radial-burst' | 'rays' | 'reaction-diffusion' | 'ribbon' | 'shapes' | 'smoke' | 'spectral' | 'tiling' | 'topographic' | 'truchet' | 'tunnel' | 'voronoi' | 'vortex' | 'waves' | 'windmill';

// 'grid-effect' (not 'grid') deliberately — GradientType already uses 'grid'
// for an unrelated gradient pattern, and sharing the same id string between
// the two was a real footgun for any `=== 'grid'` check plus ambiguous in
// preset/export data. See EFFECT_ONLY_MIGRATIONS below for old presets.
//
// EffectType, ALL_EFFECTS, and AUDIO_EFFECTS now live in effectRegistry.ts,
// derived from the single per-effect registry object there instead of being
// hand-authored here — re-exported below so existing imports of this module
// keep working.
export type { EffectType } from './effectRegistry';
export { ALL_EFFECTS, AUDIO_EFFECTS } from './effectRegistry';
import type { EffectType } from './effectRegistry';

export const DEFAULT_COLORS: ColorRGB[] = [
  { r: 255, g: 100, b: 200 }, // Pink
  { r: 180, g: 100, b: 255 }, // Purple
  { r: 100, g: 150, b: 255 }, // Blue
  { r: 100, g: 255, b: 200 }, // Cyan
  { r: 150, g: 255, b: 150 }, // Green
  { r: 255, g: 200, b: 100 }, // Orange
];

// Math constants - pre-calculated for performance
export const DEG_TO_RAD = Math.PI / 180;
export const TWO_PI = Math.PI * 2;

// Effect/gradient internal ids were renamed to match their UI labels
// (film-grain -> grain, color-shift -> shift, vhs-glitch -> vhs,
// wave-distortion -> wave, conical-spiral -> helix, polygon-solid ->
// polar-grid, spiral -> windmill). Presets saved before this rename — in
// Firestore or the local rated-results cache — still contain the old ids,
// so any external data must be run through this map before use.
export const ID_MIGRATIONS: Record<string, string> = {
  // Lasers was removed; saved looks and share links open as beams.
  'laserfans': 'beams', 'lasersheets': 'beams',
  // Pearl Rows was removed; saved looks and share links open as beadcorridor.
  'pearlrows': 'beadcorridor',
  // Wire Sheets was removed; saved looks and share links open as shards.
  'wiresheets': 'shards',
  // Tube Fan was removed; saved looks and share links open as beams.
  'tubefan': 'beams',
  // Orbs Ring was removed; saved looks and share links open as dotrings.
  'orbsring': 'dotrings',
  // Stars Bokeh was removed; saved looks and share links open as bokeh.
  'bokehstar': 'bokeh',
  // Wide Bokeh was removed; saved looks and share links open as bokeh.
  'bokehwide': 'bokeh',
  // Hearts Bokeh was removed; saved looks and share links open as bokeh.
  'bokehheart': 'bokeh',
  // Drift (the original Metaballs gradient) was removed from the picker; saved looks and share links open as Rise.
  'metaballs': 'lava-lamp',
  // Capsules was removed; saved looks and share links open as bubbles.
  'capsules': 'bubbles',
  // Bead Maze was removed; saved looks and share links open as beadcorridor.
  'beadmaze': 'beadcorridor',
  // Ring Cage was removed; saved looks and share links open as globewire.
  'ringcage': 'globewire',
  // Radar was a gradient of its own, then a 'sweep' mode of Radial Burst, and the sweep has since been removed:
  // old presets that reference it still open on Radial Burst (as the plain burst) instead of falling back to a default.
  'radar': 'radial-burst',
  // Helix was folded into Windmill as a 'helix' mode (windmillMode) rather
  // than staying a separate gradient type — same reasoning as Radar above.
  'helix': 'windmill',
  // Polar Grid was folded into Shapes as a 'polar-grid' mode (shapesMode) —
  // same reasoning as Radar/Helix above.
  'polar-grid': 'shapes',
  // Flow Field was folded into Particles as a 'flow-field' mode
  // (particlesMode) — same reasoning as Radar/Helix above.
  'flow-field': 'particles',
  // Turrell was folded into Fade as a 'light' mode (fadeMode) — same
  // reasoning as Radar/Helix above.
  'turrell': 'mesh',
  'fade': 'mesh',
  // Aurora and Mesh Wireframe were removed; old presets land on the closest remaining look.
  'plasma': 'noise',
  'wave-interference': 'caustics',
  'halftone-screen': 'smoke',
  'soft': 'smoke',
  'aurora': 'curtains',
  // Stack was removed; saved looks open as Angle, its closest remaining gradient.
  'stack': 'angle',
  // Flower and Raindrops were removed; saved looks open as the closest remaining gradient.
  'flower': 'shapes',
  'raindrops': 'caustics',
  // Hatch and Light Beam were removed; old presets land on the closest remaining look.
  'hatch': 'angle',
  'light-beam': 'rays',
  // Nebula, Strands and Sheen were removed; old presets land on the closest remaining look.
  'nebula': 'smoke',
  'strands': 'ribbon',
  'sheen': 'drape',
  'mesh-wireframe': 'voronoi',
  'film-grain': 'grain',
  'color-shift': 'shift',
  'vhs-glitch': 'vhs',
  'wave-distortion': 'wave',
  'conical-spiral': 'windmill',
  // Direct to 'shapes' (not 'polar-grid') — migrateId is a single lookup,
  // not chained, and 'polar-grid' is itself now migrated away above.
  'polygon-solid': 'shapes',
  'spiral': 'windmill',
};
export const migrateId = (id: string): string => ID_MIGRATIONS[id] || id;

// Effect-only renames — kept separate from ID_MIGRATIONS because that map
// is also applied to gradientType via migrateId, and 'grid' is a
// legitimate, unrelated GradientType id that must NOT be rewritten. This
// only ever runs on activeEffects arrays (via migrateIds below).
const EFFECT_ONLY_MIGRATIONS: Record<string, string> = {
  // Poster Frame and Gloss were removed; saved looks and share links open as the nearest effect left.
  'poster-frame': 'vignette',
  'gloss': 'bloom',
  'grid': 'grid-effect',
  'hard-bands': 'posterize',
  'film-stock': 'film',
  'film-burn': 'film',
  'glitch-blocks': 'glitch',
  'row-smear': 'glitch',
  'scan-tear': 'glitch',
  'streak': 'bloom',
  // Zoom Blur was folded into Blur as a 4th mode (blurType: 'zoom') rather
  // than staying a separate effect — old presets/snapshots that reference
  // it by its old id still activate the (now-merged) Blur effect instead of
  // silently dropping it. blurType itself isn't migrated here (this only
  // touches activeEffects id strings), so an old zoom-blur preset loads as
  // Blur in whatever mode was last selected rather than specifically Zoom.
  'zoom-blur': 'blur',
};
// Effects that were deleted outright; presets that still list them just lose them.
const REMOVED_EFFECTS = new Set(['fisheye', 'brush-strokes', 'watercolor', 'lens', 'annotate', 'track', 'rainwindow']);
// Old effects that became a mode of another one. The id itself is renamed by EFFECT_ONLY_MIGRATIONS; this says which
// mode setting keeps the look the same, for a saved look that does not carry the setting yet.
export const EFFECT_MODE_MIGRATIONS: Record<string, Record<string, string>> = {
  'hard-bands': { posterizeMode: 'palette' },
  'film-burn': { filmMode: 'burn' },
  'row-smear': { glitchMode: 'rows' },
  'scan-tear': { glitchMode: 'tear' },
  'streak': { bloomMode: 'streak' },
};
export const effectModeFields = (ids: string[] | undefined | null): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const id of ids || []) Object.assign(out, EFFECT_MODE_MIGRATIONS[id]);
  return out;
};
export const migrateIds = (ids: string[] | undefined | null): string[] =>
  (ids || []).filter(id => !REMOVED_EFFECTS.has(id)).map(id => EFFECT_ONLY_MIGRATIONS[id] || migrateId(id));

// speed/sensitivity added for Mood Presets (Presets tab "Moods" strip) —
// vcrPlaybackSpeed and masterSensitivity multipliers tuned to each mood's
// character. 'concentric' was never a valid GradientType (esbuild doesn't
// type-check so this went unnoticed) and has been swapped for 'mesh'.
export const WAV_MOODS = [
  { name: 'dark',       hues: [260, 280, 220],  sat: [40, 65]  as [number,number],  lit: [20, 38]  as [number,number],  effects: ['vignette', 'grain'] as EffectType[],  gradients: ['radial', 'noise', 'eclipse', 'vortex'] as GradientType[], speed: 0.6, sensitivity: 1.2 },
  { name: 'pastel',     hues: [300, 180, 60],   sat: [35, 60]  as [number,number],  lit: [72, 88]  as [number,number],  effects: ['blur', 'chromatic'] as EffectType[],       gradients: ['radial', 'shapes', 'smoke', 'drape', 'flow-mesh'] as GradientType[], speed: 0.8, sensitivity: 0.8 },
  { name: 'neon',       hues: [300, 180, 60],   sat: [90, 100] as [number,number],  lit: [45, 58]  as [number,number],  effects: ['chromatic', 'bloom'] as EffectType[],      gradients: ['radial', 'grid', 'radial-burst', 'spectral', 'edge-glow', 'prism'] as GradientType[], speed: 2.0, sensitivity: 1.8 },
  { name: 'warm',       hues: [10, 30, 50],     sat: [70, 95]  as [number,number],  lit: [45, 65]  as [number,number],  effects: ['vignette', 'grain'] as EffectType[],  gradients: ['radial', 'windmill', 'bokeh', 'curtains'] as GradientType[], speed: 1.0, sensitivity: 1.0 },
  { name: 'cool',       hues: [200, 220, 240],  sat: [55, 85]  as [number,number],  lit: [40, 62]  as [number,number],  effects: ['blur'] as EffectType[],                     gradients: ['radial', 'noise', 'grid', 'voronoi', 'glass', 'mercury', 'tunnel'] as GradientType[], speed: 0.7, sensitivity: 0.9 },
  { name: 'monochrome', hues: [220, 220, 220],  sat: [5,  20]  as [number,number],  lit: [20, 80]  as [number,number],  effects: ['grain', 'vignette'] as EffectType[],  gradients: ['radial', 'noise', 'shapes', 'contour', 'mercury'] as GradientType[], speed: 0.5, sensitivity: 1.0 },
  { name: 'sunset',     hues: [0,   20,  40],   sat: [80, 100] as [number,number],  lit: [50, 68]  as [number,number],  effects: ['chromatic', 'vignette'] as EffectType[],   gradients: ['radial', 'angle', 'rays', 'drape'] as GradientType[], speed: 0.8, sensitivity: 1.1 },
  { name: 'forest',     hues: [100, 140, 160],  sat: [45, 75]  as [number,number],  lit: [30, 52]  as [number,number],  effects: ['grain', 'blur'] as EffectType[],       gradients: ['radial', 'noise', 'voronoi', 'caustics', 'curtains'] as GradientType[], speed: 0.6, sensitivity: 0.9 },
];

// Display name shown in the Gradient tab for each internal GradientType id.
// Alphabetical by display name — keep new entries sorted in.
export const GRADIENT_DISPLAY_NAMES: Record<string, string> = {
  angle: 'Angle',
  attractor: 'Attractor',
  bands: 'Bands',
  bokeh: 'Bokeh',
  caustics: 'Caustics',
  contour: 'Contour',
  corridor: 'Corridor',
  anemone: 'Anemone',
  parasite: 'Parasite',
  model3d: '3D Model',
  pointcloud: 'Point Cloud',
  metalblobs: 'Metal Blobs',
  metalsea: 'Metal Sea',
  fractalbulb: 'Fractal Bulb',
  fractalhalls: 'Fractal Halls',
  smokecolumn: 'Smoke Column',
  smokeburst: 'Smoke Burst',
  crystalcluster: 'Crystal Cluster',
  crystalcave: 'Crystal Cave',
  cloudsunrise: 'Cloud Sunrise',
  cloudstorm: 'Cloud Storm',
  dandelion: 'Dandelion',
  wake: 'Wake',
  liquidlight: 'Liquid Light',
  oilcells: 'Oil Slide',
  contentdrum: 'Content Drum',
  contentcorridor: 'Content Corridor',
  prismspokes: 'Prism Spokes',
  lightrails: 'Light Rails',
  facetdrift: 'Facet Drift',
  wirereveal: 'Wire Reveal',
  phyllo: 'Phyllotaxis Flower',
  epicycle: 'Epicycle Orbit',
  litcaps: 'Lit Caps',
  capsulestack: 'Capsule Stack',
  gzhelbrush: 'Gzhel Brush',
  softbarrel: 'Soft Barrel',
  isogrid: 'Isometric Grid',
  linemaze: 'Line Maze',
  beadspokes: 'Bead Spokes',
  brushbloom: 'Brush Bloom',
  fanfold: 'Fan Fold',
  shearquad: 'Shear Quad',
  overlapdots: 'Overlap Dots',
  echostack: 'Echo Stack',
  orbfield: 'Orb Field',
  breathingorb: 'Breathing Orb',
  sawswirl: 'Sawtooth Swirl',
  overlaprosette: 'Overlap Rosette',
  halfmoons: 'Half Moons',
  splitrings: 'Split Rings',
  crossstitch: 'Cross Stitch',
  tullecurtain: 'Tulle Curtain',
  petaltiles: 'Petal Tiles',
  warpgrid: 'Warp Grid',
  constellation: 'Constellations',
  starfield: 'Starfield',
  colorblocks: 'Color Blocks',
  washes: 'Washes',
  armillary: 'Armillary',
  fibsphere: 'Spiral Sphere',
  dotdissolve: 'Dot Dissolve',
  ptvase: 'Point Vase',
  glyphtiles: 'Glyph Tiles',
  glyphfield: 'Glyph Field',
  arccells: 'Arc Cells',
  orbitgrid: 'Orbit Grid',
  pttorus: 'Point Torus',
  ptsphere: 'Point Sphere',
  bokehclear: 'Clear Bokeh',
  bokehring: 'Bubble Bokeh',
  bokehhex: 'Hex Bokeh',
  hextunnel: 'Hex Tunnel',
  gyro: 'Gyro',
  glassbricks: 'Glass Bricks',
  frost: 'Frost',
  terrace: 'Terrace',
  blinds: 'Blinds',
  skyline: 'Skyline',
  beadcorridor: 'Bead Corridor',
  crumple: 'Crumple',
  bubblering: 'Bubble Ring',
  glassblob: 'Glass Blob',
  cloth: 'Cloth',
  satin: 'Satin',
  inkblots: 'Ink Blots',
  inkplume: 'Ink Plume',
  particlering: 'Particle Ring',
  beams: 'Beams',
  slice: 'Slice',
  dotmandala: 'Dot Mandala',
  rosecurves: 'Rose Curves',
  specring: 'Spectrum Ring',
  specscope: 'Scope',
  specbars: 'Spectrum Bars',
  gradstripes: 'Gradient Stripes',
  chains: 'Chains',
  discoballs: 'Disco Balls',
  bubbles: 'Bubbles',
  lenses: 'Lenses',
  shards: 'Shards',
  ripples: 'Ripples',
  strata: 'Strata',
  metasplit: 'Metaballs Split',
  pastelmaze: 'Pastel Pebbles',
  paperwires: 'Paper Wires',
  scales: 'Scales',
  lozenges: 'Lozenges',
  softcells: 'Soft Cells',
  squircles: 'Squircles',
  pearlblob: 'Pearl Blob',
  globecontour: 'Globe Contour',
  globecraters: 'Globe Craters',
  flowlines: 'Flow Lines',
  urchin: 'Urchin',
  orbits: 'Orbits',
  dotrings: 'Dot Rings',
  curtainrain: 'Rain',
  prismfold: 'Fold',
  glassdrops: 'Glass Drops',
  meshweave: 'Weave',
  globemirror: 'Globe Mirror',
  sprouts: 'Sprouts',
  colony: 'Colony',
  isoblocks: 'Isometric Blocks',
  wires: 'Wires',
  planet: 'Planet',
  discs: 'Overlap Discs',
  growthink: 'Growth Ink',
  growth: 'Growth',
  automata: 'Pixel Automata',
  orb: 'Orb',
  globecheck: 'Globe Check',
  globewire: 'Globe Wire',
  globedots: 'Globe Dots',
  linefield: 'Line Moire',
  shells: 'Shell Stack',
  horizon: 'Horizon',
  wormhole: 'Wormhole',
  globe: 'Globe',
  curtains: 'Curtains',
  drape: 'Drape',
  eclipse: 'Eclipse',
  'edge-glow': 'Edge Glow',
  embers: 'Embers',
  fireworks: 'Fireworks',
  'flow-mesh': 'Flow Mesh',
  glass: 'Glass',
  grid: 'Grid',
  holographic: 'Holographic',
  iridescent: 'Iridescent',
  julia: 'Julia Set',
  'lava-lamp': 'Lava Lamp',
  lightning: 'Lightning',
  marble: 'Marble',
  mercury: 'Mercury',
  mesh: 'Mesh',
  metaballs: 'Metaballs',
  noise: 'Noise',
  particles: 'Particles',
  prism: 'Prism',
  radial: 'Radial',
  'radial-burst': 'Radial Burst',
  rays: 'Rays',
  ribbon: 'Ribbon',
  'reaction-diffusion': 'Reaction-Diffusion',
  shapes: 'Shapes',
  smoke: 'Smoke',
  spectral: 'Spectral',
  tiling: 'Tiling',
  topographic: 'Topographic',
  truchet: 'Truchet',
  tunnel: 'Tunnel',
  voronoi: 'Voronoi',
  vortex: 'Vortex',
  waves: 'Waves',
  windmill: 'Windmill',
};

// Full gradient type list for UI — alphabetical by id (matches display-name
// order, since none of these ids and their labels disagree on sort position).
export const FULL_GRADIENT_TYPES: GradientType[] = ['anemone', 'angle', 'arccells', 'armillary', 'attractor', 'automata', 'bands', 'beadcorridor', 'beadspokes', 'beams', 'blinds', 'bokeh', 'bokehclear', 'bokehhex', 'bokehring', 'breathingorb', 'brushbloom', 'bubblering', 'bubbles', 'capsulestack', 'caustics', 'chains', 'cloth', 'cloudstorm', 'cloudsunrise', 'colony', 'colorblocks', 'constellation', 'contentcorridor', 'contentdrum', 'contour', 'corridor', 'crossstitch', 'crumple', 'crystalcave', 'crystalcluster', 'curtainrain', 'curtains', 'dandelion', 'discoballs', 'discs', 'dotdissolve', 'dotmandala', 'dotrings', 'drape', 'echostack', 'eclipse', 'edge-glow', 'embers', 'epicycle', 'facetdrift', 'fanfold', 'fibsphere', 'flow-mesh', 'flowlines', 'fractalbulb', 'fractalhalls', 'frost', 'glass', 'glassblob', 'glassbricks', 'glassdrops', 'globe', 'globecheck', 'globecontour', 'globecraters', 'globedots', 'globemirror', 'globewire', 'glyphfield', 'glyphtiles', 'gradstripes', 'grid', 'growth', 'growthink', 'gyro', 'gzhelbrush', 'halfmoons', 'hextunnel', 'holographic', 'horizon', 'inkblots', 'inkplume', 'iridescent', 'isoblocks', 'isogrid', 'julia', 'lava-lamp', 'lenses', 'lightrails', 'linefield', 'linemaze', 'liquidlight', 'litcaps', 'lozenges', 'marble', 'mercury', 'mesh', 'meshweave', 'metalblobs', 'metalsea', 'metasplit', 'model3d', 'noise', 'oilcells', 'orb', 'orbfield', 'orbitgrid', 'orbits', 'overlapdots', 'overlaprosette', 'paperwires', 'parasite', 'particlering', 'particles', 'pastelmaze', 'pearlblob', 'petaltiles', 'phyllo', 'planet', 'pointcloud', 'prism', 'prismfold', 'prismspokes', 'ptsphere', 'pttorus', 'ptvase', 'radial', 'radial-burst', 'rays', 'reaction-diffusion', 'ribbon', 'ripples', 'rosecurves', 'satin', 'sawswirl', 'scales', 'shapes', 'shards', 'shearquad', 'shells', 'skyline', 'slice', 'smoke', 'smokeburst', 'smokecolumn', 'softbarrel', 'softcells', 'specbars', 'specring', 'specscope', 'spectral', 'splitrings', 'sprouts', 'squircles', 'starfield', 'strata', 'terrace', 'tiling', 'topographic', 'truchet', 'tullecurtain', 'tunnel', 'urchin', 'voronoi', 'vortex', 'wake', 'warpgrid', 'washes', 'waves', 'windmill', 'wirereveal', 'wires', 'wormhole'];

// The styled-field gradients (drawStyleFieldGL.ts) — they share one Scale and
// one Speed control instead of per-gradient sliders, so the Gradient tab keys
// that shared panel off this list.
export const STYLE_FIELD_GRADIENT_TYPES: GradientType[] = ['anemone', 'arccells', 'armillary', 'automata', 'bands', 'beadcorridor', 'beadspokes', 'beams', 'blinds', 'bokeh', 'bokehclear', 'bokehhex', 'bokehring', 'breathingorb', 'brushbloom', 'bubblering', 'bubbles', 'capsulestack', 'chains', 'cloth', 'cloudstorm', 'cloudsunrise', 'colony', 'colorblocks', 'constellation', 'contentcorridor', 'contentdrum', 'contour', 'corridor', 'crossstitch', 'crumple', 'crystalcave', 'crystalcluster', 'curtainrain', 'curtains', 'dandelion', 'discoballs', 'discs', 'dotdissolve', 'dotmandala', 'dotrings', 'drape', 'echostack', 'eclipse', 'edge-glow', 'embers', 'epicycle', 'facetdrift', 'fanfold', 'fibsphere', 'flow-mesh', 'flowlines', 'fractalbulb', 'fractalhalls', 'frost', 'glass', 'glassblob', 'glassbricks', 'glassdrops', 'globe', 'globecheck', 'globecontour', 'globecraters', 'globedots', 'globemirror', 'globewire', 'glyphfield', 'glyphtiles', 'gradstripes', 'growth', 'growthink', 'gyro', 'gzhelbrush', 'halfmoons', 'hextunnel', 'holographic', 'horizon', 'inkblots', 'inkplume', 'iridescent', 'isoblocks', 'isogrid', 'lenses', 'lightrails', 'linefield', 'linemaze', 'liquidlight', 'litcaps', 'lozenges', 'mercury', 'mesh', 'meshweave', 'metalblobs', 'metalsea', 'metasplit', 'model3d', 'oilcells', 'orb', 'orbfield', 'orbitgrid', 'orbits', 'overlapdots', 'overlaprosette', 'paperwires', 'parasite', 'particlering', 'pastelmaze', 'pearlblob', 'petaltiles', 'phyllo', 'planet', 'pointcloud', 'prism', 'prismfold', 'prismspokes', 'ptsphere', 'pttorus', 'ptvase', 'rays', 'ribbon', 'ripples', 'rosecurves', 'satin', 'sawswirl', 'scales', 'shards', 'shearquad', 'shells', 'skyline', 'slice', 'smoke', 'smokeburst', 'smokecolumn', 'softbarrel', 'softcells', 'specbars', 'specring', 'specscope', 'spectral', 'splitrings', 'sprouts', 'squircles', 'starfield', 'strata', 'terrace', 'tullecurtain', 'tunnel', 'urchin', 'vortex', 'wake', 'warpgrid', 'washes', 'waves', 'wirereveal', 'wires', 'wormhole'];

// Gradient types for Randomize (excludes freeform and mesh)
export const FEELING_LUCKY_GRADIENT_TYPES: GradientType[] = ['anemone', 'angle', 'arccells', 'armillary', 'attractor', 'automata', 'bands', 'beadcorridor', 'beadspokes', 'beams', 'blinds', 'bokeh', 'bokehclear', 'bokehhex', 'bokehring', 'breathingorb', 'brushbloom', 'bubblering', 'bubbles', 'capsulestack', 'caustics', 'chains', 'cloth', 'cloudstorm', 'cloudsunrise', 'colony', 'colorblocks', 'constellation', 'contentcorridor', 'contentdrum', 'contour', 'corridor', 'crossstitch', 'crumple', 'crystalcave', 'crystalcluster', 'curtainrain', 'curtains', 'dandelion', 'discoballs', 'discs', 'dotdissolve', 'dotmandala', 'dotrings', 'drape', 'echostack', 'eclipse', 'edge-glow', 'embers', 'epicycle', 'facetdrift', 'fanfold', 'fibsphere', 'flow-mesh', 'flowlines', 'fractalbulb', 'fractalhalls', 'frost', 'glass', 'glassblob', 'glassbricks', 'glassdrops', 'globe', 'globecheck', 'globecontour', 'globecraters', 'globedots', 'globemirror', 'globewire', 'glyphfield', 'glyphtiles', 'gradstripes', 'grid', 'growth', 'growthink', 'gyro', 'gzhelbrush', 'halfmoons', 'hextunnel', 'holographic', 'horizon', 'inkblots', 'inkplume', 'iridescent', 'isoblocks', 'isogrid', 'julia', 'lava-lamp', 'lenses', 'lightrails', 'linefield', 'linemaze', 'liquidlight', 'litcaps', 'lozenges', 'marble', 'mercury', 'mesh', 'meshweave', 'metalblobs', 'metalsea', 'metasplit', 'model3d', 'noise', 'oilcells', 'orb', 'orbfield', 'orbitgrid', 'orbits', 'overlapdots', 'overlaprosette', 'paperwires', 'parasite', 'particlering', 'particles', 'pastelmaze', 'pearlblob', 'petaltiles', 'phyllo', 'planet', 'pointcloud', 'prism', 'prismfold', 'prismspokes', 'ptsphere', 'pttorus', 'ptvase', 'radial', 'radial-burst', 'rays', 'reaction-diffusion', 'ribbon', 'ripples', 'rosecurves', 'satin', 'sawswirl', 'scales', 'shapes', 'shards', 'shearquad', 'shells', 'skyline', 'slice', 'smoke', 'smokeburst', 'smokecolumn', 'softbarrel', 'softcells', 'specbars', 'specring', 'specscope', 'spectral', 'splitrings', 'sprouts', 'squircles', 'starfield', 'strata', 'terrace', 'tiling', 'topographic', 'truchet', 'tullecurtain', 'tunnel', 'urchin', 'voronoi', 'vortex', 'wake', 'warpgrid', 'washes', 'waves', 'windmill', 'wirereveal', 'wires', 'wormhole'];

// Gradients that pulse/react visibly with audio
export const AUDIO_GRADIENTS: GradientType[] = ['anemone', 'angle', 'arccells', 'armillary', 'attractor', 'automata', 'bands', 'beadcorridor', 'beadspokes', 'beams', 'blinds', 'bokeh', 'bokehclear', 'bokehhex', 'bokehring', 'breathingorb', 'brushbloom', 'bubblering', 'bubbles', 'capsulestack', 'caustics', 'chains', 'cloth', 'cloudstorm', 'cloudsunrise', 'colony', 'colorblocks', 'constellation', 'contentcorridor', 'contentdrum', 'contour', 'corridor', 'crossstitch', 'crumple', 'crystalcave', 'crystalcluster', 'curtainrain', 'curtains', 'dandelion', 'discoballs', 'discs', 'dotdissolve', 'dotmandala', 'dotrings', 'drape', 'echostack', 'eclipse', 'edge-glow', 'embers', 'epicycle', 'facetdrift', 'fanfold', 'fibsphere', 'flow-mesh', 'flowlines', 'fractalbulb', 'fractalhalls', 'frost', 'glass', 'glassblob', 'glassbricks', 'glassdrops', 'globe', 'globecheck', 'globecontour', 'globecraters', 'globedots', 'globemirror', 'globewire', 'glyphfield', 'glyphtiles', 'gradstripes', 'grid', 'growth', 'growthink', 'gyro', 'gzhelbrush', 'halfmoons', 'hextunnel', 'holographic', 'horizon', 'inkblots', 'inkplume', 'iridescent', 'isoblocks', 'isogrid', 'julia', 'lava-lamp', 'lenses', 'lightrails', 'linefield', 'linemaze', 'liquidlight', 'litcaps', 'lozenges', 'marble', 'mercury', 'mesh', 'meshweave', 'metalblobs', 'metalsea', 'metasplit', 'model3d', 'noise', 'oilcells', 'orb', 'orbfield', 'orbitgrid', 'orbits', 'overlapdots', 'overlaprosette', 'paperwires', 'parasite', 'particlering', 'particles', 'pastelmaze', 'pearlblob', 'petaltiles', 'phyllo', 'planet', 'pointcloud', 'prism', 'prismfold', 'prismspokes', 'ptsphere', 'pttorus', 'ptvase', 'radial', 'radial-burst', 'rays', 'reaction-diffusion', 'ribbon', 'ripples', 'rosecurves', 'satin', 'sawswirl', 'scales', 'shapes', 'shards', 'shearquad', 'shells', 'skyline', 'slice', 'smoke', 'smokeburst', 'smokecolumn', 'softbarrel', 'softcells', 'specbars', 'specring', 'specscope', 'spectral', 'splitrings', 'sprouts', 'squircles', 'starfield', 'strata', 'terrace', 'tiling', 'topographic', 'truchet', 'tullecurtain', 'tunnel', 'urchin', 'voronoi', 'vortex', 'wake', 'warpgrid', 'washes', 'waves', 'windmill', 'wirereveal', 'wires', 'wormhole'];

// Gradient types where click-drag should not move the gradient's center.
// Doesn't cover Particles' 'flow-field' mode (formerly the standalone Flow
// Field gradient, which was in this list) since that's now mode-dependent
// rather than type-dependent — see the NO_DRAG_TYPES.includes(...) call
// site, which adds that check inline.
export const NO_DRAG_TYPES = ['windmill', 'tiling'];

// Gradients shown as ONE entry in the list, with a Mode switch between the members. Each member is
// still its own gradient underneath, with its own settings and Looks, so saved presets keep loading
// unchanged; the list just no longer lists near-duplicates twice.
export interface GradientFamily {
  id: string;
  label: string;
  members: { type: GradientType; label: string }[];
}

export const GRADIENT_FAMILIES: GradientFamily[] = [
  { id: 'crystals', label: 'Crystals', members: [{ type: 'crystalcluster', label: 'Cluster' }, { type: 'crystalcave', label: 'Cave' }] },
  { id: 'fractals', label: 'Fractals', members: [{ type: 'fractalbulb', label: 'Bulb' }, { type: 'fractalhalls', label: 'Halls' }] },
  { id: 'liquidmetal', label: 'Liquid Metal', members: [{ type: 'metalblobs', label: 'Blobs' }, { type: 'metalsea', label: 'Sea' }] },
  { id: 'clouds', label: 'Clouds & Smoke', members: [{ type: 'cloudsunrise', label: 'Sunrise' }, { type: 'cloudstorm', label: 'Storm' }, { type: 'smokecolumn', label: 'Smoke Column' }, { type: 'smokeburst', label: 'Smoke Burst' }] },
  { id: 'metaballs', label: 'Metaballs', members: [{ type: 'lava-lamp', label: 'Rise' }, { type: 'orb', label: 'Orb' }, { type: 'colony', label: 'Colony' }, { type: 'softcells', label: 'Cells' }, { type: 'metasplit', label: 'Split' }, { type: 'bubbles', label: 'Bubbles' }, { type: 'oilcells', label: 'Oil Slide' }, { type: 'liquidlight', label: 'Liquid Light' }] },
  { id: 'contour', label: 'Contour', members: [{ type: 'contour', label: 'Shaded' }, { type: 'topographic', label: 'Lines' }, { type: 'automata', label: 'Cells' }, { type: 'squircles', label: 'Squircles' }, { type: 'pastelmaze', label: 'Pebbles' }, { type: 'strata', label: 'Strata' }] },
  { id: 'iridescent', label: 'Iridescent', members: [{ type: 'iridescent', label: 'Oil' }, { type: 'holographic', label: 'Foil' }, { type: 'chains', label: 'Chains' }, { type: 'gradstripes', label: 'Stripes' }, { type: 'satin', label: 'Satin' }, { type: 'cloth', label: 'Cloth' }] },
  { id: 'ring', label: 'Ring', members: [{ type: 'eclipse', label: 'Eclipse' }, { type: 'vortex', label: 'Vortex' }, { type: 'shells', label: 'Shells' }, { type: 'dotrings', label: 'Dot Rings' }, { type: 'orbits', label: 'Orbits' }, { type: 'ripples', label: 'Ripples' }, { type: 'discoballs', label: 'Disco Balls' }, { type: 'gyro', label: 'Gyro' }, { type: 'orbitgrid', label: 'Grid Orbits' }, { type: 'arccells', label: 'Arcs' }, { type: 'splitrings', label: 'Split Rings' }, { type: 'halfmoons', label: 'Half Moons' }, { type: 'breathingorb', label: 'Breathing Orb' }, { type: 'orbfield', label: 'Orb Field' }, { type: 'epicycle', label: 'Epicycle' }, { type: 'phyllo', label: 'Phyllotaxis' }, { type: 'wake', label: 'Wake' }, { type: 'dandelion', label: 'Dandelion' }, { type: 'parasite', label: 'Parasite' }, { type: 'anemone', label: 'Anemone' }] },
  { id: 'globe', label: 'Globe', members: [{ type: 'globe', label: 'Bands' }, { type: 'globedots', label: 'Dots' }, { type: 'globewire', label: 'Wire' }, { type: 'globecheck', label: 'Check' }, { type: 'planet', label: 'Planet' }, { type: 'globemirror', label: 'Mirror' }, { type: 'globecraters', label: 'Craters' }, { type: 'globecontour', label: 'Contour' }, { type: 'ptsphere', label: 'Sphere' }, { type: 'pttorus', label: 'Torus' }, { type: 'fibsphere', label: 'Spiral' }, { type: 'armillary', label: 'Armillary' }] },
  { id: 'mesh', label: 'Mesh', members: [{ type: 'mesh', label: 'Soft' }, { type: 'flow-mesh', label: 'Flow' }, { type: 'drape', label: 'Silk' }, { type: 'growth', label: 'Growth' }, { type: 'growthink', label: 'Ink' }, { type: 'meshweave', label: 'Weave' }, { type: 'glyphfield', label: 'Glyphs' }, { type: 'glyphtiles', label: 'Tiles' }] },
  { id: 'waves', label: 'Waves', members: [{ type: 'waves', label: 'Waves' }, { type: 'ribbon', label: 'Ribbon' }, { type: 'bands', label: 'Bands' }, { type: 'lozenges', label: 'Lozenges' }, { type: 'specbars', label: 'Bars' }, { type: 'specscope', label: 'Scope' }, { type: 'ptvase', label: 'Vase' }, { type: 'dotdissolve', label: 'Dissolve' }] },
  { id: 'patterns', label: 'Patterns', members: [{ type: 'tiling', label: 'Tiling' }, { type: 'truchet', label: 'Truchet' }, { type: 'grid', label: 'Grid' }, { type: 'windmill', label: 'Windmill' }, { type: 'warpgrid', label: 'Warp Grid' }, { type: 'petaltiles', label: 'Petal Tiles' }, { type: 'echostack', label: 'Echo Stack' }, { type: 'overlapdots', label: 'Overlap Dots' }, { type: 'linemaze', label: 'Line Maze' }, { type: 'isogrid', label: 'Isometric Grid' }, { type: 'capsulestack', label: 'Capsule Stack' }, { type: 'litcaps', label: 'Lit Caps' }] },
  { id: 'ramps', label: 'Ramps', members: [{ type: 'angle', label: 'Angle' }, { type: 'radial', label: 'Radial' }, { type: 'washes', label: 'Washes' }, { type: 'colorblocks', label: 'Blocks' }, { type: 'shearquad', label: 'Shear Quad' }, { type: 'fanfold', label: 'Fan Fold' }, { type: 'softbarrel', label: 'Soft Barrel' }, { type: 'gzhelbrush', label: 'Gzhel Brush' }, { type: 'wirereveal', label: 'Wire Reveal' }, { type: 'facetdrift', label: 'Facet Drift' }] },
  { id: 'noise', label: 'Noise', members: [{ type: 'noise', label: 'Soft' }, { type: 'flowlines', label: 'Flow' }, { type: 'inkplume', label: 'Plume' }, { type: 'inkblots', label: 'Blots' }, { type: 'smoke', label: 'Smoke' }, { type: 'marble', label: 'Marble' }] },
  { id: 'bokeh', label: 'Bokeh', members: [{ type: 'bokeh', label: 'Round' }, { type: 'bokehhex', label: 'Hex' }, { type: 'bokehring', label: 'Bubbles' }, { type: 'bokehclear', label: 'Clear' }, { type: 'starfield', label: 'Stars' }, { type: 'constellation', label: 'Lines' }] },
  { id: 'burst', label: 'Burst', members: [{ type: 'radial-burst', label: 'Burst' }, { type: 'rays', label: 'Rays' }, { type: 'urchin', label: 'Urchin' }, { type: 'paperwires', label: 'Paper' }, { type: 'specring', label: 'Spectrum' }, { type: 'rosecurves', label: 'Rose' }, { type: 'beams', label: 'Beams' }, { type: 'particlering', label: 'Dust Ring' }, { type: 'overlaprosette', label: 'Rosette' }, { type: 'sawswirl', label: 'Sawtooth' }, { type: 'brushbloom', label: 'Brush Bloom' }, { type: 'beadspokes', label: 'Bead Spokes' }, { type: 'lightrails', label: 'Light Rails' }, { type: 'prismspokes', label: 'Prism Spokes' }] },
  { id: 'curtains', label: 'Curtains', members: [{ type: 'curtains', label: 'Curtains' }, { type: 'edge-glow', label: 'Edge Glow' }, { type: 'sprouts', label: 'Sprouts' }, { type: 'curtainrain', label: 'Rain' }, { type: 'dotmandala', label: 'Mandala' }, { type: 'slice', label: 'Slice' }, { type: 'blinds', label: 'Blinds' }, { type: 'terrace', label: 'Terrace' }, { type: 'tullecurtain', label: 'Tulle' }, { type: 'crossstitch', label: 'Cross Stitch' }] },
  { id: 'prism', label: 'Prism', members: [{ type: 'prism', label: 'Facets' }, { type: 'spectral', label: 'Spectral' }, { type: 'isoblocks', label: 'Blocks' }, { type: 'prismfold', label: 'Fold' }, { type: 'scales', label: 'Scales' }, { type: 'shards', label: 'Shards' }, { type: 'crumple', label: 'Crumple' }, { type: 'skyline', label: 'Skyline' }] },
  { id: 'tunnel', label: 'Tunnel', members: [{ type: 'tunnel', label: 'Round' }, { type: 'corridor', label: 'Square' }, { type: 'wormhole', label: 'Wormhole' }, { type: 'horizon', label: 'Horizon' }, { type: 'linefield', label: 'Lines' }, { type: 'wires', label: 'Wires' }, { type: 'beadcorridor', label: 'Beads' }, { type: 'hextunnel', label: 'Hex' }, { type: 'contentcorridor', label: 'Content Corridor' }, { type: 'contentdrum', label: 'Content Drum' }] },
  { id: 'glass', label: 'Glass', members: [{ type: 'glass', label: 'Glass' }, { type: 'mercury', label: 'Mercury' }, { type: 'discs', label: 'Discs' }, { type: 'glassdrops', label: 'Drops' }, { type: 'pearlblob', label: 'Pearl' }, { type: 'lenses', label: 'Lenses' }, { type: 'glassblob', label: 'Blob' }, { type: 'bubblering', label: 'Bubble' }, { type: 'frost', label: 'Frost' }, { type: 'glassbricks', label: 'Bricks' }] },
];

export const familyOf = (type: string): GradientFamily | undefined =>
  GRADIENT_FAMILIES.find(f => f.members.some(m => m.type === type));

/** Where Scale did nothing until every gradient was given one: looks saved before then are looked after by utils/oldScale.ts. */
export const FULL_SCALE_GRADIENTS = ['angle', 'reaction-diffusion', 'specscope', 'paperwires', 'rosecurves', 'epicycle', 'dotmandala', 'glassblob', 'frost', 'colorblocks',
  'beadcorridor', 'beams', 'blinds', 'bubblering', 'cloth', 'crumple', 'glassbricks', 'gyro', 'hextunnel', 'inkblots', 'inkplume', 'metasplit', 'orbits', 'particlering', 'ripples', 'satin', 'skyline', 'slice', 'specbars', 'strata', 'terrace', 'urchin'] as const satisfies readonly GradientType[];
