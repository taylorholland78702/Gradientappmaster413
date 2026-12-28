import { STYLE_FIELD_GRADIENT_TYPES } from './gradientEffects';

// Maps a gradient/effect id to the MODULATABLE_PARAMS `category` string(s)
// that hold its sliders, so shuffleAudiovisuals can restrict random
// Modulation bindings to whatever is actually on screen instead of any of
// the ~130 params across every gradient/effect. An array because a few ids
// share sliders with another category (Polar Grid reuses Shapes' Ring
// Count/Width; the Grid effect reuses the Grid gradient's Rows/Columns).
// Not every id has an entry — freeform/linear/mesh no longer exist, and
// photo has a modulatable category but is excluded elsewhere from random
// pools since it's a no-op with no uploaded image.
export const GRADIENT_MOD_CATEGORY: Record<string, string[]> = {
  angle: ['Angle'], attractor: ['Attractor'], caustics: ['Caustics'],
  grid: ['Grid'],
  julia: ['Julia Set'], 'lava-lamp': ['Lava Lamp'], marble: ['Marble'],
  noise: ['Noise'], particles: ['Particles', 'Flow Field', 'Marks'], radial: ['Radial'], 'radial-burst': ['Radial Burst'],
  'reaction-diffusion': ['Reaction-Diffusion'], shapes: ['Shapes', 'Polar Grid'], tiling: ['Tiling'], topographic: ['Topographic'], truchet: ['Truchet'],
  voronoi: ['Voronoi'], windmill: ['Windmill', 'Helix'],
  // Styled-field gradients (drawStyleFieldGL.ts): each has its own Scale/Speed
  // entries in MODULATABLE_PARAMS under its display name ('Halftone (Gradient)'
  // is disambiguated from the Halftone effect's category).
  contour: ['Contour'], glass: ['Glass'], holographic: ['Holographic'],
  mercury: ['Mercury'], mesh: ['Mesh'], prism: ['Prism'], smoke: ['Smoke'],
  tunnel: ['Tunnel'], corridor: ['Corridor'], anemone: ['Anemone'], metalblobs: ['Metal Blobs'], metalsea: ['Metal Sea'], fractalbulb: ['Fractal Bulb'], fractalhalls: ['Fractal Halls'], smokecolumn: ['Smoke Column'], smokeburst: ['Smoke Burst'], crystalcluster: ['Crystal Cluster'], crystalcave: ['Crystal Cave'], laserfans: ['Laser Fans'], lasersheets: ['Laser Sheets'], cloudsunrise: ['Cloud Sunrise'], cloudstorm: ['Cloud Storm'], parasite: ['Parasite'], dandelion: ['Dandelion'], wake: ['Wake'], liquidlight: ['Liquid Light'], oilcells: ['Oil Slide'], contentdrum: ['Content Drum'], contentcorridor: ['Content Corridor'], prismspokes: ['Prism Spokes'], lightrails: ['Light Rails'], facetdrift: ['Facet Drift'], wirereveal: ['Wire Reveal'], phyllo: ['Phyllotaxis Flower'], epicycle: ['Epicycle Orbit'], litcaps: ['Lit Caps'], capsulestack: ['Capsule Stack'], gzhelbrush: ['Gzhel Brush'], softbarrel: ['Soft Barrel'], isogrid: ['Isometric Grid'], linemaze: ['Line Maze'], beadspokes: ['Bead Spokes'], brushbloom: ['Brush Bloom'], fanfold: ['Fan Fold'], shearquad: ['Shear Quad'], overlapdots: ['Overlap Dots'], echostack: ['Echo Stack'], orbfield: ['Orb Field'], breathingorb: ['Breathing Orb'], sawswirl: ['Sawtooth Swirl'], overlaprosette: ['Overlap Rosette'], halfmoons: ['Half Moons'], splitrings: ['Split Rings'], crossstitch: ['Cross Stitch'], tullecurtain: ['Tulle Curtain'], petaltiles: ['Petal Tiles'], warpgrid: ['Warp Grid'], constellation: ['Constellations'], starfield: ['Starfield'], colorblocks: ['Color Blocks'], washes: ['Washes'], armillary: ['Armillary'], fibsphere: ['Spiral Sphere'], dotdissolve: ['Dot Dissolve'], ptvase: ['Point Vase'], glyphtiles: ['Glyph Tiles'], glyphfield: ['Glyph Field'], arccells: ['Arc Cells'], orbitgrid: ['Orbit Grid'], pttorus: ['Point Torus'], ptsphere: ['Point Sphere'], bokehclear: ['Clear Bokeh'], bokehring: ['Bubble Bokeh'], bokehhex: ['Hex Bokeh'], hextunnel: ['Hex Tunnel'], gyro: ['Gyro'], glassbricks: ['Glass Bricks'], frost: ['Frost'], terrace: ['Terrace'], blinds: ['Blinds'], skyline: ['Skyline'], beadcorridor: ['Bead Corridor'], crumple: ['Crumple'], bubblering: ['Bubble Ring'], glassblob: ['Glass Blob'], cloth: ['Cloth'], satin: ['Satin'], inkblots: ['Ink Blots'], inkplume: ['Ink Plume'], particlering: ['Particle Ring'], beams: ['Beams'], slice: ['Slice'], dotmandala: ['Dot Mandala'], rosecurves: ['Rose Curves'], specring: ['Spectrum Ring'], specscope: ['Scope'], specbars: ['Spectrum Bars'], gradstripes: ['Gradient Stripes'], chains: ['Chains'], discoballs: ['Disco Balls'], bubbles: ['Bubbles'], lenses: ['Lenses'], shards: ['Shards'], ripples: ['Ripples'], strata: ['Strata'], metasplit: ['Metaballs Split'], pastelmaze: ['Pastel Pebbles'], paperwires: ['Paper Wires'], scales: ['Scales'], lozenges: ['Lozenges'], softcells: ['Soft Cells'], squircles: ['Squircles'], pearlblob: ['Pearl Blob'], globecontour: ['Globe Contour'], globecraters: ['Globe Craters'], flowlines: ['Flow Lines'], urchin: ['Urchin'], orbits: ['Orbits'], dotrings: ['Dot Rings'], curtainrain: ['Rain'], prismfold: ['Fold'], glassdrops: ['Glass Drops'], meshweave: ['Weave'], globemirror: ['Globe Mirror'], sprouts: ['Sprouts'], colony: ['Colony'], isoblocks: ['Isometric Blocks'], wires: ['Wires'], planet: ['Planet'], discs: ['Overlap Discs'], growthink: ['Growth Ink'], growth: ['Growth'], automata: ['Pixel Automata'], orb: ['Orb'], globecheck: ['Globe Check'], globewire: ['Globe Wire'], globedots: ['Globe Dots'], linefield: ['Line Moire'], shells: ['Shell Stack'], horizon: ['Horizon'], wormhole: ['Wormhole'], globe: ['Globe'], waves: ['Waves'], 'edge-glow': ['Edge Glow'], curtains: ['Curtains'],
  eclipse: ['Eclipse'], rays: ['Rays'], bokeh: ['Bokeh'], vortex: ['Vortex'], spectral: ['Spectral'], drape: ['Drape'],
  'flow-mesh': ['Flow Mesh'], ribbon: ['Ribbon'], iridescent: ['Iridescent'],
  embers: ['Embers'], bands: ['Bands'],
};

// Every styled gradient also has the shared Swirl slider, filed under its own category.
export const STYLED_GRADIENTS_CATEGORY = 'Styled gradients';

// Settings every look has (palette adjustments, how the palette maps onto a gradient, the finishing pass), not tied to
// one gradient or effect. They are part of every look, so Shuffle and share links always include them.
export const GLOBAL_CATEGORIES = ['Palette Mapping'] as const;

// The modulation categories a look uses: its gradient's, the styled gradients' shared one, and its effects'.
// Shuffle draws its random audio bindings from these, and share links carry only these settings.
export function modCategoriesFor(
  gradientType: string | null | undefined,
  effects: readonly string[],
  effectCategories: Record<string, string[]>,
): Set<string> {
  const out = new Set<string>(GRADIENT_MOD_CATEGORY[gradientType ?? ''] ?? []);
  if (gradientType && (STYLE_FIELD_GRADIENT_TYPES as readonly string[]).includes(gradientType)) out.add(STYLED_GRADIENTS_CATEGORY);
  for (const c of GLOBAL_CATEGORIES) out.add(c);
  for (const e of effects) for (const c of effectCategories[e] ?? []) out.add(c);
  return out;
}
