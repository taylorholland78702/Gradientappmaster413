import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { ColorRGB, EffectType, GradientType } from '../constants/gradientEffects';
import type { AudioBinding } from './state/useAudioBindingsState';

// Every live value that is saved in a snapshot (undo/redo, presets, display sync), plus its setter.
// Generated from InteractiveGradient's call to useSnapshot, then checked against it by tsc.
export interface SnapshotValues {
  activeEffects: EffectType[];
  angleCenterX: number;
  angleCenterY: number;
  angleStartOffset: number;
  angleHardEdge: boolean;
  asciiChars: string;
  asciiColor: boolean;
  gridHardEdge: boolean;
  radialHardEdge: boolean;
  radialAnimTime: number;
  radialSpeed: number;
  noiseAnimTime: number;
  noiseSpeed: number;
  asciiSize: number;
  auroraBandCount: number;
  auroraBandHeight: number;
  auroraWaveSpeed: number;
  autoGainEnabled: boolean;
  baseAIColors: ColorRGB[];
  depthLayerEnabled: boolean;
  depthLayerStrength: number;
  auraGlowCount: number;
  auraGlowSpeed: number;
  auraGlowOpacity: number;
  juliaReal: number;
  juliaImaginary: number;
  juliaZoom: number;
  juliaIterations: number;
  juliaSpeed: number;
  fieldContrast: number;
  paletteMode: "linear" | "banded" | "cyclic";
  fieldScale: number;
  fieldSpeed: number;
  fieldShapes: { [x: string]: number[]; };
  fieldSwirl: number;
  paletteStops: number[];
  paletteBias: number;
  paletteSharp: number;
  audioHueDrift: number;
  paletteBands: number;
  invertAmount: number;
  voronoiAnimTime: number;
  
  auroraAnimTime: number;
  fadeMode: "angle" | "light";
  turrellAnimTime: number;
  turrellSpeed: number;
  turrellGlow: number;
  
  
  
  
  
  
  hatchLayers: number;
  hatchSpacing: number;
  hatchResponse: number;
  hatchAnimTime: number;
  hatchSpeed: number;
  causticsAnimTime: number;
  lavaAnimTime: number;
  marbleAnimTime: number;
  metaballAnimTime: number;
  flowAnimTime: number;
  liquidAnimTime: number;
  emojiAnimTime: number;
  attractorAnimTime: number;
  tilingAnimTime: number;
  waveInterferenceAnimTime: number;
  waveInterferenceSourceCount: number;
  waveInterferenceFrequency: number;
  waveInterferenceSpeed: number;
  meshWireframeAnimTime: number;
  meshWireframeGridSize: number;
  meshWireframeJitter: number;
  meshWireframeLineWidth: number;
  fireworksCount: number;
  fireworksParticleCount: number;
  fireworksTrailFade: number;
  lightningBoltCount: number;
  lightningJitter: number;
  lightningBranchiness: number;
  structuralSeed: number;
  audioBindings: AudioBinding[];
  bassBeatSync: boolean;
  bassMax: number;
  bassMin: number;
  bassMultiplier: number;
  bassSmoothing: number;
  bassThreshold: number;
  bloomIntensity: number;
  bloomRadius: number;
  blurGaussianAmount: number;
  blurMotionAmount: number;
  blurMotionDirection: number;
  blurRadialAmount: number;
  blurType: "radial" | "zoom" | "gaussian" | "motion";
  causticsBrightness: number;
  causticsScale: number;
  causticsSpeed: number;
  chromaticAngle: number;
  chromaticOffset: number;
  chromaticTrailsDecay: number;
  chromaticTrailsOffset: number;
  colorShiftHue: number;
  concentricRingCount: number;
  concentricRingWidth: number;
  helixTightness: number;
  helixTurns: number;
  contrastBeatEnabled: boolean;
  digitalNoiseIntensity: number;
  ditherLevels: number;
  ditherType: "bayer" | "floyd-steinberg" | "star" | "flower" | "hex" | "symbol";
  ditherScale: number;
  oilPaintRadius: number;
  oilPaintLevels: number;
  impastoStrength: number;
  impastoLightAngle: number;
  
  
  
  dadaPanels: number;
  dadaChaos: number;
  duotoneColor1: string;
  duotoneColor2: string;
  duotoneColor3: string;
  duotoneIntensity: number;
  duotoneThreeColor: boolean;
  dustCrackleColor: string;
  dustCrackleIntensity: number;
  dustCrackleLength: number;
  emojiChars: string;
  emojiOffsetX: number;
  emojiRotateSpeed: number;
  emojiSize: number;
  emojiSizeVariation: number;
  fadeDirection: number;
  feedbackDecay: number;
  feedbackRotation: number;
  feedbackZoom: number;
  flowParticleCount: number;
  flowScale: number;
  flowSpeed: number;
  flowThickness: number;
  attractorPointCount: number;
  attractorScale: number;
  attractorSpeed: number;
  attractorDotSize: number;
  attractorTrailFade: number;
  particlesCount: number;
  particlesSpeed: number;
  particlesSize: number;
  particlesTrail: number;
  particlesGravity: number;
  particlesSides: number;
  particlesMode: "drift" | "flow-field" | "marks";
  marksCount: number;
  marksSize: number;
  marksDecay: number;
  tilingSize: number;
  tilingSymmetry: number;
  tilingComplexity: number;
  tilingRotation: number;
  tilingRowOffset: number;
  reactionDiffusionFeed: number;
  reactionDiffusionKill: number;
  reactionDiffusionSpeed: number;
  topographicScale: number;
  topographicBands: number;
  topographicLineWidth: number;
  
  
  
  
  
  
  
  gradientAngle: number;
  gradientColors: ColorRGB[];
  gradientType: GradientType;
  grainIntensity: number;
  grainSize: number;
  gessoWhiteness: number;
  gessoTexture: number;
  gessoResponse: number;
  grainType: "fine" | "medium" | "coarse" | "film";
  gridCellAngleStep: number;
  gridColumns: number;
  gridRotation: number;
  gridRows: number;
  gridShapeSize: number;
  gridSides: number;
  gridVariation: number;
  halftoneCMYK: boolean;
  halftoneMove: boolean;
  halftoneMoveSpeed: number;
  halftoneSize: number;
  halftoneVariation: number;
  hexGridSize: number;
  isAudioEnabled: boolean;
  isAudioReactive: boolean;
  kaleidoscopeRotateSpeed: number;
  kaleidoscopeSegments: number;
  lavaBlobCount: number;
  lavaBlobSize: number;
  lavaSpeed: number;
  lightLeakIntensity: number;
  linesAngle: number;
  linesCount: number;
  linesThickness: number;
  liquidScale: number;
  liquidStrength: number;
  liquifyStrength: number;
  crtIntensity: number;
  crtScanlineSpacing: number;
  marbleOctaves: number;
  marbleSpeed: number;
  marbleTurbulence: number;
  marbleVeinFreq: number;
  masterSensitivity: number;
  metaballCount: number;
  metaballSize: number;
  metaballSpeed: number;
  midsBeatSync: boolean;
  midsMax: number;
  midsMin: number;
  midsMultiplier: number;
  midsSmoothing: number;
  midsThreshold: number;
  mirrorMode: "grid" | "horizontal" | "vertical" | "quad";
  mirrorTileCount: number;
  noiseDirection: number;
  noiseOctaves: number;
  noiseScale: number;
  noiseType: "smooth" | "ridged" | "turbulence";
  noiseWarp: number;
  paletteBeatEnabled: boolean;
  photoBlendMode: "source-over" | "multiply" | "screen" | "overlay";
  photoOpacity: number;
  pinchStrength: number;
  pixelSize: number;
  polygon2Sides: number;
  posterizeLevels: number;
  radialBurstCount: number;
  radialBurstSize: number;
  radialBurstSpread: number;
  radialSizeScale: number;
  resolutionMultiplier: number;
  sepiaIntensity: number;
  shakeBeatEnabled: boolean;
  shapesCount: number;
  shapesSpeed: number;
  shapesSides: number;
  shapesMode: "polygon" | "polar-grid";
  slitScanDirection: "radial" | "horizontal" | "vertical" | "circular";
  slitScanIntensity: number;
  slitScanHistory: number;
  slitScanSpeed: number; huntMode: "smooth" | "snappy"; huntBlur: number; huntPace: number; screenMode: "slow" | "fast"; screenBar: number; screenPump: number; screenVignette: number; lossMode: "tape" | "broadcast"; lossSlip: number; lossStatic: number; pedalMode: "warm" | "cold"; pedalBias: number; pedalGain: number; pedalFeedback: number; frostMode: "frosted" | "milky"; frostBlur: number; frostAmount: number; backdropMode: "glow" | "tint"; backdropTheme: number; backdropAmount: number; splitMode: "bars" | "diagonal"; splitStyle: number; splitSize: number; splitOpacity: number; layerMode: "screen" | "multiply"; layerStyle: number; layerOpacity: number; photoLookPhase: number; photoLookChroma: number; photoLookGlow: number; photoLook: "clean" | "herringbone" | "scanlines" | "tear" | "ghost" | "chroma" | "relief" | "contour" | "goop" | "jelly" | "blobs" | "tracer" | "echo" | "echoquad" | "mosaic" | "mosaicquad"; photoLookAmount: number; photoLookSize: number; vignetteMode: "edge" | "spotlight"; vignetteSpotSize: number; vignetteSpotSpeed: number; rowSlideMode: "rows" | "columns"; rowSlideCount: number; rowSlideSpeed: number; rowSlideStagger: number; tileWallMode: "same" | "mix"; tileWallGrid: number; tileWallGap: number; tileWallSpread: number; glassLensMode: "ball" | "flower"; glassLensSize: number; glassLensPower: number; glassLensDrift: number; trackMode: "brackets" | "rings"; trackThreshold: number; trackCount: number; trackSize: number; shatterMode: "cells" | "shards"; shatterCells: number; shatterScatter: number; shatterPace: number; drosteMode: "spiral" | "flat"; drosteShrink: number; drosteTwist: number; drosteSpeed: number; checkerMode: "cut" | "invert"; checkerSize: number; checkerWarp: number; pointBloomMode: "glow" | "rings"; pointBloomSize: number; pointBloomGlow: number; slatsMode: "slide" | "tilt"; slatsCount: number; slatsShift: number; vanishMode: "floor" | "tunnel"; vanishDepth: number; vanishScroll: number; floorMode: "sharp" | "soft"; floorHorizon: number; floorFade: number; thinFilmMode: "edges" | "full"; thinFilmStrength: number; thinFilmScale: number; heatHaloMode: "glow" | "mirror"; heatHaloSize: number; heatHaloGlow: number; annotateMode: "boxes" | "path" | "guides" | "marks"; annotateCount: number; annotateSize: number; stippleMode: "dust" | "sparks"; captionReveal: "static" | "type" | "fade" | "scroll"; impastoMode: "paint" | "bevel"; impastoFringe: number; bloomMode: "glow" | "streak"; captionText: string; captionSize: number; captionPosition: "top" | "center" | "bottom" | "corner"; captionSpacing: number; captionOpacity: number; scanTearPeriod: number; scanTearAmount: number; scanTearBand: number; smearLength: number; smearDistance: number; smearAngle: number; engraveFloor: number; engraveSpacing: number; engraveAngle: number; quadSize: number; quadDetail: number; beadsSize: number; beadsGloss: number; stippleSize: number; stippleDensity: number; streakAngle: number; streakAmount: number; streakLength: number; streakThreshold: number; streakTint: number; invertStrobe: number; pixelShape: "square" | "diamond" | "hex" | "dot"; chromaticMode: "shift" | "radial"; posterizeMode: "levels" | "palette"; filmMode: "stock" | "burn"; glitchMode: "blocks" | "rows" | "tear" | "slice"; nestedFramesTwist: number; filmBurnAmount: number; filmBurnDust: number; filmBurnScratches: number; filmBurnFlicker: number; filmBurnFlash: number; filmBurnSpeed: number; moshBlock: number; moshSmear: number; moshDrift: number; moshRefresh: number; filmStockLook: "warm" | "cool" | "faded" | "punchy"; filmStockHalation: number; filmStockGrain: number; filmStockRoll: number; glitchBlocksCount: number; glitchBlocksShift: number; glitchBlocksSplit: number; glitchBlocksSpeed: number; tilePuzzleEmpty: "off" | "on"; tilePuzzleCount: number; tilePuzzleShuffle: number; tilePuzzleRotate: number; tilePuzzleGap: number; tilePuzzleSpeed: number; neonStrength: number; neonGlow: number; neonDim: number; polarMode: "tunnel" | "unwrap"; polarRepeat: number; polarTwist: number; polarX: number; polarY: number; polarSpeed: number; crtGlass: number; crtMoire: number; crtDrift: number; crtCurve: number; crtGlow: number; crtBleed: number; crtFlicker: number; vhsBleed: number; vhsNoise: number; vhsTracking: number; vhsDropouts: number; hardBandsSteps: number; hardBandsBlend: number; rowSmearLength: number; rowSmearAmount: number; rowSmearDirection: "horizontal" | "vertical"; rowSmearSpeed: number; nestedFramesCount: number; nestedFramesShrink: number; nestedFramesX: number; nestedFramesY: number; nestedFramesSpeed: number;
  crtSpeed: number;
  ditherSpeed: number;
  dadaSpeed: number;
  asciiSpeed: number;
  
  impastoSpeed: number;
  gridEffectSpeed: number;
  liquidSpeed: number;
  solarizeThreshold: number;
  windmillRotations: number;
  windmillThickness: number;
  windmillTightness: number;
  windmillZoom: number;
  windmillZoomResponse: number;
  windmillMode: "blades" | "helix";
  subBassBeatSync: boolean;
  subBassMultiplier: number;
  submittedAIPrompt: string;
  targetAngle: number;
  targetColors: ColorRGB[];
  targetZoom: number;
  trebleBeatSync: boolean;
  trebleMax: number;
  trebleMin: number;
  trebleMultiplier: number;
  trebleSmoothing: number;
  trebleThreshold: number;
  triangleSize: number;
  triangulateVariation: number;
  truchetSize: number;
  truchetThickness: number;
  truchetSpeed: number;
  truchetVariation: number;
  twistAmount: number;
  vhsGlitchIntensity: number;
  vhsJitterAmount: number;
  vignetteSoftness: number;
  vignetteStrength: number;
  voronoiCellCount: number;
  voronoiDistortion: number;
  voronoiSpeed: number;
  waveDistortionRotation: number;
  waveDistortionStrength: number;
  zoom: number;
  zoomBeatEnabled: boolean;
}

export type SnapshotSetters = {
  [K in keyof SnapshotValues as `set${Capitalize<K & string>}`]: Dispatch<SetStateAction<SnapshotValues[K]>>;
};

export type SnapshotParams = SnapshotValues & SnapshotSetters & {
  photoImageRef: MutableRefObject<HTMLCanvasElement | HTMLImageElement | HTMLVideoElement>;
};

// What buildSnapshot returns and applySnapshot accepts: any subset of the saved values (older presets lack newer fields).
// canvasAspect is the screen shape (width / height) a look was saved on; see utils/canvasScale.ts.
export type Snapshot = Partial<SnapshotValues> & { canvasAspect?: number };

// A snapshot saved with a rating, plus whether audio was driving it.
export type RatedSnapshot = Snapshot & { audioWasActive?: boolean };
