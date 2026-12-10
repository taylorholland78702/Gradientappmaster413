// Named "Looks" for every gradient: a few hand-tuned starting points each, a
// palette plus — where the look wants it — the shared Scale/Speed, Bias,
// Sharpness, Contrast and Blend, and (for the gradients with sliders of their
// own) a few of those sliders via `params`. A look is just a bundle of values
// pushed into the same state the controls drive; nothing about it is stored
// afterward, so tweaking any control after applying one simply moves on from it.
//
// The dark single-light gradients (Light Beam, Edge Glow, Curtains, Eclipse,
// Rays, Vortex) treat the palette's FIRST color as the near-black ground and
// climb through the rest toward a hot core, so their looks all start dark.
import type { GradientType } from './gradientEffects';

// The gradient-specific sliders (and mode switches) a look may set via `params`.
// Every key must have a matching setter in applyGradientLook
// (InteractiveGradient.tsx); numeric ones are range-checked in tests against the
// same limits as the sliders themselves.
export const LOOK_PARAM_KEYS = [
  'causticsBrightness', 'causticsScale', 'causticsSpeed',
  'lavaBlobCount', 'lavaBlobSize', 'lavaSpeed',
  'marbleVeinFreq', 'marbleTurbulence', 'marbleOctaves', 'marbleSpeed',
  'metaballCount', 'metaballSize', 'metaballSpeed',
  'noiseScale', 'noiseOctaves', 'noiseWarp', 'noiseSpeed', 'noiseType',
  'topographicScale', 'topographicBands', 'topographicLineWidth',
  'juliaReal', 'juliaImaginary', 'juliaZoom', 'juliaIterations', 'juliaSpeed',
  'tilingSize', 'tilingSymmetry', 'tilingComplexity', 'tilingRotation',
  'reactionDiffusionFeed', 'reactionDiffusionKill', 'reactionDiffusionSpeed',
  'voronoiCellCount', 'voronoiDistortion', 'voronoiSpeed',
  'radialSizeScale', 'radialSpeed',
  'radialBurstCount', 'radialBurstSize', 'radialBurstSpread',
  'windmillMode', 'helixTurns', 'helixTightness',
  'fadeDirection', 'angleStartOffset',
  'gridRows', 'gridColumns', 'shapesCount', 'shapesSpeed', 'shapesSides',
  'hatchLayers', 'hatchSpacing', 'hatchResponse', 'hatchSpeed',
  'truchetSize', 'truchetVariation', 'truchetThickness', 'truchetSpeed',
  'particlesCount', 'particlesSize', 'particlesSpeed', 'particlesTrail', 'particlesGravity',
  'attractorPointCount', 'attractorSpeed', 'attractorScale',
] as const;
export type LookParamKey = (typeof LOOK_PARAM_KEYS)[number];
export type LookParams = Partial<Record<LookParamKey, number | string>>;

export interface GradientLook {
  name: string;
  // 2-10 hex colors (the app's palette limits). Order matters: the ramp runs
  // first -> last.
  colors: string[];
  scale?: number;
  speed?: number;
  bias?: number;
  sharp?: number;
  contrast?: number;
  // Left alone (the user's choice) when omitted.
  // The gradient's own sliders/modes. Unlike the shared fields above, anything
  // not listed is left where it is (there is no single default to reset to).
  params?: LookParams;
}

// What a look resets any field it doesn't mention to, so applying one always
// yields the same result regardless of what was dialed in before.
export const LOOK_DEFAULTS = { scale: 1, speed: 1, bias: 0.5, sharp: 0, contrast: 1 } as const;

export const GRADIENT_LOOKS: Partial<Record<GradientType, GradientLook[]>> = {
  // ---- Styled-field gradients (drawStyleFieldGL.ts) ----
  smoke: [
    { name: 'Ink', colors: ['#05060f', '#1b1b4a', '#4a3f9f', '#b9a8ff'] },
    { name: 'Ember Smoke', colors: ['#0a0504', '#5a1608', '#e0521c', '#ffd9a8'], speed: 0.8 },
    { name: 'Cold Fog', colors: ['#2b3440', '#6f8394', '#c8d6e0', '#f5f9fc'], scale: 0.8, speed: 0.6 },
    { name: 'Moss', colors: ['#090f05', '#2a4a1b', '#539f3f', '#b4ffa8'], speed: 0.8 },
  ],
  glass: [
    { name: 'Frost', colors: ['#dfeefa', '#a9cdea', '#e9f4ff', '#8fb8dd'] },
    { name: 'Warm Fluted', colors: ['#ffe3cf', '#f6b49b', '#ffd6a5', '#e8907f'], scale: 1.3 },
    { name: 'Aqua Slab', colors: ['#bff3ee', '#5fd0cf', '#a6e8ff', '#3aa6c9'], speed: 0.7 },
    { name: 'Violet', colors: ['#f9dffa', '#e9a9ea', '#ffe9fe', '#dd8fdc'], scale: 1.3 },
  ],
  mesh: [
    { name: 'Aurora', colors: ['#0f2a44', '#2bd6a5', '#7a5cff', '#1d9bf0'] },
    { name: 'Sunset', colors: ['#ff7a45', '#ff3d81', '#7b2cbf', '#ffb86b'] },
    { name: 'Subtle', colors: ['#e8e4f1', '#d6e4ee', '#f1e6df', '#e3ecde'], speed: 0.5 },
    { name: 'Candy', colors: ['#ff9ecb', '#9ed8ff', '#fff09e', '#b6f2b0'] },
    { name: 'Neon', colors: ['#00f0ff', '#ff2bd6', '#7c3cff', '#26ff8a'], speed: 1.4 },
    { name: 'Citron', colors: ['#2d440f', '#d69d2b', '#5cff72', '#a5f01d'] },
  ],
  mercury: [
    { name: 'Chrome', colors: ['#0a0a0f', '#6b7280', '#e5e7eb', '#9ca3af', '#f9fafb'] },
    { name: 'Molten Gold', colors: ['#1a0f00', '#7a4a00', '#e0a200', '#fff1b8'], speed: 0.8 },
    { name: 'Quicksilver Blue', colors: ['#050b1a', '#2f4b7c', '#9fb8d9', '#f0f6ff'], scale: 1.2 },
    { name: 'Moss', colors: ['#0a0f0b', '#6b7280', '#e6ebe5', '#a0af9c', '#fafbf9'], speed: 0.8 },
  ],
  contour: [
    { name: 'Night Survey', colors: ['#06121f', '#0e3a5c', '#2fa3c7', '#e6fbff'] },
    { name: 'Paper Relief', colors: ['#efe7d6', '#c9b99a', '#8a7552', '#3d3224'], speed: 0.6 },
    { name: 'Neon Topo', colors: ['#08000f', '#5a00a8', '#ff2bd6', '#ffe14d'], scale: 1.2 },
    { name: 'Moss', colors: ['#061f0b', '#0e5c18', '#39c72f', '#eaffe6'], speed: 0.6 },
  ],
  tunnel: [
    { name: 'Hyperspace', colors: ['#02030c', '#1a2cff', '#8a5cff', '#c8f3ff'], speed: 1.3 },
    { name: 'Warp', colors: ['#1a0200', '#a1220b', '#ff7a1a', '#fff3c4'], speed: 1.8 },
    { name: 'Emerald Bore', colors: ['#001a12', '#0b6b4a', '#38d996', '#eafff5'], scale: 0.9 },
    { name: 'Magenta', colors: ['#0c020b', '#ff1ad8', '#ff5ca8', '#e2c8ff'], speed: 1.8 },
  ],
  corridor: [
    { name: 'Signal Hall', colors: ['#ff3a1a', '#ff9a4d', '#ffd23b', '#f4f1ff', '#1f3dff'] },
    { name: 'Night Shift', colors: ['#05060f', '#1b2a6b', '#4c7dff', '#d9ecff'], speed: 1.3 },
    { name: 'Terminal', colors: ['#001a0f', '#0b6b3a', '#37d98a', '#eafff3'], scale: 0.9 },
    { name: 'Violet', colors: ['#f01aff', '#ff4dd7', '#ff3b91', '#f1ffff', '#1fffb3'], speed: 1.3 },
  ],
  globe: [
    { name: 'Blue Marble', colors: ['#02050f', '#0b3d91', '#2fa4ff', '#7bdc9a', '#f4f1ff'] },
    { name: 'Gas Giant', colors: ['#1a0a05', '#8a3d12', '#e8a15a', '#fff0d0'], speed: 0.8 },
    { name: 'Disco Ball', colors: ['#0a0014', '#7a1cff', '#ff3fd0', '#3fe8ff', '#ffffff'], speed: 1.4 },
    { name: 'Moss', colors: ['#020f06', '#0b9120', '#36ff2f', '#dcce7b', '#f1fffb'], speed: 0.8 },
  ],
  wormhole: [
    { name: 'Event Horizon', colors: ['#000000', '#2a0a5e', '#8a3dff', '#ffd9ff'] },
    { name: 'Gold Rush', colors: ['#0a0500', '#7a3a00', '#ffb300', '#fff6c9'], speed: 1.3 },
    { name: 'Deep Teal', colors: ['#00080a', '#006d77', '#3ad6c5', '#e6fff8'] },
    { name: 'Magenta', colors: ['#000000', '#5e0a31', '#ff3d94', '#ffdfd9'], speed: 1.3 },
  ],
  horizon: [
    { name: 'Synthwave', colors: ['#12002b', '#6a0dad', '#ff2e93', '#ff9a3c', '#ffe45e'] },
    { name: 'Miami', colors: ['#001a33', '#0087b3', '#33e0ff', '#ff77c8', '#fff0fa'], speed: 1.2 },
    { name: 'Dusk Grid', colors: ['#0a0a1f', '#2b2b6b', '#6a6aff', '#ffd1a1'] },
    { name: 'Citron', colors: ['#2b0a00', '#ad4d0d', '#b9ff2e', '#3cff76', '#5effc7'], speed: 1.2 },
  ],
  shells: [
    { name: 'Ink Rose', colors: ['#0b1a5a', '#2d4fd6', '#f4a6c6', '#fff0f5'] },
    { name: 'Hot Petals', colors: ['#2a0010', '#c1121f', '#ff6b6b', '#ffd6a5'] },
    { name: 'Neon Shell', colors: ['#0a0a12', '#6a00f4', '#00e5a0', '#f1ff6e'], speed: 1.2 },
    { name: 'Moss', colors: ['#155a0b', '#44d62d', '#a6c1f4', '#f0f4ff'] },
  ],
  linefield: [
    { name: 'Blueprint', colors: ['#02061a', '#0b2a7a', '#2f6bff', '#cfe0ff'] },
    { name: 'Red Ink', colors: ['#12020a', '#7a0a22', '#ff2e4d', '#ffe6ea'], speed: 1.3 },
    { name: 'Mono Press', colors: ['#0a0a0a', '#3a3a3a', '#bdbdbd', '#ffffff'] },
    { name: 'Moss', colors: ['#041a02', '#227a0b', '#5cff2f', '#ddffcf'], speed: 1.3 },
  ],
  globedots: [
    { name: 'Pearl Dots', colors: ['#06070f', '#2a3a8a', '#8fb4ff', '#ffffff'] },
    { name: 'Ember Dots', colors: ['#120400', '#8a1c00', '#ff7a1a', '#ffe9b0'], speed: 1.2 },
    { name: 'Mint Dots', colors: ['#02100c', '#0a5a44', '#3be8b0', '#e8fff6'] },
    { name: 'Violet', colors: ['#0f060d', '#8a2a76', '#ff8ffa', '#ffffff'], speed: 1.2 },
  ],
  globewire: [
    { name: 'Blueprint Ball', colors: ['#02061a', '#0b2a7a', '#2f6bff', '#cfe0ff'] },
    { name: 'Hot Wire', colors: ['#12020a', '#7a0a22', '#ff2e4d', '#ffe6ea'], speed: 1.2 },
    { name: 'Mono Wire', colors: ['#0a0a0a', '#3a3a3a', '#bdbdbd', '#ffffff'] },
    { name: 'Moss', colors: ['#041a02', '#227a0b', '#5cff2f', '#ddffcf'], speed: 1.2 },
  ],
  globecheck: [
    { name: 'Op Art', colors: ['#050505', '#2b2b2b', '#d8d8d8', '#ffffff'] },
    { name: 'Candy Check', colors: ['#1a0030', '#7a1fd0', '#ff6fb5', '#ffe0f0'], speed: 1.2 },
    { name: 'Court Check', colors: ['#02140c', '#0f6a3a', '#d6f542', '#fffde0'] },
    { name: 'Jade', colors: ['#050505', '#2b2b2b', '#d8d8d8', '#ffffff'], speed: 1.2 },
  ],
  orb: [
    { name: 'Moon Orb', colors: ['#05060f', '#2b3a8c', '#9fb4ff', '#ffffff'] },
    { name: 'Ember Orb', colors: ['#140300', '#9a2600', '#ff8a1f', '#fff0c2'], speed: 1.2 },
    { name: 'Mint Orb', colors: ['#02110d', '#0b6b4e', '#4ff0b4', '#eafff6'] },
    { name: 'Magenta', colors: ['#0f050d', '#8c2b79', '#ff9ff3', '#ffffff'], speed: 1.2 },
  ],
  automata: [
    { name: 'Primary Cells', colors: ['#05060f', '#e63946', '#ffd60a', '#2f6bff'] },
    { name: 'Acid Cells', colors: ['#04100a', '#10b981', '#d9f99d', '#f0abfc'], speed: 1.3 },
    { name: 'Mono Cells', colors: ['#050505', '#4a4a4a', '#bdbdbd', '#ffffff'] },
    { name: 'Violet', colors: ['#070f05', '#3954e6', '#c20aff', '#7cff2f'], speed: 1.3 },
  ],
  growth: [
    { name: 'Mycelium', colors: ['#07060a', '#4a3a2a', '#d8c8a8', '#fffaf0'] },
    { name: 'Ink Bloom', colors: ['#02061a', '#1b2a7a', '#7ea0ff', '#ffffff'], speed: 1.2 },
    { name: 'Neon Root', colors: ['#050010', '#6a00f4', '#ff2fa0', '#ffe0f6'] },
    { name: 'Moss', colors: ['#0a0607', '#2a4a2b', '#a8d8b2', '#f0fff3'], speed: 1.2 },
  ],
  growthink: [
    { name: 'Red Blot', colors: ['#e8d8c8', '#8a1c1c', '#c4363a', '#3a0a0a'] },
    { name: 'Indigo Ink', colors: ['#ece8e0', '#1b2a7a', '#3d52c8', '#0a1040'], speed: 1.2 },
    { name: 'Teal Blot', colors: ['#e6ece8', '#0f6a6a', '#27a39a', '#05302e'] },
    { name: 'Citron', colors: ['#c9e8c8', '#558a1c', '#84c436', '#233a0a'], speed: 1.2 },
  ],
  discs: [
    { name: 'Olive Bloom', colors: ['#d8d2b8', '#5a5a14', '#c8c040', '#e87aa8'] },
    { name: 'Rose Bloom', colors: ['#e8dcd8', '#8a1c4a', '#e0527a', '#2a1a8a'], speed: 1.2 },
    { name: 'Sea Bloom', colors: ['#dce6e4', '#0f5a6a', '#2fb0a4', '#c8e86a'] },
    { name: 'Lagoon', colors: ['#b8cdd8', '#14345a', '#4086c8', '#7ae888'], speed: 1.2 },
  ],
  planet: [
    { name: 'Moonstone', colors: ['#04050c', '#2a3550', '#9aa8c8', '#f4f6ff'] },
    { name: 'Gas Giant', colors: ['#120400', '#7a2a08', '#e89a4a', '#fff0d0'], speed: 1.2 },
    { name: 'Ice World', colors: ['#020a14', '#0a4a78', '#5ac8f0', '#f0fcff'] },
    { name: 'Moss', colors: ['#040c04', '#32502a', '#a5c89a', '#f5fff4'], speed: 1.2 },
  ],
  wires: [
    { name: 'Live Wire', colors: ['#02030a', '#1b3acc', '#58b0ff', '#ffffff'] },
    { name: 'Red Wire', colors: ['#0a0204', '#7a0a1c', '#ff3b4d', '#fff0f0'], speed: 1.3 },
    { name: 'Mono Wire', colors: ['#050505', '#3a3a3a', '#bdbdbd', '#ffffff'] },
    { name: 'Moss', colors: ['#020a03', '#1bcc23', '#8cff58', '#ffffff'], speed: 1.3 },
  ],
  isoblocks: [
    { name: 'Grey Cubes', colors: ['#0a0a0a', '#3a3a3a', '#9a9a9a', '#f2f2f2'] },
    { name: 'Toy Blocks', colors: ['#14081f', '#e63946', '#ffd60a', '#2f6bff'], speed: 1.2 },
    { name: 'Sand Cubes', colors: ['#1a1208', '#7a5a2a', '#d8b878', '#fff4dc'] },
    { name: 'Cobalt', colors: ['#0a0a0a', '#3a3a3a', '#9a9a9a', '#f2f2f2'], speed: 1.2 },
  ],
  colony: [
    { name: 'Petri Blue', colors: ['#8fa7c9', '#e4ecf8', '#7a8fb8', '#2a3a64'] },
    { name: 'Agar Rose', colors: ['#d9a8a8', '#f6e0e0', '#c46a7a', '#5a1a2a'], speed: 1.1 },
    { name: 'Moss Dish', colors: ['#a8b890', '#e8f0d0', '#6a9a4a', '#1f3a1a'] },
    { name: 'Jade', colors: ['#8fc9ad', '#e4f8ef', '#7ab89f', '#2a6450'], speed: 1.1 },
  ],
  sprouts: [
    { name: 'Seedlings', colors: ['#0a1030', '#1d4d2a', '#58c46a', '#f4ffe8'] },
    { name: 'Pixel Reds', colors: ['#0a0a3a', '#7a1c1c', '#e84a3a', '#fff0d8'], speed: 1.2 },
    { name: 'Night Garden', colors: ['#05060f', '#4a1a8a', '#c05aff', '#ffe8ff'] },
    { name: 'Lagoon', colors: ['#300a2d', '#1d354d', '#589ac4', '#e8fff8'], speed: 1.2 },
  ],
  globemirror: [
    { name: 'Silver Disco', colors: ['#04050c', '#3a4468', '#b8c4e8', '#ffffff'] },
    { name: 'Gold Ball', colors: ['#120a02', '#7a4a0a', '#e8b04a', '#fff4d0'], speed: 1.2 },
    { name: 'Club Blue', colors: ['#02030f', '#1a2aa0', '#3ad0ff', '#e0f8ff'] },
    { name: 'Magenta', colors: ['#0c0409', '#683a5d', '#e8b8df', '#ffffff'], speed: 1.2 },
  ],
  meshweave: [
    { name: 'Linen', colors: ['#1a1408', '#8a7a52', '#d8c89a', '#fff8e8'] },
    { name: 'Neon Cloth', colors: ['#080214', '#6a00f4', '#ff2fa0', '#3affd0'], speed: 1.2 },
    { name: 'Denim', colors: ['#04101e', '#1a3a6a', '#4a7ac0', '#c8dcff'] },
    { name: 'Moss', colors: ['#081a0a', '#528a5a', '#9ad8a4', '#e8ffeb'], speed: 1.2 },
  ],
  glassdrops: [
    { name: 'Rain Glass', colors: ['#05080f', '#2a4468', '#7aa8d0', '#e8f4ff'] },
    { name: 'Dew', colors: ['#041208', '#1a5a3a', '#6ad0a0', '#f0fff8'], speed: 1.1 },
    { name: 'Night Window', colors: ['#0a0214', '#4a1a8a', '#ff5ab4', '#ffe8f4'] },
    { name: 'Amber', colors: ['#0d0f05', '#61682a', '#d0cf7a', '#ffffe8'], speed: 1.1 },
  ],
  prismfold: [
    { name: 'Paper Fold', colors: ['#d8d0c0', '#b89a7a', '#7a5a4a', '#2a1a16'] },
    { name: 'Neon Origami', colors: ['#080218', '#7a1af0', '#ff3aa8', '#3affe0'], speed: 1.2 },
    { name: 'Slate Fold', colors: ['#0a0e14', '#2a3a4a', '#6a8aa8', '#e8f0f8'] },
    { name: 'Moss', colors: ['#c0d8c4', '#7ab87a', '#537a4a', '#1c2a16'], speed: 1.2 },
  ],
  curtainrain: [
    { name: 'Night Rain', colors: ['#04060f', '#12306a', '#4a9aff', '#ffffff'] },
    { name: 'Acid Rain', colors: ['#020a04', '#0a5a1a', '#4aff6a', '#f0fff0'], speed: 1.2 },
    { name: 'Mono Rain', colors: ['#050505', '#3a3a3a', '#bdbdbd', '#ffffff'] },
    { name: 'Rose', colors: ['#0f0504', '#6a1215', '#ff4a62', '#ffffff'], speed: 1.2 },
  ],
  dotrings: [
    { name: 'Moon Dots', colors: ['#04060f', '#1a2a5a', '#8fa8e8', '#ffffff'] },
    { name: 'Ember Dots', colors: ['#120400', '#8a2a00', '#ff9a2a', '#fff0d0'], speed: 1.2 },
    { name: 'Mint Dots', colors: ['#02100c', '#0a5a44', '#3be8b0', '#e8fff6'] },
    { name: 'Magenta', colors: ['#0f040d', '#5a1a50', '#e88fdd', '#ffffff'], speed: 1.2 },
  ],
  orbits: [
    { name: 'Pulsar', colors: ['#03040c', '#1a3a8a', '#ff9a3a', '#fff4d8'] },
    { name: 'Ice Orbit', colors: ['#02060c', '#0a4a7a', '#5ad0ff', '#f0fcff'], speed: 1.2 },
    { name: 'Rose Orbit', colors: ['#0c0208', '#7a1a4a', '#ff5aa0', '#ffe8f2'] },
    { name: 'Moss', colors: ['#0c0309', '#8a1a7d', '#50ff3a', '#d8ffdd'], speed: 1.2 },
  ],
  urchin: [
    { name: 'Sea Urchin', colors: ['#020c0a', '#0a5a4a', '#3be8b0', '#ff9a2a'] },
    { name: 'Dandelion', colors: ['#0a0a14', '#4a4a7a', '#c8c8ff', '#ffffff'], speed: 1.2 },
    { name: 'Fire Burst', colors: ['#0c0200', '#7a1a00', '#ff6a1a', '#ffe8a0'] },
    { name: 'Moss', colors: ['#07020c', '#350a5a', '#833be8', '#2aff62'], speed: 1.2 },
  ],
  flowlines: [
    { name: 'Windswept', colors: ['#0a0618', '#4a2a8a', '#9a6ae8', '#e8d8ff'] },
    { name: 'Combed Rust', colors: ['#0c0604', '#5a3a2a', '#c89a7a', '#fff0e0'], speed: 1.2 },
    { name: 'Rainbow Hair', colors: ['#06040c', '#2a5aff', '#ff2a8a', '#ffe02a'] },
    { name: 'Moss', colors: ['#071806', '#2a8a2e', '#6ae876', '#d8ffdd'], speed: 1.2 },
  ],
  globecraters: [
    { name: 'Moon', colors: ['#030409', '#2a2d36', '#a3a6ae', '#ffffff'] },
    { name: 'Mars', colors: ['#080301', '#4a2210', '#c8703e', '#ffe8d0'], speed: 1.2 },
    { name: 'Ice Moon', colors: ['#02060a', '#1a3a50', '#8ab8d0', '#f4fcff'] },
    { name: 'Moss', colors: ['#040903', '#2d362a', '#a3a6ae', '#ffffff'], speed: 1.2 },
  ],
  globecontour: [
    { name: 'Rainbow Relief', colors: ['#05040c', '#2a2aff', '#2aff9a', '#ff3a3a'] },
    { name: 'Warm Relief', colors: ['#0c0402', '#7a1a1a', '#ff8a2a', '#fff0a0'], speed: 1.2 },
    { name: 'Cool Relief', colors: ['#02060c', '#0a3a7a', '#2ad0ff', '#e8fcff'] },
    { name: 'Moss', colors: ['#040c04', '#4dff2a', '#ff772a', '#3a5aff'], speed: 1.2 },
  ],
  pearlblob: [
    { name: 'Pearl', colors: ['#fff5f2', '#ffc6d9', '#a9c7ff', '#c9f1e4'] },
    { name: 'Soap', colors: ['#f4f0ff', '#c6b8ff', '#ffb8e0', '#fff2b0'], speed: 1.2 },
    { name: 'Mint Glass', colors: ['#f2fffa', '#b0f0d8', '#a8d4ff', '#fff0c0'] },
    { name: 'Magenta', colors: ['#f4fff2', '#f0ffc6', '#ffa9ea', '#d4c9f1'], speed: 1.2 },
  ],
  squircles: [
    { name: 'Pastel Plates', colors: ['#fff6f0', '#ffd0c0', '#b8d4ff', '#d0f0e0'] },
    { name: 'Cloud Stack', colors: ['#f4f6ff', '#c0ccff', '#e8c0ff', '#ffe8d0'], speed: 1.2 },
    { name: 'Sand Plates', colors: ['#fff8ee', '#f0d8b0', '#d8c0a0', '#c0d8d0'] },
    { name: 'Moss', colors: ['#fef0ff', '#f0c0ff', '#b8ffc0', '#f0f0d0'], speed: 1.2 },
  ],
  softcells: [
    { name: 'Szzl', colors: ['#fff1ee', '#ffb89a', '#ff8fb0', '#9cc4ff'] },
    { name: 'Candy Cells', colors: ['#f8f0ff', '#ffb8e8', '#b8c8ff', '#c8ffe8'], speed: 1.2 },
    { name: 'Peach Cells', colors: ['#fffaf0', '#ffd8b0', '#ffb8a0', '#d8e8c8'] },
    { name: 'Jade', colors: ['#eefbff', '#9ad9ff', '#8fffe7', '#ffdf9c'], speed: 1.2 },
  ],
  lozenges: [
    { name: 'Inbtwn', colors: ['#f6f3ff', '#c8c0ff', '#a8d4ff', '#fff0b8'] },
    { name: 'Membrane', colors: ['#f0f6ff', '#b0c8ff', '#ffe070', '#ffb8d8'], speed: 1.2 },
    { name: 'Blush', colors: ['#fff4f4', '#ffc8d4', '#ffd8b8', '#d8c8ff'] },
    { name: 'Violet', colors: ['#fff3f6', '#ffc0d9', '#fda8ff', '#b8ffcb'], speed: 1.2 },
  ],
  scales: [
    { name: 'Fly', colors: ['#fff8f2', '#f0d0c0', '#d0c8e8', '#c0dcd8'] },
    { name: 'Mermaid', colors: ['#f4fff8', '#b8f0d8', '#b8c8ff', '#ffc8e8'], speed: 1.2 },
    { name: 'Pearl Mail', colors: ['#f8f6ff', '#d8d0f0', '#f0d0e0', '#d0e8f0'] },
    { name: 'Moss', colors: ['#f2fff4', '#c0f0c3', '#e8c8c9', '#d0c0dc'], speed: 1.2 },
  ],
  paperwires: [
    { name: 'Entrama', colors: ['#fcf8ff', '#ff9ac8', '#9ac8ff', '#ffe89a'] },
    { name: 'Cool Paper', colors: ['#f6faff', '#9ad0ff', '#c8a8ff', '#a8ffe0'], speed: 1.2 },
    { name: 'Warm Paper', colors: ['#fffaf4', '#ffb89a', '#ff9aa8', '#ffe0a0'] },
    { name: 'Moss', colors: ['#fffef8', '#a6ff9a', '#ff9aa6', '#9af4ff'], speed: 1.2 },
  ],
  pastelmaze: [
    { name: 'Tosis', colors: ['#fff4f8', '#ffc8d8', '#c8d8ff', '#fff0c0'] },
    { name: 'Mint Pebbles', colors: ['#f4fffa', '#b8f0d8', '#c8e0ff', '#fff0d0'], speed: 1.2 },
    { name: 'Lilac Pebbles', colors: ['#f8f4ff', '#d8c8ff', '#ffc8e8', '#c8f0ff'] },
    { name: 'Moss', colors: ['#fffff4', '#f9ffc8', '#ffc8f9', '#c0ffca'], speed: 1.2 },
  ],
  metasplit: [
    { name: 'Mitosis', colors: ['#04060f', '#1a3a8a', '#4ae0c0', '#f0fff8'] },
    { name: 'Ember Split', colors: ['#120400', '#8a2a00', '#ff8a2a', '#fff0d0'], speed: 1.2 },
    { name: 'Pink Split', colors: ['#0c0208', '#7a1a5a', '#ff5ab4', '#ffe8f6'] },
    { name: 'Indigo', colors: ['#0f040d', '#8a1a85', '#5c4ae0', '#f0f2ff'], speed: 1.2 },
  ],
  strata: [
    { name: 'Dusk Hills', colors: ['#2b1055', '#c33764', '#ff7b54', '#ffd479'] },
    { name: 'Paper Sea', colors: ['#e8f4ff', '#9ac8f0', '#4a8ac0', '#1a3a6a'], speed: 1.2 },
    { name: 'Desert Cut', colors: ['#fff0d0', '#f0b878', '#c8784a', '#5a2a2a'] },
    { name: 'Moss', colors: ['#551b10', '#85c337', '#55ff54', '#79ffb5'], speed: 1.2 },
  ],
  ripples: [
    { name: 'Still Pool', colors: ['#02060f', '#0a2a5a', '#3a8ad0', '#e8f8ff'] },
    { name: 'Molten', colors: ['#120400', '#7a2a00', '#e8782a', '#fff0c8'], speed: 1.2 },
    { name: 'Night Lake', colors: ['#04020c', '#2a1a6a', '#8a6ae8', '#f0e8ff'] },
    { name: 'Moss', colors: ['#020f04', '#0a5a10', '#43d03a', '#edffe8'], speed: 1.2 },
  ],
  shards: [
    { name: 'Glass Break', colors: ['#0a0e1a', '#2a4a8a', '#8ac8ff', '#ffffff'] },
    { name: 'Amber Shards', colors: ['#120a02', '#7a4a0a', '#e8a82a', '#fff4d0'], speed: 1.2 },
    { name: 'Rose Shards', colors: ['#14040c', '#7a1a4a', '#ff6aa8', '#ffe8f2'] },
    { name: 'Moss', colors: ['#0a1a10', '#2a8a43', '#8aff92', '#ffffff'], speed: 1.2 },
  ],
  lenses: [
    { name: 'Fly Eye', colors: ['#080a14', '#2a3a7a', '#6a9aff', '#e8f0ff'] },
    { name: 'Honey Lens', colors: ['#140a02', '#7a4a0a', '#e8a82a', '#fff4d0'], speed: 1.2 },
    { name: 'Mint Lens', colors: ['#02100c', '#0a5a44', '#3be8b0', '#e8fff6'] },
    { name: 'Magenta', colors: ['#140810', '#7a2a63', '#ff6ae6', '#ffe8fc'], speed: 1.2 },
  ],
  bubbles: [
    { name: 'Bubble Bath', colors: ['#030308', '#2a6aff', '#2affb0', '#ffe82a'] },
    { name: 'Fountain', colors: ['#04040a', '#3a2aff', '#ff3ab0', '#ffd02a'], speed: 1.2 },
    { name: 'Soda', colors: ['#02080a', '#1ad0ff', '#a8ff4a', '#fff0a0'] },
    { name: 'Amber', colors: ['#080803', '#ffb22a', '#ff2a86', '#2a4eff'], speed: 1.2 },
  ],
  discoballs: [
    { name: 'Disco Floor', colors: ['#030308', '#ff3a8a', '#3aa0ff', '#e8fff0'] },
    { name: 'Gold Balls', colors: ['#080400', '#a86a0a', '#ffc02a', '#fff4c8'], speed: 1.2 },
    { name: 'Mono Balls', colors: ['#050505', '#3a3a3a', '#b0b0b0', '#ffffff'] },
    { name: 'Lagoon', colors: ['#050803', '#3ae2ff', '#f8ff3a', '#ffe8ea'], speed: 1.2 },
  ],
  chains: [
    { name: 'Chain Link', colors: ['#fff8f8', '#ff2ab0', '#2a6aff', '#2aff8a'] },
    { name: 'Hot Chain', colors: ['#fffaf4', '#ff3a2a', '#ffb02a', '#2a2aff'], speed: 1.2 },
    { name: 'Cool Chain', colors: ['#f8fcff', '#2ab0ff', '#8a2aff', '#2affc8'] },
    { name: 'Moss', colors: ['#f8fffa', '#65ff2a', '#ff352a', '#d52aff'], speed: 1.2 },
  ],
  gradstripes: [
    { name: 'One Thousand Knots', colors: ['#12020c', '#a8123a', '#ff5a3a', '#ffc83a'] },
    { name: 'Violet Knots', colors: ['#08020f', '#6a1aa8', '#ff2a8a', '#ffd0a0'], speed: 1.2 },
    { name: 'Sea Knots', colors: ['#02080c', '#0a4a7a', '#2ab0c8', '#f0ffd0'] },
    { name: 'Moss', colors: ['#121002', '#86a812', '#7eff3a', '#3aff64'], speed: 1.2 },
  ],
  specbars: [
    { name: 'Equalizer', colors: ['#04060c', '#1a8a4a', '#ffd02a', '#ff2a3a'] },
    { name: 'Neon Bars', colors: ['#030308', '#2a2aff', '#ff2ab0', '#2affe0'], speed: 1.2 },
    { name: 'Mono Bars', colors: ['#050505', '#4a4a4a', '#b8b8b8', '#ffffff'] },
    { name: 'Moss', colors: ['#0c0409', '#1e1a8a', '#2aff7d', '#8dff2a'], speed: 1.2 },
  ],
  specscope: [
    { name: 'Phosphor', colors: ['#010a04', '#0a6a2a', '#3aff6a', '#e8fff0'] },
    { name: 'Cyan Scope', colors: ['#02060c', '#0a4a7a', '#2ad0ff', '#f0fcff'], speed: 1.2 },
    { name: 'Hot Scope', colors: ['#0a0204', '#7a1a0a', '#ff7a2a', '#fff0c8'] },
    { name: 'Violet', colors: ['#09010a', '#5f0a6a', '#d73aff', '#fde8ff'], speed: 1.2 },
  ],
  specring: [
    { name: 'Sun Ring', colors: ['#080204', '#a8280a', '#ffa02a', '#fff0c0'] },
    { name: 'Ice Ring', colors: ['#02060c', '#0a4a8a', '#3ac8ff', '#f0fcff'], speed: 1.2 },
    { name: 'Violet Ring', colors: ['#06020c', '#5a1aa8', '#ff3ab0', '#ffe0f6'] },
    { name: 'Moss', colors: ['#080802', '#51a80a', '#3cff2a', '#c0ffc8'], speed: 1.2 },
  ],
  rosecurves: [
    { name: 'Rose Garden', colors: ['#0a0206', '#8a1a3a', '#ff5a7a', '#fff0e8'] },
    { name: 'Sea Rose', colors: ['#020a0c', '#0a5a6a', '#3ad8d0', '#eafffb'], speed: 1.2 },
    { name: 'Gold Rose', colors: ['#0a0602', '#8a5a0a', '#ffc03a', '#fff8dc'] },
    { name: 'Indigo', colors: ['#03020a', '#3a1a8a', '#985aff', '#fde8ff'], speed: 1.2 },
  ],
  dotmandala: [
    { name: 'Earth Mandala', colors: ['#0c0604', '#5a2a14', '#c8782a', '#f6e0b0'] },
    { name: 'Indigo Mandala', colors: ['#04040e', '#1a2a6a', '#5a8ae8', '#e8f0ff'], speed: 1.2 },
    { name: 'Jade Mandala', colors: ['#020a08', '#0a5a44', '#4ad8a0', '#eafff4'] },
    { name: 'Violet', colors: ['#0b040c', '#53145a', '#c82abc', '#f6b0e3'], speed: 1.2 },
  ],
  slice: [
    { name: 'Paper Slice', colors: ['#050505', '#6a6a6a', '#d8d8d8', '#ffffff'] },
    { name: 'Blood Slice', colors: ['#060102', '#6a0a1a', '#e83a4a', '#fff0f0'], speed: 1.2 },
    { name: 'Mint Slice', colors: ['#020806', '#1a6a5a', '#6ae8c8', '#f4fffb'] },
    { name: 'Indigo', colors: ['#050505', '#6a6a6a', '#d8d8d8', '#ffffff'], speed: 1.2 },
  ],
  beams: [
    { name: 'Searchlights', colors: ['#020306', '#2a4a8a', '#6aa8ff', '#f4f8ff'] },
    { name: 'Stage Lights', colors: ['#060204', '#8a1a3a', '#ff5a7a', '#fff0e8'], speed: 1.2 },
    { name: 'Gold Beams', colors: ['#060402', '#8a5a0a', '#ffc03a', '#fff8dc'] },
    { name: 'Moss', colors: ['#020603', '#2a8a3f', '#6aff7e', '#f4fff6'], speed: 1.2 },
  ],
  particlering: [
    { name: 'Ember Ring', colors: ['#050302', '#8a3a0a', '#ff9a1a', '#fff0b8'] },
    { name: 'Ice Ring', colors: ['#02060a', '#1a4a8a', '#5ac8ff', '#f0fcff'], speed: 1.2 },
    { name: 'Ash Ring', colors: ['#050505', '#4a4a4a', '#b8b8b8', '#ffffff'] },
    { name: 'Violet', colors: ['#040205', '#6c0a8a', '#f31aff', '#ffb8f3'], speed: 1.2 },
  ],
  inkplume: [
    { name: 'Black Ink', colors: ['#f1eee8', '#6a6a6a', '#262626', '#050505'] },
    { name: 'Blue Ink', colors: ['#ecedf0', '#5a6aa8', '#1a2a78', '#050a28'], speed: 1.2 },
    { name: 'Sepia Ink', colors: ['#f0e8d8', '#a8845a', '#5a3a1a', '#1a0c04'] },
    { name: 'Moss', colors: ['#e8f1ea', '#6a6a6a', '#262626', '#050505'], speed: 1.2 },
  ],
  inkblots: [
    { name: 'Rorschach', colors: ['#f1eee8', '#6a6a6a', '#262626', '#050505'] },
    { name: 'Wine Blot', colors: ['#efe6e4', '#a84a5a', '#5a1426', '#1c0409'], speed: 1.2 },
    { name: 'Green Blot', colors: ['#e8eee4', '#5a8a5a', '#1a4a26', '#041004'] },
    { name: 'Cobalt', colors: ['#e8e8f1', '#6a6a6a', '#262626', '#050505'], speed: 1.2 },
  ],
  satin: [
    { name: 'Silk Oil', colors: ['#0a0a14', '#3a3a7a', '#8a8ad8', '#f4f4ff'] },
    { name: 'Warm Satin', colors: ['#140608', '#8a2a2a', '#e8905a', '#fff0dc'], speed: 1.2 },
    { name: 'Mint Satin', colors: ['#04100e', '#1a6a5a', '#6ae0c0', '#effff8'] },
    { name: 'Magenta', colors: ['#140a12', '#7a3a6e', '#d88ac9', '#fff4fd'], speed: 1.2 },
  ],
  cloth: [
    { name: 'Magenta Silk', colors: ['#12020c', '#7a0a4a', '#e82a8a', '#ffd8ee'] },
    { name: 'Oxblood', colors: ['#0c0204', '#5a0a14', '#c8283a', '#ffc8c0'], speed: 1.2 },
    { name: 'Midnight Silk', colors: ['#02040c', '#0a1a5a', '#2a5ad8', '#d8e4ff'] },
    { name: 'Moss', colors: ['#071202', '#277a0a', '#4fe82a', '#e2ffd8'], speed: 1.2 },
  ],
  glassblob: [
    { name: 'Studio Glass', colors: ['#06070c', '#2a3a5a', '#8aa8d8', '#f4f8ff'] },
    { name: 'Rose Glass', colors: ['#0c0508', '#6a2a40', '#e88aa8', '#fff0f4'], speed: 1.2 },
    { name: 'Lime Glass', colors: ['#060a04', '#3a5a1a', '#a8d84a', '#f8ffe8'] },
    { name: 'Moss', colors: ['#060c0a', '#2a5a43', '#8ad8af', '#f4fff9'], speed: 1.2 },
  ],
  bubblering: [
    { name: 'Soap Ring', colors: ['#05060a', '#3a4a6a', '#8aa0c8', '#f0f6ff'] },
    { name: 'Sunset Bubble', colors: ['#0a0406', '#6a2a2a', '#e8905a', '#fff2e0'], speed: 1.2 },
    { name: 'Mint Bubble', colors: ['#040a08', '#1a5a4a', '#5ad8b0', '#effff8'] },
    { name: 'Violet', colors: ['#0a0509', '#6a3a68', '#c88ac7', '#fff0ff'], speed: 1.2 },
  ],
  crumple: [
    { name: 'Ice Lump', colors: ['#05070c', '#2a4a6a', '#8ad0e8', '#f4fcff'] },
    { name: 'Gold Foil', colors: ['#0c0804', '#6a4a1a', '#e8b84a', '#fff6dc'], speed: 1.2 },
    { name: 'Violet Crush', colors: ['#08040c', '#4a2a6a', '#b88ae8', '#f8f0ff'] },
    { name: 'Moss', colors: ['#050c08', '#2a6a38', '#8ce88a', '#f4fff4'], speed: 1.2 },
  ],
  beadcorridor: [
    { name: 'Neon Corridor', colors: ['#05050a', '#1a8ad8', '#ff3a7a', '#f4fcff'] },
    { name: 'Pearl Hall', colors: ['#06060a', '#8aa0c8', '#f0b0c8', '#ffffff'], speed: 1.2 },
    { name: 'Amber Corridor', colors: ['#080402', '#7a3a0a', '#ffa02a', '#fff4d8'] },
    { name: 'Lagoon', colors: ['#080a05', '#d8b71a', '#3aedff', '#fffcf4'], speed: 1.2 },
  ],
  skyline: [
    { name: 'Pulse', colors: ['#0a0604', '#e8301a', '#ff9a2a', '#2aa8a8'] },
    { name: 'Violet Skyline', colors: ['#06040e', '#4a1a8a', '#ff4a9a', '#ffe0a8'], speed: 1.2 },
    { name: 'Ice Skyline', colors: ['#02060a', '#0a3a6a', '#3ab8e8', '#f0fcff'] },
    { name: 'Moss', colors: ['#060a04', '#85e81a', '#3fff2a', '#592aa8'], speed: 1.2 },
  ],
  blinds: [
    { name: 'Green Blinds', colors: ['#020a04', '#0a5a1a', '#3ae85a', '#eaffee'] },
    { name: 'Dusk Blinds', colors: ['#08040c', '#4a1a6a', '#ff6a5a', '#fff0d8'], speed: 1.2 },
    { name: 'Steel Blinds', colors: ['#04060a', '#2a3a4a', '#8aa8c0', '#f4faff'] },
    { name: 'Violet', colors: ['#09020a', '#490a5a', '#c13ae8', '#faeaff'], speed: 1.2 },
  ],
  terrace: [
    { name: 'Flavours', colors: ['#1a0a08', '#e8301a', '#ff9a2a', '#2a5ae0'] },
    { name: 'Sand Terrace', colors: ['#2a1808', '#c8782a', '#f0d098', '#2a8a9a'], speed: 1.2 },
    { name: 'Berry Terrace', colors: ['#0a0414', '#7a1a5a', '#ff4a8a', '#ffd8a8'] },
    { name: 'Lagoon', colors: ['#081a14', '#1ae8a3', '#2aedff', '#e0602a'], speed: 1.2 },
  ],
  frost: [
    { name: 'Frosted Pane', colors: ['#0a0a14', '#3a4a8a', '#d88ab8', '#fff2e8'] },
    { name: 'Winter Glass', colors: ['#04080e', '#2a5a8a', '#8ad0f0', '#f4fcff'], speed: 1.2 },
    { name: 'Dusk Frost', colors: ['#0c0610', '#6a2a5a', '#ff7a5a', '#ffe0b8'] },
    { name: 'Moss', colors: ['#140d0a', '#8a453a', '#9dd88a', '#e8fffa'], speed: 1.2 },
  ],
  glassbricks: [
    { name: 'Glass Wall', colors: ['#06080e', '#2a4a7a', '#8ac0e8', '#f4fbff'] },
    { name: 'Rose Blocks', colors: ['#0c0408', '#6a2a4a', '#f08aa8', '#fff2f6'], speed: 1.2 },
    { name: 'Amber Blocks', colors: ['#0a0602', '#7a4a0a', '#f0b040', '#fff6d8'] },
    { name: 'Moss', colors: ['#060e09', '#2a7a3a', '#8ae88d', '#f4fff4'], speed: 1.2 },
  ],
  gyro: [
    { name: 'Gyroscope', colors: ['#04040a', '#2a6ae8', '#ff5a8a', '#ffe85a'] },
    { name: 'Gold Gyro', colors: ['#080602', '#8a6a1a', '#e8c040', '#fff6d0'], speed: 1.2 },
    { name: 'Ice Gyro', colors: ['#02060a', '#0a4a8a', '#3ad0f0', '#f0fcff'] },
    { name: 'Magenta', colors: ['#0a0407', '#e82ac0', '#d4ff5a', '#5aff9e'], speed: 1.2 },
  ],
  hextunnel: [
    { name: 'Neon Hex', colors: ['#04040a', '#1a8ad8', '#ff3a8a', '#f4fcff'] },
    { name: 'Hive', colors: ['#080402', '#7a3a0a', '#ffa02a', '#fff4d8'], speed: 1.2 },
    { name: 'Mint Hex', colors: ['#020806', '#0a5a4a', '#3ae0b0', '#eafff6'] },
    { name: 'Indigo', colors: ['#040a07', '#20d81a', '#583aff', '#f6fff4'], speed: 1.2 },
  ],
  bokehhex: [
    { name: 'Blade Lights', colors: ['#05040f', '#ffb347', '#ff5e9c', '#5ec8ff', '#ffe66d'] },
    { name: 'Night Drive', colors: ['#030610', '#2f8aff', '#ff4a5a', '#ffd166', '#f4faff'], speed: 1.2 },
    { name: 'Mint Hex', colors: ['#020806', '#1de9b6', '#5ec8ff', '#c8ffe8', '#ffe66d'] },
    { name: 'Violet', colors: ['#040f0a', '#ff47f1', '#6f5eff', '#79ff5e', '#ff6dd1'], speed: 1.2 },
  ],
  bokehring: [
    { name: 'Soap Rings', colors: ['#04050c', '#8ac8ff', '#ff9ee6', '#c8ffe8', '#fff2a8'] },
    { name: 'Oil Rings', colors: ['#05040a', '#c58bff', '#5ec8ff', '#ffd166', '#ff7ab8'], speed: 0.8 },
    { name: 'Pastel Rings', colors: ['#08060c', '#ffc8e0', '#c8e0ff', '#e0ffc8', '#fff0c8'] },
    { name: 'Citron', colors: ['#050c04', '#caff8a', '#9ee8ff', '#ffe7c8', '#f0a8ff'], speed: 0.8 },
  ],
  bokehclear: [
    { name: 'Street Lights', colors: ['#05040a', '#ffb347', '#ffd9a0', '#ff8a5a', '#fff2d8'] },
    { name: 'Night City', colors: ['#030610', '#5ea8ff', '#ffe0a0', '#ff7a9a', '#f4faff'], speed: 1.2 },
    { name: 'Golden Hour', colors: ['#0a0502', '#ffa02a', '#ffd166', '#ffecb0', '#ff7a3a'], speed: 0.8 },
    { name: 'Violet', colors: ['#040a08', '#ff47f6', '#ffa0f9', '#d65aff', '#ffd8fa'], speed: 1.2 },
  ],
  ptsphere: [
    { name: 'Electric Blue', colors: ['#02030c', '#1a3cff', '#3a8aff', '#9ad0ff', '#e8f4ff'] },
    { name: 'Ultraviolet', colors: ['#05020c', '#6a2cff', '#b05cff', '#ffa0f0', '#fff0ff'], speed: 0.8 },
    { name: 'Mint Plasma', colors: ['#020806', '#00c9a0', '#40ffd0', '#b0fff0', '#f0fffa'] },
    { name: 'Ember Cloud', colors: ['#0a0302', '#ff4a1a', '#ff9a3a', '#ffd88a', '#fff6e0'], speed: 1.2 },
  ],
  pttorus: [
    { name: 'Electric Blue', colors: ['#02030c', '#1a3cff', '#3a8aff', '#9ad0ff', '#e8f4ff'] },
    { name: 'Ultraviolet', colors: ['#05020c', '#6a2cff', '#b05cff', '#ffa0f0', '#fff0ff'], speed: 0.8 },
    { name: 'Mint Plasma', colors: ['#020806', '#00c9a0', '#40ffd0', '#b0fff0', '#f0fffa'] },
    { name: 'Ember Cloud', colors: ['#0a0302', '#ff4a1a', '#ff9a3a', '#ffd88a', '#fff6e0'], speed: 1.2 },
  ],
  orbitgrid: [
    { name: 'Bauhaus', colors: ['#0c0c10', '#e8412c', '#f2b705', '#1b5fd1', '#f4efe4'] },
    { name: 'Field Day', colors: ['#06080a', '#1fa97a', '#f2d03b', '#ff6a4a', '#e8f4f0'], speed: 1.2 },
    { name: 'Candy Grid', colors: ['#0a0610', '#ff5ea8', '#7a5cff', '#5ee0ff', '#fff2a8'] },
    { name: 'Newsprint', colors: ['#0a0a0a', '#f2efe6', '#b0aca0', '#d9402a', '#5a8a9a'], speed: 0.8 },
  ],
  arccells: [
    { name: 'Bauhaus', colors: ['#0c0c10', '#e8412c', '#f2b705', '#1b5fd1', '#f4efe4'] },
    { name: 'Field Day', colors: ['#06080a', '#1fa97a', '#f2d03b', '#ff6a4a', '#e8f4f0'], speed: 1.2 },
    { name: 'Candy Grid', colors: ['#0a0610', '#ff5ea8', '#7a5cff', '#5ee0ff', '#fff2a8'] },
    { name: 'Newsprint', colors: ['#0a0a0a', '#f2efe6', '#b0aca0', '#d9402a', '#5a8a9a'], speed: 0.8 },
  ],
  glyphfield: [
    { name: 'Bauhaus', colors: ['#0c0c10', '#e8412c', '#f2b705', '#1b5fd1', '#f4efe4'] },
    { name: 'Field Day', colors: ['#06080a', '#1fa97a', '#f2d03b', '#ff6a4a', '#e8f4f0'], speed: 1.2 },
    { name: 'Candy Grid', colors: ['#0a0610', '#ff5ea8', '#7a5cff', '#5ee0ff', '#fff2a8'] },
    { name: 'Newsprint', colors: ['#0a0a0a', '#f2efe6', '#b0aca0', '#d9402a', '#5a8a9a'], speed: 0.8 },
  ],
  glyphtiles: [
    { name: 'Bauhaus', colors: ['#0c0c10', '#e8412c', '#f2b705', '#1b5fd1', '#f4efe4'] },
    { name: 'Field Day', colors: ['#06080a', '#1fa97a', '#f2d03b', '#ff6a4a', '#e8f4f0'], speed: 1.2 },
    { name: 'Candy Grid', colors: ['#0a0610', '#ff5ea8', '#7a5cff', '#5ee0ff', '#fff2a8'] },
    { name: 'Newsprint', colors: ['#0a0a0a', '#f2efe6', '#b0aca0', '#d9402a', '#5a8a9a'], speed: 0.8 },
  ],
  ptvase: [
    { name: 'Electric Blue', colors: ['#02030c', '#1a3cff', '#3a8aff', '#9ad0ff', '#e8f4ff'] },
    { name: 'Ultraviolet', colors: ['#05020c', '#6a2cff', '#b05cff', '#ffa0f0', '#fff0ff'], speed: 0.8 },
    { name: 'Mint Plasma', colors: ['#020806', '#00c9a0', '#40ffd0', '#b0fff0', '#f0fffa'] },
    { name: 'Ember Cloud', colors: ['#0a0302', '#ff4a1a', '#ff9a3a', '#ffd88a', '#fff6e0'], speed: 1.2 },
  ],
  dotdissolve: [
    { name: 'Bauhaus', colors: ['#0c0c10', '#e8412c', '#f2b705', '#1b5fd1', '#f4efe4'] },
    { name: 'Field Day', colors: ['#06080a', '#1fa97a', '#f2d03b', '#ff6a4a', '#e8f4f0'], speed: 1.2 },
    { name: 'Candy Grid', colors: ['#0a0610', '#ff5ea8', '#7a5cff', '#5ee0ff', '#fff2a8'] },
    { name: 'Newsprint', colors: ['#0a0a0a', '#f2efe6', '#b0aca0', '#d9402a', '#5a8a9a'], speed: 0.8 },
  ],
  fibsphere: [
    { name: 'Electric Blue', colors: ['#02030c', '#1a3cff', '#3a8aff', '#9ad0ff', '#e8f4ff'] },
    { name: 'Ultraviolet', colors: ['#05020c', '#6a2cff', '#b05cff', '#ffa0f0', '#fff0ff'], speed: 0.8 },
    { name: 'Mint Plasma', colors: ['#020806', '#00c9a0', '#40ffd0', '#b0fff0', '#f0fffa'] },
    { name: 'Ember Cloud', colors: ['#0a0302', '#ff4a1a', '#ff9a3a', '#ffd88a', '#fff6e0'], speed: 1.2 },
  ],
  armillary: [
    { name: 'Electric Blue', colors: ['#02030c', '#1a3cff', '#3a8aff', '#9ad0ff', '#e8f4ff'] },
    { name: 'Ultraviolet', colors: ['#05020c', '#6a2cff', '#b05cff', '#ffa0f0', '#fff0ff'], speed: 0.8 },
    { name: 'Mint Plasma', colors: ['#020806', '#00c9a0', '#40ffd0', '#b0fff0', '#f0fffa'] },
    { name: 'Ember Cloud', colors: ['#0a0302', '#ff4a1a', '#ff9a3a', '#ffd88a', '#fff6e0'], speed: 1.2 },
  ],
  washes: [
    { name: 'Mod Primaries', colors: ['#f4efe4', '#d62828', '#f7b801', '#1d4e9e', '#0b0b0b'] },
    { name: 'Avocado', colors: ['#f3e9d2', '#6b7f2a', '#d98e04', '#a63d17', '#3b2a1a'] },
    { name: 'Pop Pastel', colors: ['#fff6e5', '#ff9eb5', '#9ed8ff', '#ffe28a', '#b6f0c8'] },
    { name: 'Op Art', colors: ['#ffffff', '#111111', '#ff2a2a', '#ffffff', '#111111'] },
  ],
  colorblocks: [
    { name: 'Mod Primaries', colors: ['#f4efe4', '#d62828', '#f7b801', '#1d4e9e', '#0b0b0b'] },
    { name: 'Avocado', colors: ['#f3e9d2', '#6b7f2a', '#d98e04', '#a63d17', '#3b2a1a'] },
    { name: 'Pop Pastel', colors: ['#fff6e5', '#ff9eb5', '#9ed8ff', '#ffe28a', '#b6f0c8'] },
    { name: 'Op Art', colors: ['#ffffff', '#111111', '#ff2a2a', '#ffffff', '#111111'] },
  ],
  starfield: [
    { name: 'Deep Space', colors: ['#02030a', '#2a3cff', '#7aa2ff', '#cfe0ff', '#ffffff'] },
    { name: 'Nebula', colors: ['#05020c', '#6a2cff', '#d05cff', '#ffa0e0', '#fff0ff'] },
    { name: 'Gold Dust', colors: ['#0a0600', '#7a4a00', '#ffb41f', '#ffe6a0', '#fffaf0'] },
    { name: 'Mint Void', colors: ['#020806', '#00a080', '#40ffd0', '#b0fff0', '#f0fffa'] },
  ],
  constellation: [
    { name: 'Star Chart', colors: ['#02040c', '#1a3cff', '#5a9aff', '#b5d4ff', '#ffffff'] },
    { name: 'Violet Net', colors: ['#05020c', '#6a2cff', '#b05cff', '#ffa0f0', '#fff0ff'] },
    { name: 'Green Scope', colors: ['#010a03', '#0a5a1a', '#2aff5a', '#b5ffc8', '#f0fff4'] },
    { name: 'Gold Chart', colors: ['#0a0600', '#7a4a00', '#ffb41f', '#ffe6a0', '#fffaf0'] },
  ],
  warpgrid: [
    { name: 'Stoneware', colors: ['#1c1a18', '#e8e0d0', '#c9b79c', '#8a6f4e'] },
    { name: 'Celadon', colors: ['#10201c', '#d9ead7', '#9cc5b0', '#4f8f7a'] },
    { name: 'Cobalt Glaze', colors: ['#0b1230', '#f3f0e6', '#3c5fb0', '#8fb0e8'] },
    { name: 'Terracotta', colors: ['#2a1410', '#f1d9c0', '#d4784a', '#8c3a22'] },
    { name: 'Ink', colors: ['#0c0c0c', '#f4f1ea', '#bdb7a8', '#6e6a60'] },
    { name: 'Poppy', colors: ['#fbf3e4', '#d9432b', '#f2a93b', '#1f1f1f'] },
  ],
  petaltiles: [
    { name: 'Sea Glass', colors: ['#0e2a2a', '#cfe8df', '#79b8a6', '#e9f5ef'] },
    { name: 'Mustard', colors: ['#241a0c', '#f2e3c0', '#d9a227', '#8c5a14'] },
    { name: 'Plum', colors: ['#1a0f1f', '#f0dff0', '#a65fa6', '#e8b3c8'] },
    { name: 'Blue Tile', colors: ['#0a1a3a', '#f4f1e6', '#2f63b8', '#9cc0f0'] },
    { name: 'Paprika', colors: ['#1d0e0a', '#f6e6d2', '#d4502a', '#f0a94a'] },
    { name: 'Chalk', colors: ['#f6f3ea', '#222222', '#8a8a82', '#c9c4b6'] },
  ],
  tullecurtain: [
    { name: 'Blush Veil', colors: ['#2a1218', '#f6d5d8', '#e79aa8', '#fbeee8'] },
    { name: 'Ballet', colors: ['#1b1626', '#f3e0ee', '#c79ad0', '#ffffff'] },
    { name: 'Moonlit', colors: ['#06101f', '#cfe0f5', '#5a82c2', '#f0f6ff'] },
    { name: 'Champagne', colors: ['#1f160b', '#f6e6c2', '#d4b06a', '#fff8e6'] },
    { name: 'Seafoam', colors: ['#071c1c', '#d3f0e6', '#5fb9a0', '#effcf6'] },
    { name: 'Midnight Lace', colors: ['#0a0614', '#d8cdf0', '#7a5fc0', '#e9e2ff'] },
  ],
  crossstitch: [
    { name: 'Sampler', colors: ['#f3ead8', '#b8352a', '#2f5d8a', '#e0a63a'] },
    { name: 'Folk Red', colors: ['#f6efe2', '#a8201f', '#d96a3f', '#2a2a2a'] },
    { name: 'Delft', colors: ['#f4f1e8', '#1d3f7a', '#5f8fd0', '#a9c6ee'] },
    { name: 'Meadow', colors: ['#efe8d4', '#3d7a4a', '#c9a227', '#d46b8a'] },
    { name: 'Chalkboard', colors: ['#1d2a2a', '#f2efe4', '#e8b45a', '#7fb7a4'] },
    { name: 'Nordic', colors: ['#14202e', '#e9ecef', '#c8412f', '#7aa0c0'] },
  ],
  splitrings: [
    { name: 'Reel', colors: ['#1c1008', '#e8870f', '#1f5fe0', '#e9e4d8'] },
    { name: 'Poster Red', colors: ['#1a0d0d', '#e03a2a', '#f4ead2', '#2a4d8f'] },
    { name: 'Mint Candy', colors: ['#10231f', '#3fbf9a', '#f2e8d0', '#e8795a'] },
    { name: 'Violet Pop', colors: ['#150c24', '#8c4fe0', '#f2c230', '#f1ece0'] },
    { name: 'Pastel Dusk', colors: ['#2a2230', '#f0a3b5', '#9fc8e8', '#f6edd8'] },
    { name: 'Mono Ink', colors: ['#0c0c0c', '#f4f1ea', '#8a8a82', '#3a3a36'] },
  ],
  halfmoons: [
    { name: 'Phase', colors: ['#201208', '#f08a14', '#2060e8', '#efe9dc'] },
    { name: 'Eclipse', colors: ['#07070f', '#f2c94c', '#c9d3e6', '#6a7fb8'] },
    { name: 'Tangerine', colors: ['#0f2a3a', '#ff8a3d', '#ffd9a8', '#2b7fa8'] },
    { name: 'Blossom', colors: ['#2a1020', '#ff8fb0', '#ffd6e0', '#7a3a6a'] },
    { name: 'Olive Grove', colors: ['#1c1f10', '#b8c24a', '#f0ead0', '#6f7a2a'] },
    { name: 'Night Bus', colors: ['#10131c', '#ffcf33', '#4aa3ff', '#eef2f7'] },
  ],
  overlaprosette: [
    { name: 'Camellia', colors: ['#1d0b12', '#e0405a', '#f6e3dc', '#7a1f3d'] },
    { name: 'Marigold', colors: ['#1f1405', '#f2a516', '#fff1c9', '#c4571a'] },
    { name: 'Lagoon', colors: ['#06161d', '#23a6b8', '#e6f4f0', '#0e5870'] },
    { name: 'Peony', colors: ['#220f1a', '#f08fb5', '#fde7ef', '#a8386a'] },
    { name: 'Cobalt Bloom', colors: ['#080d24', '#2f5fe0', '#eef0f8', '#f0b429'] },
    { name: 'Bone & Ink', colors: ['#0c0c0c', '#efe9dc', '#7a7468', '#2a2825'] },
  ],
  sawswirl: [
    { name: 'Reel Swirl', colors: ['#1c1008', '#e8870f', '#1f5fe0', '#e9e4d8'] },
    { name: 'Candy Cane', colors: ['#2a0d12', '#e8383d', '#f7f0e4', '#8f1f2b'] },
    { name: 'Ocean Saw', colors: ['#06141f', '#1f8fd0', '#e8f3f6', '#14507a'] },
    { name: 'Lime Zest', colors: ['#101a0a', '#9ad22a', '#f4f2c8', '#3f7a1c'] },
    { name: 'Ultraviolet', colors: ['#0d0820', '#7a3be0', '#f0e8ff', '#e04fa8'] },
    { name: 'Sunset Saw', colors: ['#220c1a', '#ff7a3d', '#ffd27a', '#c62a5a'] },
  ],
  prism: [
    { name: 'Light Shaft', colors: ['#0b0f1a', '#4f7cff', '#ff5fa8', '#ffe66d'] },
    { name: 'Spectrum', colors: ['#ff3b3b', '#ffd23b', '#3bff8a', '#3b8aff', '#b03bff'], sharp: 0.35 },
    { name: 'Pastel Facets', colors: ['#ffd6e8', '#d6f0ff', '#fff3c9', '#d9ffd6'], scale: 0.9 },
    { name: 'Moss', colors: ['#0b1a0f', '#4fff7d', '#695fff', '#ff6dcd'], sharp: 0.35 },
  ],
  holographic: [
    { name: 'Foil', colors: ['#ff8bd8', '#8bd8ff', '#b8ff8b', '#ffe58b'] },
    { name: 'Oil Slick', colors: ['#1a0f2e', '#00a88f', '#d94fff', '#ffd86b'], speed: 0.8 },
    { name: 'Pearl', colors: ['#f4e9ff', '#d7f3ff', '#ffeedd', '#e6ffe9'], scale: 0.8 },
    { name: 'Citron', colors: ['#daff8b', '#ff8bda', '#8bbaff', '#8bffe3'], speed: 0.8 },
  ],
  waves: [
    { name: 'Ripple', colors: ['#0b3d91', '#1e88e5', '#4fc3f7', '#e1f5fe'] },
    { name: 'Magma', colors: ['#2b0a03', '#a3260b', '#ff6a1a', '#ffd27a'], speed: 1.3 },
    { name: 'Sakura', colors: ['#5b1a3a', '#c2477a', '#ff9ec4', '#ffe3ef'], speed: 0.7 },
    { name: 'Moss', colors: ['#0b9114', '#30e51e', '#79f74f', '#e8fee1'], speed: 1.3 },
  ],
  'edge-glow': [
    { name: 'Night Rise', colors: ['#02040d', '#0a1f4d', '#2f6bff', '#cfe0ff'] },
    { name: 'Lagoon', colors: ['#020d10', '#06454f', '#17c3b2', '#e0fff8'] },
    { name: 'Rose Corner', colors: ['#0f0309', '#5a0f2f', '#ff4d88', '#ffd6e6'] },
    { name: 'Solar Floor', colors: ['#0f0800', '#7a3d00', '#ffb000', '#fff4c2'], speed: 1.2 },
  ],
  curtains: [
    { name: 'Aurum Rain', colors: ['#050400', '#5a4300', '#e0b000', '#fff6c4'] },
    { name: 'Glacier', colors: ['#020a10', '#0b4f6b', '#3fd0ff', '#e8fbff'], speed: 0.8 },
    { name: 'Orchid', colors: ['#0a0310', '#4a1a73', '#c05cff', '#ffe0ff'] },
    { name: 'Moss', colors: ['#000500', '#025a00', '#00e003', '#c4ffc9'], speed: 0.8 },
  ],
  eclipse: [
    { name: 'Glass Halo', colors: ['#02030a', '#1b3a6b', '#8fc1ff', '#ffffff'] },
    { name: 'Rose Torus', colors: ['#0a0206', '#5a1235', '#ff5fa8', '#ffe6f0'] },
    { name: 'Gold Crescent', colors: ['#060400', '#6b4a00', '#ffc400', '#fff7d6'], speed: 0.8 },
    { name: 'Moss', colors: ['#020a06', '#1b6b2d', '#8fffa1', '#ffffff'] },
  ],
  rays: [
    { name: 'God Rays', colors: ['#03060f', '#17315a', '#6aa0e0', '#fff1c9'] },
    { name: 'Neon Rays', colors: ['#05000f', '#4b00a8', '#ff2bd6', '#2bffe4'], speed: 1.4 },
    { name: 'Dusk Rays', colors: ['#0a0205', '#5a1a2a', '#ff7a45', '#ffe3b0'], scale: 0.9 },
    { name: 'Moss', colors: ['#030f04', '#185a17', '#74e06a', '#ffc9f9'], speed: 1.4 },
  ],
  bokeh: [
    { name: 'City', colors: ['#05040f', '#ffb347', '#ff5e9c', '#5ec8ff', '#ffe66d'], scale: 0.9 },
    { name: 'Harbour', colors: ['#030b14', '#2fa3ff', '#1de9b6', '#ffd166', '#ff6b6b'] },
    { name: 'Fairy', colors: ['#07040f', '#c58bff', '#ff9ee6', '#9ee6ff', '#fff2a8'], speed: 0.7 },
    { name: 'Rain Window', colors: ['#03060e', '#3a6aa8', '#8ab8e8', '#e8f4ff', '#ffd166'], scale: 1.1, speed: 0.8 },
    { name: 'Festival', colors: ['#080308', '#ff9a2a', '#ffd166', '#ff5e5e', '#fff0c8'], scale: 0.8 },
    { name: 'Snow Night', colors: ['#02050c', '#9ee6ff', '#ffffff', '#c8e0ff', '#7ab8ff'], speed: 0.6 },
  ],
  vortex: [
    { name: 'Halo', colors: ['#02030a', '#2a4a9f', '#8fb8ff', '#ffffff'] },
    { name: 'Torus', colors: ['#0a0205', '#6b1a4a', '#ff5fa8', '#ffe6f5'], speed: 1.3 },
    { name: 'Ion', colors: ['#00060a', '#0b5a6b', '#27e0ff', '#e6ffff'], scale: 1.2 },
    { name: 'Citron', colors: ['#050a02', '#6c9f2a', '#d9ff8f', '#ffffff'], speed: 1.3 },
  ],
  spectral: [
    { name: 'Sky Prism', colors: ['#2a5bd7', '#7ad7ff', '#ffe27a', '#ff7ac8'] },
    { name: 'Pearl Arc', colors: ['#cfd9e6', '#e6f0ff', '#ffe6f0', '#e6fff0'], speed: 0.6 },
    { name: 'Candy Arc', colors: ['#ff9ecb', '#ffd27a', '#9eff9e', '#9ed8ff'] },
    { name: 'Magenta', colors: ['#d72ab6', '#e17aff', '#7aff9c', '#fff07a'], speed: 0.6 },
  ],
  drape: [
    { name: 'Silk', colors: ['#1a1033', '#5b3fa8', '#b9a0ff', '#fff0ff'] },
    { name: 'Satin Night', colors: ['#050814', '#1a2a5a', '#4a6ad0', '#d0dcff'], speed: 0.7 },
    { name: 'Linen', colors: ['#d8cdb8', '#efe6d4', '#c4b59a', '#f8f2e6'], scale: 0.8 },
    { name: 'Moss', colors: ['#103318', '#3fa855', '#a0ffb3', '#f0fffe'], speed: 0.7 },
  ],
  'flow-mesh': [
    { name: 'Pastel Cloud', colors: ['#ffd1e8', '#d1e8ff', '#fff2c9', '#d9f5e0'] },
    { name: 'Ember Flow', colors: ['#ff7a45', '#ff3d6a', '#8a2cbf', '#ffb86b'] },
    { name: 'Aqua Folds', colors: ['#0aa4c9', '#2de1b5', '#7a8cff', '#c5f3ff'], speed: 0.8 },
    { name: 'Lilac Satin', colors: ['#b8a0ff', '#e0b8ff', '#ffd1f0', '#9ec5ff'], speed: 0.6 },
  ],
  ribbon: [
    { name: 'Satin', colors: ['#1b1030', '#6a3fd0', '#ff7ac8', '#ffe3f1'] },
    { name: 'Gold Leaf', colors: ['#2a1a06', '#9a6a12', '#f1c24a', '#fff2c4'], speed: 0.8 },
    { name: 'Glacier', colors: ['#dff3ff', '#8fd0ff', '#4a8be0', '#1a2f6a'] },
    { name: 'Moss', colors: ['#2e3010', '#ccd03f', '#7aff8d', '#e3ffe9'], speed: 0.8 },
  ],
  iridescent: [
    { name: 'Oil Slick', colors: ['#10102a', '#2a7a8a', '#b04ad0', '#e8c84a'] },
    { name: 'Soap Film', colors: ['#e8f0ff', '#ffd6f0', '#c9ffe8', '#d6d6ff'], scale: 0.8 },
    { name: 'Beetle', colors: ['#021a12', '#0a6a4a', '#3ad8a0', '#d0ff4a'], speed: 0.8 },
    { name: 'Violet', colors: ['#132a10', '#858a2a', '#4ad0a1', '#b64ae8'], scale: 0.8 },
  ],
  embers: [
    { name: 'Campfire', colors: ['#120300', '#7a1b00', '#ff6a1f', '#ffe2a0'] },
    { name: 'Blue Flame', colors: ['#020614', '#0a2f8a', '#2a8aff', '#d6f0ff'], speed: 0.8 },
    { name: 'Forge', colors: ['#0a0200', '#a01800', '#ff9a1f', '#ffffff'], speed: 1.3 },
    { name: 'Moss', colors: ['#021200', '#087a00', '#1fff2a', '#a0ffc7'], speed: 0.8 },
  ],
  bands: [
    { name: 'Sunset Stripes', colors: ['#2b1055', '#c33764', '#ff7b54', '#ffd479'] },
    { name: 'Retro', colors: ['#ff6b6b', '#ffd166', '#06d6a0', '#118ab2'], scale: 1.2 },
    { name: 'Dusk', colors: ['#0f0c29', '#302b63', '#6a5acd', '#c8b6ff'], speed: 0.7 },
    { name: 'Citron', colors: ['#551028', '#c3ba37', '#acff54', '#82ff79'], scale: 1.2 },
  ],
  // ---- Older gradients ----
  angle: [
    { name: 'Prism', colors: ['#ff3b3b', '#ffd23b', '#3bff8a', '#3b8aff', '#b03bff'] },
    { name: 'Dusk Sweep', colors: ['#1a0b2e', '#7b2cbf', '#ff5fa8', '#ffb86b'], params: { angleStartOffset: 40 } },
    { name: 'Ocean Cone', colors: ['#031a2e', '#0b5c8a', '#37b6d9', '#e6f9ff'], params: { angleStartOffset: 200 } },
    { name: 'Moss', colors: ['#88ff3b', '#3bff85', '#3d3bff', '#ff3bd7', '#ff633b'], params: { angleStartOffset: 40 } },
  ],
  radial: [
    { name: 'Sunburst', colors: ['#fff1b8', '#ffb347', '#ff5e62', '#6a1b9a'], params: { radialSizeScale: 1.3 } },
    { name: 'Moonlight', colors: ['#02030c', '#1b2a5a', '#7aa2ff', '#f2f6ff'], params: { radialSizeScale: 0.9 } },
    { name: 'Peach Glow', colors: ['#ffe0d0', '#ffb6a0', '#ff8fa3', '#c06c9c'], params: { radialSizeScale: 1.6 } },
    { name: 'Moss', colors: ['#b8ffd1', '#47ff61', '#a9ff5e', '#9a321b'], params: { radialSizeScale: 0.9 } },
  ],
  noise: [
    { name: 'Soft Clouds', colors: ['#dfeaff', '#b9d2ff', '#e8d8ff', '#fff0f6'], params: { noiseType: 'smooth', noiseScale: 120, noiseOctaves: 3, noiseWarp: 0.3 } },
    { name: 'Lava Ridge', colors: ['#1a0200', '#a1220b', '#ff7a1a', '#ffe9a8'], params: { noiseType: 'ridged', noiseScale: 70, noiseOctaves: 5, noiseWarp: 0.6 } },
    { name: 'Deep Sea', colors: ['#001428', '#044f7a', '#13a3c4', '#a8f0ff'], params: { noiseType: 'smooth', noiseScale: 160, noiseOctaves: 4, noiseWarp: 0.45 } },
    { name: 'Violet', colors: ['#ffdffe', '#ffb9fd', '#ffd8e0', '#fffff0'], params: { noiseType: 'ridged', noiseScale: 70, noiseOctaves: 5, noiseWarp: 0.6 } },
  ],
  marble: [
    { name: 'Carrara', colors: ['#f4f4f2', '#cfcfd0', '#8c8c92', '#2a2a30'], params: { marbleVeinFreq: 3, marbleTurbulence: 2.5, marbleOctaves: 6 } },
    { name: 'Ink Marble', colors: ['#05050a', '#1a1a3a', '#5a5a9a', '#e0e0ff'], params: { marbleVeinFreq: 5, marbleTurbulence: 3.5, marbleOctaves: 5 } },
    { name: 'Rose Quartz', colors: ['#ffe3ec', '#f6b3c8', '#d98aa9', '#fff6f9'], params: { marbleVeinFreq: 2, marbleTurbulence: 1.5, marbleOctaves: 4 } },
    { name: 'Moss', colors: ['#f4f4f2', '#cfcfd0', '#8c8c92', '#2a2a30'], params: { marbleVeinFreq: 5, marbleTurbulence: 3.5, marbleOctaves: 5 } },
  ],
  caustics: [
    { name: 'Pool', colors: ['#00253a', '#0a6a99', '#37c3e8', '#e6fcff'], params: { causticsBrightness: 2.5, causticsScale: 6 } },
    { name: 'Molten Gold', colors: ['#1a1000', '#7a4a00', '#e0a200', '#fff4c2'], params: { causticsBrightness: 3, causticsScale: 4 } },
    { name: 'Lagoon Light', colors: ['#02131a', '#0e5a66', '#2fd0b8', '#e9fff8'], params: { causticsBrightness: 2, causticsScale: 8 } },
    { name: 'Violet', colors: ['#3a0033', '#990a8d', '#e237e8', '#fce6ff'], params: { causticsBrightness: 3, causticsScale: 4 } },
  ],
  julia: [
    { name: 'Frost Set', colors: ['#02101f', '#0b4a7a', '#7ad7ff', '#ffffff'], params: { juliaReal: -0.7, juliaImaginary: 0.27, juliaZoom: 1 } },
    { name: 'Ember Set', colors: ['#0a0200', '#7a1a05', '#ff7a1a', '#ffe9a8'], params: { juliaReal: -0.4, juliaImaginary: 0.6, juliaIterations: 80 } },
    { name: 'Orchid Set', colors: ['#0a0214', '#4a1a73', '#c05cff', '#ffe0ff'], params: { juliaReal: 0.285, juliaImaginary: 0.01, juliaZoom: 1.2 } },
    { name: 'Moss', colors: ['#021f04', '#0c7a0b', '#8dff7a', '#ffffff'], params: { juliaReal: -0.4, juliaImaginary: 0.6, juliaIterations: 80 } },
  ],
  'lava-lamp': [
    { name: 'Classic', colors: ['#2a0a3a', '#ff3d81', '#ffb347', '#fff1b8'], params: { lavaBlobCount: 6, lavaBlobSize: 0.2 } },
    { name: 'Toxic', colors: ['#001a0a', '#0b6b2a', '#7aff3d', '#e8ffd0'], params: { lavaBlobCount: 8, lavaBlobSize: 0.15 } },
    { name: 'Mono Wax', colors: ['#0a0a0a', '#4a4a4a', '#9a9a9a', '#f2f2f2'], params: { lavaBlobCount: 5, lavaBlobSize: 0.25 } },
    { name: 'Cobalt', colors: ['#0a3a2b', '#3d7eff', '#b647ff', '#f2b8ff'], params: { lavaBlobCount: 8, lavaBlobSize: 0.15 } },
  ],
  topographic: [
    { name: 'Survey', colors: ['#06121f', '#0e3a5c', '#2fa3c7', '#e6fbff'], params: { topographicBands: 14, topographicLineWidth: 0.04 } },
    { name: 'Paper', colors: ['#efe7d6', '#c9b99a', '#8a7552', '#3d3224'], params: { topographicBands: 18, topographicLineWidth: 0.03 } },
    { name: 'Neon Topo', colors: ['#08000f', '#5a00a8', '#ff2bd6', '#ffe14d'], params: { topographicBands: 10, topographicLineWidth: 0.06 } },
    { name: 'Moss', colors: ['#061f0b', '#0e5c18', '#39c72f', '#eaffe6'], params: { topographicBands: 18, topographicLineWidth: 0.03 } },
  ],
  voronoi: [
    { name: 'Stained Glass', colors: ['#1a2a6c', '#b21f1f', '#fdbb2d', '#22c1c3'], params: { voronoiCellCount: 14, voronoiDistortion: 10 } },
    { name: 'Honeycomb', colors: ['#ffd166', '#f4a261', '#e76f51', '#264653'], params: { voronoiCellCount: 22, voronoiDistortion: 2 } },
    { name: 'Cracked Earth', colors: ['#2b1d12', '#6b4a2e', '#b08457', '#e8d5b0'], params: { voronoiCellCount: 12, voronoiDistortion: 40 } },
    { name: 'Cobalt', colors: ['#6c551a', '#1fb2a6', '#2d80fd', '#c3222d'], params: { voronoiCellCount: 22, voronoiDistortion: 2 } },
  ],
  tiling: [
    { name: 'Mandala', colors: ['#0a0214', '#7a2cbf', '#ff5fa8', '#ffd27a'], params: { tilingSymmetry: 8, tilingComplexity: 5, tilingSize: 120 } },
    { name: 'Kaleido Tile', colors: ['#001a2e', '#0b5c8a', '#37d9b6', '#fff2a8'], params: { tilingSymmetry: 6, tilingComplexity: 3 } },
    { name: 'Quilt', colors: ['#ffd6e8', '#d6f0ff', '#fff3c9', '#d9ffd6'], params: { tilingSymmetry: 4, tilingComplexity: 2, tilingSize: 80 } },
    { name: 'Indigo', colors: ['#021314', '#2ca9bf', '#795fff', '#ff7ada'], params: { tilingSymmetry: 6, tilingComplexity: 3 } },
  ],
  windmill: [
    { name: 'Pinwheel', colors: ['#ff3b3b', '#ffd23b', '#3b8aff', '#ffffff'], params: { windmillMode: 'blades' } },
    { name: 'Helix Neon', colors: ['#05000f', '#4b00a8', '#ff2bd6', '#2bffe4'], params: { windmillMode: 'helix', helixTurns: 8, helixTightness: 0.8 } },
    { name: 'Calm Spiral', colors: ['#e6f0ff', '#9bb8e8', '#5b7fc0', '#223a6a'], params: { windmillMode: 'helix', helixTurns: 4, helixTightness: 0.4 } },
    { name: 'Moss', colors: ['#5eff3b', '#3bffaf', '#ff3bad', '#ffffff'], params: { windmillMode: 'helix', helixTurns: 8, helixTightness: 0.8 } },
  ],
  'radial-burst': [
    { name: 'Starburst', colors: ['#fff1b8', '#ffb347', '#ff5e62', '#6a1b9a'], params: { radialBurstCount: 10 } },
    { name: 'Neon Pinwheel', colors: ['#05000f', '#4b00a8', '#ff2bd6', '#2bffe4'], params: { radialBurstCount: 12, radialBurstSpread: 60 } },
    { name: 'Ember Bloom', colors: ['#12040a', '#7a1f3d', '#e8643c', '#ffd9a0'], params: { radialBurstCount: 7, radialBurstSize: 120, radialBurstSpread: 45 } },
    { name: 'Jade', colors: ['#b8f7ff', '#47ffeb', '#5eff8b', '#9a911b'], params: { radialBurstCount: 12, radialBurstSpread: 60 } },
  ],
  'reaction-diffusion': [
    { name: 'Coral', colors: ['#05121c', '#0b5a6b', '#ff7a6a', '#fff1e0'], params: { reactionDiffusionFeed: 0.055, reactionDiffusionKill: 0.062 } },
    { name: 'Spots', colors: ['#0a0a14', '#2a2a5a', '#8a8aff', '#f0f0ff'], params: { reactionDiffusionFeed: 0.035, reactionDiffusionKill: 0.065 } },
    { name: 'Labyrinth', colors: ['#1a0a00', '#7a3d00', '#e0a200', '#fff4c2'], params: { reactionDiffusionFeed: 0.029, reactionDiffusionKill: 0.057 } },
    { name: 'Moss', colors: ['#1c050c', '#6b0b42', '#6affa0', '#e0fff9'], params: { reactionDiffusionFeed: 0.035, reactionDiffusionKill: 0.065 } },
  ],
  grid: [
    { name: 'Pixel Candy', colors: ['#ff9ecb', '#9ed8ff', '#fff09e', '#b6f2b0'], params: { gridRows: 10, gridColumns: 14 } },
    { name: 'Midnight Cells', colors: ['#05070f', '#1a2650', '#3b52a8', '#9fb0ff'], params: { gridRows: 8, gridColumns: 12 } },
    { name: 'Warm Tiles', colors: ['#ffe3cf', '#f6b49b', '#e8907f', '#c0605a'], params: { gridRows: 6, gridColumns: 8 } },
    { name: 'Moss', colors: ['#9fff9e', '#ff9eac', '#9ee2ff', '#c8b0f2'], params: { gridRows: 8, gridColumns: 12 } },
  ],
  shapes: [
    { name: 'Confetti', colors: ['#ff3b3b', '#ffd23b', '#3bff8a', '#3b8aff', '#b03bff'], params: { shapesCount: 30, shapesSides: 3 } },
    { name: 'Midnight Rings', colors: ['#05070f', '#1a2650', '#3b52a8', '#9fb0ff'], params: { shapesCount: 12, shapesSides: 8 } },
    { name: 'Sorbet Blocks', colors: ['#ffd6e8', '#d6f0ff', '#fff3c9', '#d9ffd6'], params: { shapesCount: 18, shapesSides: 4 } },
    { name: 'Moss', colors: ['#3bff76', '#3bf1ff', '#c53bff', '#ff3b4f', '#ffeb3b'], params: { shapesCount: 12, shapesSides: 8 } },
  ],
  truchet: [
    { name: 'Maze', colors: ['#05070f', '#e6f2ff'], params: { truchetSize: 40, truchetThickness: 4 } },
    { name: 'Candy Weave', colors: ['#ff9ecb', '#9ed8ff', '#fff09e', '#b6f2b0'], params: { truchetSize: 60, truchetThickness: 8 } },
    { name: 'Gold Lattice', colors: ['#1a1000', '#e0a200', '#fff4c2'], params: { truchetSize: 30, truchetThickness: 3 } },
    { name: 'Moss', colors: ['#050f09', '#e6ffe9'], params: { truchetSize: 60, truchetThickness: 8 } },
  ],
  attractor: [
    { name: 'Neon Orbit', colors: ['#05000f', '#4b00a8', '#ff2bd6', '#2bffe4'], params: { attractorPointCount: 8 } },
    { name: 'Gold Dust', colors: ['#0a0600', '#7a4a00', '#e0a200', '#fff1b8'], params: { attractorPointCount: 12, attractorScale: 1.2 } },
    { name: 'Ice Trails', colors: ['#02101f', '#0b4a7a', '#7ad7ff', '#ffffff'], params: { attractorPointCount: 6 } },
    { name: 'Moss', colors: ['#0d0f00', '#7ba800', '#2bff2e', '#ff2b6c'], params: { attractorPointCount: 12, attractorScale: 1.2 } },
  ],
  particles: [
    { name: 'Fireflies', colors: ['#02040d', '#ffe66d', '#9bff7a', '#ffffff'], params: { particlesCount: 120, particlesSize: 2 } },
    { name: 'Embers', colors: ['#0a0200', '#ff4d1a', '#ffb347', '#fff1b8'], params: { particlesCount: 200, particlesGravity: 0.4 } },
    { name: 'Snowfall', colors: ['#0a1428', '#9fb8d9', '#e6f0ff', '#ffffff'], params: { particlesCount: 150, particlesSize: 3 } },
    { name: 'Moss', colors: ['#0d020b', '#6dff8c', '#7aedff', '#ffffff'], params: { particlesCount: 200, particlesGravity: 0.4 } },
  ],
};
