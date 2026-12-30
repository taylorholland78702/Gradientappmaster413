// What the simple sliders do with each real one, where its name alone would get it wrong. Settled by drawing every gradient at both ends of
// every slider and looking: most gradients' Scale makes things SMALLER as it goes up, and Contrast makes the picture flatter.
// A place is a simple slider; "-" in front turns it round, "still" shows it there but leaves it to the hand, "none" is for one that does
// nothing on that gradient.
export type DialPlace = 'scale' | '-scale' | 'detail' | '-detail' | 'motion' | '-range' | 'still' | 'none';

const each = (ids: string, place: DialPlace): Record<string, DialPlace> => Object.fromEntries(ids.split(' ').map(id => [id, place]));

/** The styled gradients' shared Scale. "-scale" for any not listed. */
const FIELD_SCALE: Record<string, DialPlace> = {
  ...each('mesh flow-mesh horizon breathingorb', 'scale'),
  // Balls and other single things, where it is how many lines or dots cover them and they have a Size of their own.
  ...each('globe globecheck globecontour globedots globemirror globewire globecraters fibsphere ptsphere pttorus ptvase planet growth growthink armillary', 'detail'),
  ...each('beadcorridor beams blinds bubblering cloth colorblocks crumple dotmandala frost glassblob glassbricks gyro hextunnel inkblots inkplume metasplit orbits paperwires particlering ripples rosecurves satin skyline slice specbars specscope strata terrace urchin epicycle', 'none'),
  // They fill or leave the picture, or go dark; their Radius or Reach does the same job.
  specring: 'still', vortex: 'still', rays: 'still',
};

/** A gradient's own sliders, by name. */
const OWN: Record<string, Record<string, DialPlace>> = {
  mesh: { Softness: '-detail' }, washes: { Softness: '-detail' }, bands: { Softness: '-detail' }, brushbloom: { Softness: '-detail' },
  glassbricks: { Size: '-scale' }, iridescent: { 'Swirl size': '-scale' }, isogrid: { Size: '-scale' }, pastelmaze: { Scale: '-scale' }, scales: { Scales: '-scale' },
  caustics: { Scale: '-scale' }, noise: { Scale: '-scale' }, topographic: { Scale: '-scale' },
  // These have no working Scale, and this is what sets how big things look.
  blinds: { Slats: '-scale' }, cloth: { Folds: '-scale' }, satin: { Folds: '-scale' }, crumple: { Creases: '-scale' }, ripples: { Waves: '-scale' }, skyline: { Columns: '-scale' }, hextunnel: { Rings: '-scale' },
  grid: { Columns: '-scale', Rows: '-scale', 'Cell Angle Step': 'still' }, voronoi: { 'Cell Count': '-scale' }, marble: { 'Vein Freq': '-scale' }, terrace: { Blocks: '-scale' }, strata: { Layers: '-scale' }, colorblocks: { Cuts: 'still' }, shearquad: { Cuts: 'still' }, warpgrid: { Warp: 'still' }, rosecurves: { Glow: 'still' },
  inkblots: { Blots: 'scale' }, inkplume: { Cloud: 'scale' }, dotmandala: { Rings: 'still' }, // blank not far above where it starts
  colony: { Growth: 'scale' }, dandelion: { Bloom: 'scale' }, phyllo: { Swell: 'scale' }, beadspokes: { Beads: 'scale' }, contentcorridor: { Section: 'scale' },
  contour: { Levels: 'detail' }, contentdrum: { Repeats: 'detail' },
  sprouts: { Growth: 'motion' }, automata: { Growth: 'motion' }, curtainrain: { Fall: 'motion' }, prismfold: { Shift: 'motion' }, halfmoons: { Phase: 'motion' },
  // Which way it leans, what it is cut from, how much the sound moves it: not more or less of anything.
  vortex: { Tilt: 'still' }, planet: { Tilt: 'still' }, horizon: { Sun: 'still' }, cloudsunrise: { Sun: 'still' }, fractalbulb: { Cut: 'still' }, fanfold: { Open: 'still' }, prismspokes: { Open: 'still' },
  discs: { Sides: 'still' }, isoblocks: { Sides: 'still' }, shapes: { Sides: 'still' }, particles: { Sides: 'still', Gravity: 'still' }, attractor: { Fade: 'still' },
  tiling: { Symmetry: 'still' }, windmill: { Rotations: 'still' }, pointcloud: { Punch: 'still' }, model3d: { Punch: 'still' },
};

export function gradientPlace(gradient: string, key: string, label: string): DialPlace | undefined {
  if (key === 'fieldScale') return FIELD_SCALE[gradient] ?? '-scale';
  if (key === 'fieldContrast') return gradient === 'mesh' || gradient === 'flow-mesh' ? 'none' : '-range';
  if (key === 'fieldSwirl' || key === 'paletteBands') return 'still';
  return OWN[gradient]?.[label];
}

/** Effect sliders Finish leaves to the hand: where, which way and which kind, and everything that flashes. */
export const FINISH_STILL = new Set(['streakAngle', 'smearAngle', 'engraveAngle', 'gridCellAngleStep', 'gridSides', 'gridColumns', 'gridRows', 'polarX', 'polarY', 'polarRepeat', 'nestedFramesX', 'nestedFramesY',
  'nestedFramesShrink', 'drosteShrink', 'floorHorizon', 'splitStyle', 'backdropTheme', 'photoLookPhase', 'crtScanlineSpacing', 'moshRefresh', 'stippleDensity', 'tileWallGrid', 'vanishScroll',
  'invertStrobe', 'crtFlicker', 'filmBurnFlicker', 'filmBurnFlash']);
/** Effect sliders that are stronger lower down: fewer steps, a smaller spot of light, a longer wait. */
export const FINISH_REVERSED = new Set(['posterizeLevels', 'hardBandsSteps', 'ditherLevels', 'oilPaintLevels', 'quadDetail', 'bloomThreshold', 'streakThreshold', 'vignetteSpotSize', 'scanTearPeriod', 'engraveFloor']);
/** Sizes that take the picture apart, or put it out, long before their own ends. */
const GENTLE = ['pixelSize', 'triangleSize', 'halftoneSize', 'heatHaloGlow', 'beadsSize', 'quadSize', 'grainSize', 'liquidScale'];
export const finishPart = (key: string): number | undefined => key === 'gridShapeSize' ? 0.25 : GENTLE.includes(key) ? 0.55 : undefined;
