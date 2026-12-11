import type { GradientType } from './gradientEffects';

// Each styled-field gradient exposes two extra sliders, "A" and "B", on top of
// the shared Scale / Speed. Both are multipliers on a value inside the shader,
// so 1 is always the gradient's original look. What they steer is specific to
// the gradient, which is why they're described here and the shaders in
// drawStyleFieldGL.ts read them as plain uA / uB.
export interface ShapeControl {
  label: string;
  hint: string;
  // A control may have its own range and starting value instead of the shared 0.4-2 multiplier (a Sides slider counts
  // whole sides). Only the third control of a gradient uses these today.
  min?: number;
  max?: number;
  step?: number;
  initial?: number;
}

export const SHAPE_MIN = 0.4;
export const SHAPE_MAX = 2.0;

export const STYLE_SHAPE_CONTROLS: Partial<Record<GradientType, [ShapeControl, ShapeControl] | [ShapeControl, ShapeControl, ShapeControl]>> = {
  smoke: [{ label: 'Warp', hint: 'How hard the smoke folds over itself' }, { label: 'Density', hint: 'Thicker or thinner smoke' }],
  glass: [{ label: 'Bump', hint: 'Height of the glass surface — deeper refraction' }, { label: 'Shine', hint: 'Strength of the highlights' }],
  mesh: [{ label: 'Softness', hint: 'How far each color blob bleeds into its neighbors' }, { label: 'Drift', hint: 'How far the blobs wander' }],
  mercury: [{ label: 'Relief', hint: 'How steep the liquid surface is' }, { label: 'Shine', hint: 'Strength of the specular glint' }],
  contour: [{ label: 'Levels', hint: 'Number of contour lines' }, { label: 'Line', hint: 'Thickness of the lines' }],
  tunnel: [{ label: 'Twist', hint: 'How much the tunnel corkscrews' }, { label: 'Depth', hint: 'Ring spacing — more rings, deeper tunnel' }],
  corridor: [{ label: 'Markers', hint: 'How many dashes run along the floor' }, { label: 'Depth', hint: 'Frame spacing — more frames, a longer corridor' }],
  globe: [{ label: 'Bands', hint: 'How many stripes wrap around the ball' }, { label: 'Size', hint: 'How big the ball is' }],
  wormhole: [{ label: 'Arms', hint: 'How many spiral arms' }, { label: 'Twist', hint: 'How tightly the arms wind' }],
  horizon: [{ label: 'Grid', hint: 'How dense the floor grid is' }, { label: 'Sun', hint: 'How big the sun is and how high it sits' }],
  shells: [{ label: 'Shells', hint: 'How many copies are stacked' }, { label: 'Reach', hint: 'How far the stack travels, from a flat rosette to a deep cone' }],
  linefield: [{ label: 'Lines', hint: 'How many rays and how tight the rings are' }, { label: 'Bend', hint: 'How far the lines are bent out of true' }],
  globedots: [{ label: 'Dots', hint: 'How many dots wrap around the ball' }, { label: 'Size', hint: 'How big the ball is' }],
  globewire: [{ label: 'Lines', hint: 'How many lines of longitude and latitude' }, { label: 'Size', hint: 'How big the ball is' }],
  globecheck: [{ label: 'Squares', hint: 'How many squares wrap around the ball' }, { label: 'Size', hint: 'How big the ball is' }],
  orb: [{ label: 'Morph', hint: 'How much the edge folds and breathes' }, { label: 'Glow', hint: 'How far the halo spreads past the edge' }],
  automata: [{ label: 'Cells', hint: 'How many blocks across the frame' }, { label: 'Growth', hint: 'How fast the domains spread and merge' }],
  growth: [{ label: 'Branches', hint: 'How densely the veins branch' }, { label: 'Spread', hint: 'How far from the centre the growth reaches' }],
  growthink: [{ label: 'Branches', hint: 'How densely the veins branch' }, { label: 'Spread', hint: 'How far from the centre the growth reaches' }],
  discs: [{ label: 'Discs', hint: 'How many circles are in the ring' }, { label: 'Spread', hint: 'How far from the centre the circles sit' }, { label: 'Sides', hint: 'How many sides each disc has. The top setting is a circle', min: 3, max: 13, step: 1, initial: 13 }],
  planet: [{ label: 'Tilt', hint: 'How far the planet leans' }, { label: 'Size', hint: 'How big the planet is' }],
  wires: [{ label: 'Wires', hint: 'How many wires run in from the edges' }, { label: 'Rectangles', hint: 'How closely the shrinking rectangles are packed' }],
  isoblocks: [{ label: 'Blocks', hint: 'How many blocks across the frame' }, { label: 'Drift', hint: 'How fast each block moves through the palette' }, { label: 'Sides', hint: 'How many faces each block is cut into: 3 is a cube, 4 and 6 give pyramids', min: 3, max: 8, step: 1, initial: 3 }],
  colony: [{ label: 'Colonies', hint: 'How many colonies are growing' }, { label: 'Growth', hint: 'How large they get' }],
  sprouts: [{ label: 'Sprouts', hint: 'How many plants fit across the frame' }, { label: 'Growth', hint: 'How fast the plants grow and wilt' }],
  globemirror: [{ label: 'Tiles', hint: 'How many mirror tiles cover the ball' }, { label: 'Size', hint: 'How big the ball is' }],
  meshweave: [{ label: 'Threads', hint: 'How many threads across the frame' }, { label: 'Wave', hint: 'How far the weave ripples' }],
  glassdrops: [{ label: 'Drops', hint: 'How many drops cover the glass' }, { label: 'Size', hint: 'How big each drop is' }],
  prismfold: [{ label: 'Folds', hint: 'How many folds across the frame' }, { label: 'Shift', hint: 'How fast the facets tilt' }],
  curtainrain: [{ label: 'Columns', hint: 'How many columns of rain' }, { label: 'Fall', hint: 'How fast the rain falls' }],
  dotrings: [{ label: 'Rings', hint: 'How many rings of dots' }, { label: 'Dot size', hint: 'How big the dots swell' }],
  orbits: [{ label: 'Rings', hint: 'How many rings of dots orbit the core' }, { label: 'Spacing', hint: 'How far apart the rings sit' }],
  urchin: [{ label: 'Spokes', hint: 'How many spokes the burst has' }, { label: 'Length', hint: 'How far the spokes reach' }],
  flowlines: [{ label: 'Density', hint: 'How many strokes cover the frame' }, { label: 'Curl', hint: 'How tightly the strokes swirl' }],
  globecraters: [{ label: 'Craters', hint: 'How many craters, and how small the smallest are' }, { label: 'Size', hint: 'How big the ball is' }],
  globecontour: [{ label: 'Detail', hint: 'How many contour lines wrap the ball' }, { label: 'Size', hint: 'How big the ball is' }],
  pearlblob: [{ label: 'Morph', hint: 'How much the blob changes shape' }, { label: 'Size', hint: 'How big the blob is' }],
  squircles: [{ label: 'Plates', hint: 'How many nested plates there are' }, { label: 'Depth', hint: 'How deep the bevels are' }],
  softcells: [{ label: 'Cells', hint: 'How many cells fill the frame' }, { label: 'Softness', hint: 'How deep and rounded the bevels are' }],
  lozenges: [{ label: 'Lozenges', hint: 'How many capsules across the frame' }, { label: 'Pinch', hint: 'How far each row pinches and releases' }],
  scales: [{ label: 'Scales', hint: 'How many scales across the frame' }, { label: 'Depth', hint: 'How deep and rounded each scale is' }],
  paperwires: [{ label: 'Lines', hint: 'How many rays there are' }, { label: 'Bow', hint: 'How far the lines bend as they run outward' }],
  pastelmaze: [{ label: 'Scale', hint: 'How fine the pebbles are' }, { label: 'Depth', hint: 'How deep the bevels are' }],
  metasplit: [{ label: 'Split', hint: 'How far each pair pulls apart' }, { label: 'Size', hint: 'How big the blobs are' }],
  strata: [{ label: 'Layers', hint: 'How many layers are stacked' }, { label: 'Waves', hint: 'How far each edge waves' }],
  ripples: [{ label: 'Waves', hint: 'How tightly packed the ripples are' }, { label: 'Depth', hint: 'How steep the crests are' }],
  shards: [{ label: 'Shards', hint: 'How many shards cover the frame' }, { label: 'Cracks', hint: 'How wide and bright the cracks are' }],
  lenses: [{ label: 'Lenses', hint: 'How many lenses fill the frame' }, { label: 'Power', hint: 'How strongly each lens magnifies' }],
  bubbles: [{ label: 'Bubbles', hint: 'How many bubbles across the frame' }, { label: 'Roll', hint: 'How fast the size waves roll' }],
  discoballs: [{ label: 'Balls', hint: 'How many balls across the frame' }, { label: 'Size', hint: 'How big each ball is' }],
  chains: [{ label: 'Links', hint: 'How many links across the frame' }, { label: 'Loop', hint: 'How wide each loop is' }],
  gradstripes: [{ label: 'Bands', hint: 'How many bands fill the frame' }, { label: 'Drift', hint: 'How fast the bands shift' }],
  specbars: [{ label: 'Bars', hint: 'How many bars' }, { label: 'Height', hint: 'How tall the bars reach' }],
  specscope: [{ label: 'Lines', hint: 'How many lines are drawn' }, { label: 'Gain', hint: 'How tall the waveform is' }],
  specring: [{ label: 'Spokes', hint: 'How many spokes around the ring' }, { label: 'Radius', hint: 'How big the ring is' }],
  rosecurves: [{ label: 'Petals', hint: 'How many petals the flowers have' }, { label: 'Glow', hint: 'How soft and wide the glow around the lines is' }],
  dotmandala: [{ label: 'Rings', hint: 'How big the rings are, so how many fit' }, { label: 'Beads', hint: 'How large the beads are' }],
  slice: [{ label: 'Cuts', hint: 'How many cuts slice the shape' }, { label: 'Gap', hint: 'How far the shards slide apart' }],
  beams: [{ label: 'Sources', hint: 'How many points of light there are' }, { label: 'Spread', hint: 'How wide each cone of light opens' }],
  particlering: [{ label: 'Streaks', hint: 'How much dust streaks away from the ring' }, { label: 'Radius', hint: 'How big the ring is' }],
  inkplume: [{ label: 'Cloud', hint: 'How large the folds of ink are' }, { label: 'Warp', hint: 'How much the ink is folded and twisted' }],
  inkblots: [{ label: 'Blots', hint: 'How large the blots are' }, { label: 'Fuzz', hint: 'How ragged and hairy the edges are' }],
  satin: [{ label: 'Folds', hint: 'How many folds cross the frame' }, { label: 'Sheen', hint: 'How strong the rainbow sheen is' }],
  cloth: [{ label: 'Folds', hint: 'How many folds cross the frame' }, { label: 'Gloss', hint: 'How glossy the cloth is' }],
  glassblob: [{ label: 'Lumps', hint: 'How lumpy the glass is' }, { label: 'Wobble', hint: 'How much the blob wobbles and swells' }],
  bubblering: [{ label: 'Thickness', hint: 'How thick the ring is' }, { label: 'Radius', hint: 'How wide the ring is' }],
  crumple: [{ label: 'Creases', hint: 'How fine and busy the creases are' }, { label: 'Depth', hint: 'How deep the creases are pressed' }],
  beadcorridor: [{ label: 'Density', hint: 'How many beads fit across the corridor' }, { label: 'Width', hint: 'How wide the corridor is' }],
  skyline: [{ label: 'Columns', hint: 'How many columns' }, { label: 'Steps', hint: 'How many steps each column is cut into' }],
  blinds: [{ label: 'Slats', hint: 'How many slats cross the frame' }, { label: 'Glitch', hint: 'How much the slats slide and glitch' }],
  terrace: [{ label: 'Bands', hint: 'How many terraces cross the frame' }, { label: 'Blocks', hint: 'How many blocks each band is cut into' }],
  frost: [{ label: 'Frost', hint: 'How frosted and grainy the pane is' }, { label: 'Clear', hint: 'How many clear streaks are wiped across it' }],
  glassbricks: [{ label: 'Size', hint: 'How big the blocks are' }, { label: 'Lens', hint: 'How strongly each block bends the scene' }],
  gyro: [{ label: 'Thickness', hint: 'How thick the rings are' }, { label: 'Size', hint: 'How big the gyroscope is' }],
  hextunnel: [{ label: 'Rings', hint: 'How many rings fill the tunnel' }, { label: 'Edge', hint: 'How thick the glowing rings are' }],
  bokehhex: [{ label: 'Disc size', hint: 'Size of the hexagons' }, { label: 'Density', hint: 'How many hexagons' }],
  bokehring: [{ label: 'Disc size', hint: 'Size of the rings' }, { label: 'Density', hint: 'How many rings' }],
  bokehclear: [{ label: 'Disc size', hint: 'Size of the circles' }, { label: 'Density', hint: 'How many circles' }],
  ptsphere: [{ label: 'Points', hint: 'How many points wrap the sphere' }, { label: 'Size', hint: 'How big the sphere is' }],
  pttorus: [{ label: 'Points', hint: 'How many points make the ring' }, { label: 'Thickness', hint: 'How thick the tube is' }],
  orbitgrid: [{ label: 'Cells', hint: 'How many orbits across' }, { label: 'Radius', hint: 'How wide each dot orbits' }],
  arccells: [{ label: 'Cells', hint: 'How many ring cells across' }, { label: 'Thickness', hint: 'How thick the rings are' }],
  glyphfield: [{ label: 'Cells', hint: 'How many glyphs across' }, { label: 'Glyph size', hint: 'How big each glyph is' }],
  glyphtiles: [{ label: 'Tiles', hint: 'How many tiles across' }, { label: 'Change', hint: 'How often the tiles re-roll' }],
  ptvase: [{ label: 'Points', hint: 'How many points make the vase' }, { label: 'Width', hint: 'How wide the vase is' }],
  dotdissolve: [{ label: 'Dots', hint: 'How many dots across' }, { label: 'Spread', hint: 'How far the dots scatter' }],
  fibsphere: [{ label: 'Points', hint: 'How many points cover the sphere' }, { label: 'Size', hint: 'How big the sphere is' }],
  armillary: [{ label: 'Rings', hint: 'How many rings cross the sphere' }, { label: 'Size', hint: 'How big the sphere is' }],
  washes: [{ label: 'Bands', hint: 'How many colour bands' }, { label: 'Softness', hint: 'How soft the edges between bands are' }],
  colorblocks: [{ label: 'Cuts', hint: 'How finely the screen is cut into blocks' }, { label: 'Lines', hint: 'How thick the ruled lines are' }],
  starfield: [{ label: 'Density', hint: 'How many stars' }, { label: 'Drift', hint: 'How fast the stars drift' }],
  constellation: [{ label: 'Stars', hint: 'How many stars' }, { label: 'Drift', hint: 'How fast the stars wander' }],
  warpgrid: [{ label: 'Grid', hint: 'How many cells across and down' }, { label: 'Warp', hint: 'How much smaller the cells get toward the edges' }],
  petaltiles: [{ label: 'Tiles', hint: 'How many tiles across' }, { label: 'Petal', hint: 'How wide each petal is' }],
  tullecurtain: [{ label: 'Folds', hint: 'How many pleats hang across' }, { label: 'Sheer', hint: 'How thick and opaque the net is' }],
  crossstitch: [{ label: 'Stitches', hint: 'How many stitches across' }, { label: 'Thread', hint: 'How thick the thread is' }],
  splitrings: [{ label: 'Rings', hint: 'How many rings' }, { label: 'Spin', hint: 'How differently the rings turn' }],
  halfmoons: [{ label: 'Moons', hint: 'How many discs across and down' }, { label: 'Phase', hint: 'How fast the moons change phase' }],
  overlaprosette: [{ label: 'Petals', hint: 'How many petals in each ring' }, { label: 'Twist', hint: 'How far each ring turns from the last' }],
  sawswirl: [{ label: 'Blades', hint: 'How many blades spiral in' }, { label: 'Teeth', hint: 'How deep the saw teeth are' }],
  breathingorb: [{ label: 'Size', hint: 'How big the orb swells' }, { label: 'Breath', hint: 'How deeply it breathes in and out' }],
  orbfield: [{ label: 'Orbs', hint: 'How many orbs across and down' }, { label: 'Ripple', hint: 'How far apart the orbs breathe' }],
  prism: [{ label: 'Facets', hint: 'Number of crystal facets' }, { label: 'Dispersion', hint: 'How far the colors split at the edges' }],
  holographic: [{ label: 'Film', hint: 'How many times the foil cycles through the palette' }, { label: 'Sparkle', hint: 'Strength of the glitter' }],
  waves: [{ label: 'Amplitude', hint: 'Height of the swells' }, { label: 'Thickness', hint: 'Thickness of each ribbon' }],
  'edge-glow': [{ label: 'Reach', hint: 'How far the glow climbs' }, { label: 'Ripple', hint: 'How wavy the glow’s crest is' }],
  curtains: [{ label: 'Folds', hint: 'Number of folds across the frame' }, { label: 'Height', hint: 'How high the light rises' }],
  eclipse: [{ label: 'Ring size', hint: 'Radius of the dark disc' }, { label: 'Corona', hint: 'Thickness of the glowing ring' }],
  rays: [{ label: 'Ray count', hint: 'Number of rays' }, { label: 'Reach', hint: 'How far the light spreads' }],
  bokeh: [{ label: 'Disc size', hint: 'Size of the soft discs' }, { label: 'Density', hint: 'How many discs' }],
  vortex: [{ label: 'Radius', hint: 'Size of the ring' }, { label: 'Tilt', hint: 'How edge-on the ring is seen' }],
  spectral: [{ label: 'Distance', hint: 'How far the arc sits from the corner' }, { label: 'Spread', hint: 'Width of the rainbow band' }],
  drape: [{ label: 'Depth', hint: 'How deep the folds are' }, { label: 'Sheen', hint: 'Strength of the satin highlight' }],
  'flow-mesh': [{ label: 'Flow', hint: 'How strongly the flow bends the colors' }, { label: 'Silk', hint: 'Strength of the satin folds' }],
  ribbon: [{ label: 'Width', hint: 'Width of the ribbon' }, { label: 'Twist', hint: 'How much the color twists along it' }],
  iridescent: [{ label: 'Swirl size', hint: 'Scale of the oil-slick swirls' }, { label: 'Film', hint: 'How many color cycles the film runs through' }],
  embers: [{ label: 'Ember size', hint: 'Size of the glowing sparks' }, { label: 'Density', hint: 'How many sparks' }],
  bands: [{ label: 'Waviness', hint: 'How much the bands undulate' }, { label: 'Softness', hint: 'How soft the edges between bands are' }],
};

// A random value for a gradient's third control: half the time its starting value, otherwise any step of its range.
export function randomExtraShape(c: ShapeControl): number {
  if (Math.random() < 0.5) return c.initial ?? 1;
  const lo = c.min ?? SHAPE_MIN, hi = c.max ?? SHAPE_MAX, step = c.step ?? 0.05;
  return Math.round((lo + Math.random() * (hi - lo)) / step) * step;
}
