import type { Layers } from '../utils/layers';
import type { EffectAreas } from '../utils/effectAreas';
import type { BlendEffects, BlendGradient } from '../utils/blendLooks';
import type { MutableRefObject } from 'react';
import type { ColorRGB, EffectType, GradientType } from '../constants/gradientEffects';
import type { AudioBinding } from './state/useAudioBindingsState';
import type { RDGLState } from './gradients/drawReactionDiffusionGL';

// Everything InteractiveGradient hands to useCanvasDraw: the live values, refs and setters the draw
// pipeline reads. Generated from the call site's inferred type, then checked against it by tsc.
export interface CanvasDrawParams {
  isMobile: boolean;
  activeEffects: EffectType[];
  addGradientStops: (gradient: CanvasGradient, colors: ColorRGB[], hardEdge?: boolean) => void;
  angleCenterX: number;
  angleCenterY: number;
  angleStartOffset: number;
  angleHardEdge: boolean;
  asciiChars: string;
  asciiColor: boolean;
  asciiSize: number;
  attractorBufferRef: MutableRefObject<HTMLCanvasElement>;
  attractorPointCount: number;
  attractorPointsRef: MutableRefObject<{ x: number; y: number; }[]>;
  particlesBufferRef: MutableRefObject<HTMLCanvasElement>;
  particlesPointsRef: MutableRefObject<{ x: number; y: number; vx: number; vy: number; }[]>;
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
  marksStateRef: MutableRefObject<{ marks: { nx: number; ny: number; level: number; }[]; baseline: number; ambient: number; cooldown: number; index: number; time: number; }>;
  fadeMode: "angle" | "light";
  turrellSpeed: number;
  turrellGlow: number;
  turrellSmoothRef: MutableRefObject<number>;
  
  
  
  
  
  
  hatchLayers: number;
  hatchSpacing: number;
  hatchResponse: number;
  hatchSpeed: number;
  tilingSize: number;
  tilingSymmetry: number;
  tilingComplexity: number;
  tilingRotation: number;
  tilingAnimTime: number;
  tilingRowOffset: number;
  waveInterferenceAnimTime: number;
  waveInterferenceSourceCount: number;
  waveInterferenceFrequency: number;
  waveInterferenceSpeed: number;
  meshWireframeAnimTime: number;
  meshWireframeGridSize: number;
  meshWireframeJitter: number;
  meshWireframeLineWidth: number;
  fireworksBufferRef: MutableRefObject<HTMLCanvasElement>;
  fireworksParticlesRef: MutableRefObject<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; colorIndex: number; }[]>;
  fireworksCount: number;
  fireworksParticleCount: number;
  fireworksTrailFade: number;
  lightningBufferRef: MutableRefObject<HTMLCanvasElement>;
  lightningBoltsRef: MutableRefObject<{ life: number; maxLife: number; x1: number; y1: number; x2: number; y2: number; seed: number; }[]>;
  lightningBoltCount: number;
  lightningJitter: number;
  lightningBranchiness: number;
  attractorScale: number;
  attractorDotSize: number;
  audioMidsLevel: number;
  audioSubBassLevel: number;
  audioTrebleLevel: number;
  audioEnergy: number;
  audioBindings: AudioBinding[];
  musicIntensityRef: MutableRefObject<number>;
  masterSensitivity: number;
  animValuesRef: MutableRefObject<{ voronoiAnimTime: number; auroraAnimTime: number; turrellAnimTime: number; causticsAnimTime: number; lavaAnimTime: number; marbleAnimTime: number; metaballAnimTime: number; flowAnimTime: number; liquidAnimTime: number; emojiAnimTime: number; attractorAnimTime: number; tilingAnimTime: number; hatchAnimTime: number; noiseAnimTime: number; radialAnimTime: number; waveInterferenceAnimTime: number; meshWireframeAnimTime: number; fieldAnimTime: number; fieldSpeedLive: number; liveSpeeds: Record<string, number>; audioSubBassLevel: number; audioMidsLevel: number; audioTrebleLevel: number; audioEnergy: number; gridRotation: number; }>;
  auroraBandCount: number;
  auroraBandHeight: number;
  auroraWaveSpeed: number;
  bassThreshold: number;
  bloomIntensity: number;
  bloomRadius: number;
  blurGaussianAmount: number;
  blurMotionAmount: number;
  blurMotionDirection: number;
  blurRadialAmount: number;
  blurType: "radial" | "gaussian" | "motion" | "zoom";
  canvasRef: MutableRefObject<HTMLCanvasElement>;
  causticsBrightness: number;
  causticsScale: number;
  causticsSpeed: number;
  chromaticAngle: number;
  chromaticOffset: number;
  chromaticTrailsBufferRef: MutableRefObject<HTMLCanvasElement>;
  chromaticTrailsDecay: number;
  chromaticTrailsOffset: number;
  colorShiftHue: number;
  concentricRingCount: number;
  concentricRingWidth: number;
  helixTightness: number;
  helixTurns: number;
  ditherLevels: number;
  ditherType: "bayer" | "floyd-steinberg" | "star" | "flower" | "hex" | "symbol";
  ditherScale: number;
  oilPaintRadius: number;
  oilPaintLevels: number;
  impastoStrength: number;
  impastoLightAngle: number;
  
  
  
  dadaPanels: number;
  dadaChaos: number;
  drawParams: { blendGradient: BlendGradient | null; blendEffects: BlendEffects; effectAreas: EffectAreas; layers: Layers; resolutionMultiplier: number; gradientType: GradientType; activeEffects: EffectType[]; kaleidoscopeSegments: number; kaleidoscopeRotateSpeed: number; twistAmount: number; pixelSize: number; triangleSize: number; triangulateVariation: number; chromaticOffset: number; grainIntensity: number; grainType: "fine" | "medium" | "coarse" | "film"; grainSize: number; gessoWhiteness: number; gessoTexture: number; gessoResponse: number; blurMotionAmount: number; blurGaussianAmount: number; blurRadialAmount: number; blurMotionDirection: number; blurType: "radial" | "gaussian" | "motion" | "zoom"; posterizeLevels: number; halftoneSize: number; halftoneVariation: number; halftoneMove: boolean; halftoneMoveSpeed: number; halftoneCMYK: boolean; bloomIntensity: number; bloomRadius: number; feedbackDecay: number; feedbackZoom: number; feedbackRotation: number; vignetteStrength: number; colorShiftHue: number; pinchStrength: number; hexGridSize: number; linesCount: number; linesAngle: number; linesThickness: number; dustCrackleColor: string; dustCrackleIntensity: number; dustCrackleLength: number; vhsGlitchIntensity: number; vhsJitterAmount: number; waveDistortionStrength: number; crtIntensity: number; crtScanlineSpacing: number; waveDistortionRotation: number; liquifyStrength: number; sepiaIntensity: number; solarizeThreshold: number; lightLeakIntensity: number; duotoneIntensity: number; duotoneColor1: string; duotoneColor2: string; duotoneColor3: string; duotoneThreeColor: boolean; digitalNoiseIntensity: number; gridRotation: number; gridRows: number; gridColumns: number; gridShapeSize: number; gridCellAngleStep: number; gridVariation: number; gridHardEdge: boolean; angleStartOffset: number; angleCenterX: number; angleCenterY: number; angleHardEdge: boolean; windmillTightness: number; windmillRotations: number; windmillThickness: number; windmillZoom: number; windmillZoomResponse: number; windmillMode: "blades" | "helix"; shapesSides: number; shapesCount: number; shapesMode: "polygon" | "polar-grid"; concentricRingWidth: number; concentricRingCount: number; fadeMode: "angle" | "light"; turrellAnimTime: number; turrellSpeed: number; turrellGlow: number; hatchLayers: number; hatchSpacing: number; hatchResponse: number; hatchAnimTime: number; hatchSpeed: number; radialSizeScale: number; radialHardEdge: boolean; radialAnimTime: number; radialSpeed: number; noiseScale: number; noiseOctaves: number; noiseWarp: number; noiseType: "smooth" | "ridged" | "turbulence"; noiseAnimTime: number; noiseSpeed: number; radialBurstCount: number; radialBurstSpread: number; radialBurstSize: number; voronoiCellCount: number; voronoiDistortion: number; voronoiAnimTime: number; helixTurns: number; helixTightness: number; auroraAnimTime: number; auroraBandCount: number; auroraWaveSpeed: number; auroraBandHeight: number; causticsAnimTime: number; causticsBrightness: number; causticsScale: number; lavaAnimTime: number; lavaBlobCount: number; lavaBlobSize: number; lavaSpeed: number; marbleAnimTime: number; marbleVeinFreq: number; marbleTurbulence: number; marbleOctaves: number; noiseDirection: number; ditherType: "bayer" | "floyd-steinberg" | "star" | "flower" | "hex" | "symbol"; ditherLevels: number; ditherScale: number; oilPaintRadius: number; oilPaintLevels: number; impastoStrength: number; impastoLightAngle: number; dadaPanels: number; dadaChaos: number; slitScanIntensity: number; slitScanDirection: "radial" | "horizontal" | "vertical" | "circular"; slitScanHistory: number; slitScanSpeed: number; pixelSortAxis: "across" | "down"; pixelSortTones: "lights" | "darks"; pixelSortReach: number; pixelSortLength: number; pixelSortDrift: number; rainMode: "beads" | "running"; rainAmount: number; rainFog: number; rainSpeed: number; huntMode: "smooth" | "snappy"; huntBlur: number; huntPace: number; screenMode: "slow" | "fast"; screenBar: number; screenPump: number; screenVignette: number; lossMode: "tape" | "broadcast"; lossSlip: number; lossStatic: number; pedalMode: "warm" | "cold"; pedalBias: number; pedalGain: number; pedalFeedback: number; frostMode: "frosted" | "milky"; frostBlur: number; frostAmount: number; backdropMode: "glow" | "tint"; backdropTheme: number; backdropAmount: number; splitMode: "bars" | "diagonal"; splitStyle: number; splitSize: number; splitOpacity: number; layerMode: "screen" | "multiply"; layerStyle: number; layerOpacity: number; photoLookPhase: number; photoLookChroma: number; photoLookGlow: number; photoLook: "clean" | "herringbone" | "scanlines" | "tear" | "ghost" | "chroma" | "relief" | "contour" | "goop" | "jelly" | "blobs" | "tracer" | "echo" | "echoquad" | "mosaic" | "mosaicquad"; photoLookAmount: number; photoLookSize: number; vignetteMode: "edge" | "spotlight"; vignetteSpotSize: number; vignetteSpotSpeed: number; rowSlideMode: "rows" | "columns"; rowSlideCount: number; rowSlideSpeed: number; rowSlideStagger: number; tileWallMode: "same" | "mix"; tileWallGrid: number; tileWallGap: number; tileWallSpread: number; glassLensMode: "ball" | "flower"; glassLensSize: number; glassLensPower: number; glassLensDrift: number; trackMode: "brackets" | "rings"; trackThreshold: number; trackCount: number; trackSize: number; shatterMode: "cells" | "shards"; shatterCells: number; shatterScatter: number; shatterPace: number; drosteMode: "spiral" | "flat"; drosteShrink: number; drosteTwist: number; drosteSpeed: number; checkerMode: "cut" | "invert"; checkerSize: number; checkerWarp: number; pointBloomMode: "glow" | "rings"; pointBloomSize: number; pointBloomGlow: number; slatsMode: "slide" | "tilt"; slatsCount: number; slatsShift: number; vanishMode: "floor" | "tunnel"; vanishDepth: number; vanishScroll: number; floorMode: "sharp" | "soft"; floorHorizon: number; floorFade: number; thinFilmMode: "edges" | "full"; thinFilmStrength: number; thinFilmScale: number; heatHaloMode: "glow" | "mirror"; heatHaloSize: number; heatHaloGlow: number; annotateMode: "boxes" | "path" | "guides" | "marks"; annotateCount: number; annotateSize: number; stippleMode: "dust" | "sparks"; captionReveal: "static" | "type" | "fade" | "scroll"; impastoMode: "paint" | "bevel"; impastoFringe: number; bloomMode: "glow" | "streak"; captionText: string; captionSize: number; captionPosition: "top" | "center" | "bottom" | "corner"; captionSpacing: number; captionOpacity: number; scanTearPeriod: number; scanTearAmount: number; scanTearBand: number; smearLength: number; smearDistance: number; smearAngle: number; engraveFloor: number; engraveSpacing: number; engraveAngle: number; quadSize: number; quadDetail: number; beadsSize: number; beadsGloss: number; stippleSize: number; stippleDensity: number; streakAngle: number; streakAmount: number; streakLength: number; streakThreshold: number; streakTint: number; invertStrobe: number; pixelShape: "square" | "diamond" | "hex" | "dot"; chromaticMode: "shift" | "radial"; posterizeMode: "levels" | "palette"; filmMode: "stock" | "burn"; glitchMode: "blocks" | "rows" | "tear" | "slice"; nestedFramesTwist: number; filmBurnAmount: number; filmBurnDust: number; filmBurnScratches: number; filmBurnFlicker: number; filmBurnFlash: number; filmBurnSpeed: number; moshBlock: number; moshSmear: number; moshDrift: number; moshRefresh: number; filmStockLook: "warm" | "cool" | "faded" | "punchy"; filmStockHalation: number; filmStockGrain: number; filmStockRoll: number; glitchBlocksCount: number; glitchBlocksShift: number; glitchBlocksSplit: number; glitchBlocksSpeed: number; tilePuzzleEmpty: "off" | "on"; tilePuzzleCount: number; tilePuzzleShuffle: number; tilePuzzleRotate: number; tilePuzzleGap: number; tilePuzzleSpeed: number; neonStrength: number; neonGlow: number; neonDim: number; polarMode: "tunnel" | "unwrap"; polarRepeat: number; polarTwist: number; polarX: number; polarY: number; polarSpeed: number; crtGlass: number; crtMoire: number; crtDrift: number; crtCurve: number; crtGlow: number; crtBleed: number; crtFlicker: number; vhsBleed: number; vhsNoise: number; vhsTracking: number; vhsDropouts: number; hardBandsSteps: number; hardBandsBlend: number; rowSmearLength: number; rowSmearAmount: number; rowSmearDirection: "horizontal" | "vertical"; rowSmearSpeed: number; nestedFramesCount: number; nestedFramesShrink: number; nestedFramesX: number; nestedFramesY: number; nestedFramesSpeed: number; crtSpeed: number; ditherSpeed: number; dadaSpeed: number; asciiSpeed: number; impastoSpeed: number; gridEffectSpeed: number; liquidSpeed: number; auraGlowCount: number; auraGlowSpeed: number; auraGlowOpacity: number; addGradientStops: (gradient: CanvasGradient, colors: ColorRGB[], hardEdge?: boolean) => void; isAudioEnabled: boolean; isAudioReactive: boolean; audioSubBassLevel: number; audioMidsLevel: number; audioTrebleLevel: number; audioEnergy: number; audioBindings: AudioBinding[]; fieldContrast: number; paletteMode: "linear" | "banded" | "cyclic"; fieldScale: number; fieldSpeed: number; fieldShapeA: number; fieldShapeB: number; fieldShapeC: number; fieldSwirl: number; paletteStops: number[]; paletteBias: number; paletteSharp: number; audioHueDrift: number; paletteBands: number; invertAmount: number; attractorTrailFade: number; structuralSeed: number; depthLayerEnabled: boolean; depthLayerStrength: number; waveInterferenceAnimTime: number; waveInterferenceSourceCount: number; waveInterferenceFrequency: number; waveInterferenceSpeed: number; meshWireframeAnimTime: number; meshWireframeGridSize: number; meshWireframeJitter: number; meshWireframeLineWidth: number; };
  auraGlowCount: number;
  auraGlowSpeed: number;
  auraGlowOpacity: number;
  fieldContrast: number;
  paletteMode: "linear" | "banded" | "cyclic";
  fieldScale: number;
  fieldSpeed: number;
  fieldShapeA: number;
  fieldShapeB: number; fieldShapeC: number;
  fieldSwirl: number;
  paletteStops: number[];
  paletteBias: number;
  paletteSharp: number;
  audioHueDrift: number;
  paletteBands: number;
  invertAmount: number;
  attractorTrailFade: number;
  structuralSeed: number;
  depthLayerEnabled: boolean;
  blendGradient: BlendGradient | null;
  blendEffects: BlendEffects;
  layers: Layers;
  effectAreas: EffectAreas;
  depthLayerStrength: number;
  drawParamsDirtyRef: MutableRefObject<boolean>;
  drawRef: MutableRefObject<() => void>;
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
  emojiSize: number;
  emojiSizeVariation: number;
  fadeDirection: number;
  feedbackBufferRef: MutableRefObject<HTMLCanvasElement>;
  feedbackDecay: number;
  feedbackRotation: number;
  feedbackZoom: number;
  flowBufferRef: MutableRefObject<HTMLCanvasElement>;
  flowParticleCount: number;
  flowParticlesRef: MutableRefObject<{ x: number; y: number; }[]>;
  flowScale: number;
  flowThickness: number;
  
  
  
  
  
  
  
  gradientAngle: number;
  gradientAngleRef: MutableRefObject<number>;
  gradientColors: ColorRGB[];
  gradientColorsRef: MutableRefObject<ColorRGB[]>;
  gradientType: GradientType;
  grainIntensity: number;
  grainType: "fine" | "medium" | "coarse" | "film";
  grainSize: number;
  gessoWhiteness: number;
  gessoTexture: number;
  gessoResponse: number;
  gridCellAngleStep: number;
  gridColumns: number;
  gridRotation: number;
  gridRows: number;
  gridHardEdge: boolean;
  gridShapeSize: number;
  gridSides: number;
  gridVariation: number;
  halftoneCMYK: boolean;
  halftoneMove: boolean;
  halftoneSize: number;
  halftoneTimeRef: MutableRefObject<number>;
  halftoneVariation: number;
  isAudioEnabled: boolean;
  isAudioReactive: boolean;
  isAutoModeRef: MutableRefObject<boolean>;
  isVCRPlayingRef: MutableRefObject<boolean>;
  kaleidoAngleRef: MutableRefObject<number>;
  kaleidoscopeRotateSpeed: number;
  kaleidoscopeSegments: number;
  lavaBlobCount: number;
  lavaBlobSize: number;
  lavaSpeed: number;
  liquidScale: number;
  liquidStrength: number;
  crtIntensity: number;
  crtScanlineSpacing: number;
  marbleOctaves: number;
  marbleSpeed: number;
  marbleTurbulence: number;
  marbleVeinFreq: number;
  metaballCount: number;
  metaballSize: number;
  mirrorMode: "grid" | "horizontal" | "vertical" | "quad";
  mirrorTileCount: number;
  noiseDirection: number;
  noiseOctaves: number;
  noiseScale: number;
  noiseSpeed: number;
  attractorSpeed: number;
  emojiRotateSpeed: number;
  flowSpeed: number;
  metaballSpeed: number;
  noiseType: "smooth" | "ridged" | "turbulence";
  noiseWarp: number;
  photoBlendMode: "source-over" | "multiply" | "screen" | "overlay";
  photoImageRef: MutableRefObject<HTMLCanvasElement | HTMLImageElement | HTMLVideoElement>;
  photoOpacity: number;
  pixelSize: number;
  polygon2Sides: number;
  posterizeLevels: number;
  radialBurstCount: number;
  radialBurstSize: number;
  radialBurstSpread: number;
  radialSizeScale: number;
  radialHardEdge: boolean;
  radialSpeed: number;
  reactionDiffusionFeed: number;
  reactionDiffusionGridRef: MutableRefObject<{ u: Float32Array<ArrayBufferLike>; v: Float32Array<ArrayBufferLike>; u2: Float32Array<ArrayBufferLike>; v2: Float32Array<ArrayBufferLike>; canvas: HTMLCanvasElement; time: number; gl?: RDGLState; }>;
  reactionDiffusionKill: number;
  reactionDiffusionSpeed: number;
  resolutionMultiplier: number;
  shapesCount: number;
  shapesSpeed: number;
  shapesSides: number;
  shapesMode: "polygon" | "polar-grid";
  slitScanBufferRef: MutableRefObject<ImageData[]>;
  slitScanDirection: "radial" | "horizontal" | "vertical" | "circular";
  slitScanIntensity: number;
  slitScanHistory: number; slitScanSpeed: number; pixelSortAxis: "across" | "down"; pixelSortTones: "lights" | "darks"; pixelSortReach: number; pixelSortLength: number; pixelSortDrift: number; rainMode: "beads" | "running"; rainAmount: number; rainFog: number; rainSpeed: number; huntMode: "smooth" | "snappy"; huntBlur: number; huntPace: number; screenMode: "slow" | "fast"; screenBar: number; screenPump: number; screenVignette: number; lossMode: "tape" | "broadcast"; lossSlip: number; lossStatic: number; pedalMode: "warm" | "cold"; pedalBias: number; pedalGain: number; pedalFeedback: number; frostMode: "frosted" | "milky"; frostBlur: number; frostAmount: number; backdropMode: "glow" | "tint"; backdropTheme: number; backdropAmount: number; splitMode: "bars" | "diagonal"; splitStyle: number; splitSize: number; splitOpacity: number; layerMode: "screen" | "multiply"; layerStyle: number; layerOpacity: number; photoLookPhase: number; photoLookChroma: number; photoLookGlow: number; photoLook: "clean" | "herringbone" | "scanlines" | "tear" | "ghost" | "chroma" | "relief" | "contour" | "goop" | "jelly" | "blobs" | "tracer" | "echo" | "echoquad" | "mosaic" | "mosaicquad"; photoLookAmount: number; photoLookSize: number; vignetteMode: "edge" | "spotlight"; vignetteSpotSize: number; vignetteSpotSpeed: number; rowSlideMode: "rows" | "columns"; rowSlideCount: number; rowSlideSpeed: number; rowSlideStagger: number; tileWallMode: "same" | "mix"; tileWallGrid: number; tileWallGap: number; tileWallSpread: number; glassLensMode: "ball" | "flower"; glassLensSize: number; glassLensPower: number; glassLensDrift: number; trackMode: "brackets" | "rings"; trackThreshold: number; trackCount: number; trackSize: number; shatterMode: "cells" | "shards"; shatterCells: number; shatterScatter: number; shatterPace: number; drosteMode: "spiral" | "flat"; drosteShrink: number; drosteTwist: number; drosteSpeed: number; checkerMode: "cut" | "invert"; checkerSize: number; checkerWarp: number; pointBloomMode: "glow" | "rings"; pointBloomSize: number; pointBloomGlow: number; slatsMode: "slide" | "tilt"; slatsCount: number; slatsShift: number; vanishMode: "floor" | "tunnel"; vanishDepth: number; vanishScroll: number; floorMode: "sharp" | "soft"; floorHorizon: number; floorFade: number; thinFilmMode: "edges" | "full"; thinFilmStrength: number; thinFilmScale: number; heatHaloMode: "glow" | "mirror"; heatHaloSize: number; heatHaloGlow: number; annotateMode: "boxes" | "path" | "guides" | "marks"; annotateCount: number; annotateSize: number; stippleMode: "dust" | "sparks"; captionReveal: "static" | "type" | "fade" | "scroll"; impastoMode: "paint" | "bevel"; impastoFringe: number; bloomMode: "glow" | "streak"; captionText: string; captionSize: number; captionPosition: "top" | "center" | "bottom" | "corner"; captionSpacing: number; captionOpacity: number; scanTearPeriod: number; scanTearAmount: number; scanTearBand: number; smearLength: number; smearDistance: number; smearAngle: number; engraveFloor: number; engraveSpacing: number; engraveAngle: number; quadSize: number; quadDetail: number; beadsSize: number; beadsGloss: number; stippleSize: number; stippleDensity: number; streakAngle: number; streakAmount: number; streakLength: number; streakThreshold: number; streakTint: number; invertStrobe: number; pixelShape: "square" | "diamond" | "hex" | "dot"; chromaticMode: "shift" | "radial"; posterizeMode: "levels" | "palette"; filmMode: "stock" | "burn"; glitchMode: "blocks" | "rows" | "tear" | "slice"; nestedFramesTwist: number; filmBurnAmount: number; filmBurnDust: number; filmBurnScratches: number; filmBurnFlicker: number; filmBurnFlash: number; filmBurnSpeed: number; moshBlock: number; moshSmear: number; moshDrift: number; moshRefresh: number; filmStockLook: "warm" | "cool" | "faded" | "punchy"; filmStockHalation: number; filmStockGrain: number; filmStockRoll: number; glitchBlocksCount: number; glitchBlocksShift: number; glitchBlocksSplit: number; glitchBlocksSpeed: number; tilePuzzleEmpty: "off" | "on"; tilePuzzleCount: number; tilePuzzleShuffle: number; tilePuzzleRotate: number; tilePuzzleGap: number; tilePuzzleSpeed: number; neonStrength: number; neonGlow: number; neonDim: number; polarMode: "tunnel" | "unwrap"; polarRepeat: number; polarTwist: number; polarX: number; polarY: number; polarSpeed: number; crtGlass: number; crtMoire: number; crtDrift: number; crtCurve: number; crtGlow: number; crtBleed: number; crtFlicker: number; vhsBleed: number; vhsNoise: number; vhsTracking: number; vhsDropouts: number; hardBandsSteps: number; hardBandsBlend: number; rowSmearLength: number; rowSmearAmount: number; rowSmearDirection: "horizontal" | "vertical"; rowSmearSpeed: number; nestedFramesCount: number; nestedFramesShrink: number; nestedFramesX: number; nestedFramesY: number; nestedFramesSpeed: number;
  crtSpeed: number;
  ditherSpeed: number;
  dadaSpeed: number;
  asciiSpeed: number;
  
  impastoSpeed: number;
  gridEffectSpeed: number;
  liquidSpeed: number;
  halftoneMoveSpeed: number;
  windmillRotations: number;
  windmillThickness: number;
  windmillTightness: number;
  windmillZoom: number;
  windmillZoomResponse: number;
  windmillMode: "blades" | "helix";
  triangleSize: number;
  triangulateVariation: number;
  topographicBands: number;
  topographicLineWidth: number;
  topographicScale: number;
  juliaReal: number;
  juliaImaginary: number;
  juliaZoom: number;
  juliaIterations: number;
  juliaSpeed: number;
  juliaCanvasRef: MutableRefObject<HTMLCanvasElement>;
  truchetSize: number;
  truchetThickness: number;
  truchetSpeed: number;
  truchetVariation: number;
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
  zoomRef: MutableRefObject<number>;
}

// Values added per frame on top of CanvasDrawParams, plus the cached radial geometry the Radial gradient writes back.
export interface DrawFrame {
  ctx: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;
  fieldAnimTime: number; auroraAnimTime: number; turrellAnimTime: number; causticsAnimTime: number; lavaAnimTime: number;
  marbleAnimTime: number; metaballAnimTime: number; flowAnimTime: number; attractorAnimTime: number; liquidAnimTime: number;
  emojiAnimTime: number; hatchAnimTime: number; noiseAnimTime: number; radialAnimTime: number; voronoiAnimTime: number; 
  centerX: number; centerY: number; maxRadius: number; fitRadius: number;
  angleRad: number; cosAngle: number; sinAngle: number;
  displayWidth: number; displayHeight: number;
  putScaledImageData: (imgData: ImageData, dx?: number, dy?: number) => void;
  getDisplayImageData: () => ImageData;
  putLowResImageData: (imgData: ImageData) => void;
  radialGeometry?: { cx: number; cy: number; radius: number };
}

// What every gradient and effect draw function receives.
export type DrawCtx = CanvasDrawParams & DrawFrame;

// A draw context plus what buildEffectCtx adds for one effect in the stack.
export interface EffectFrame {
  effectType: string;
  index: number;
  isFirstEffect: boolean;
  audioModulation: number;
  imageData: ImageData | null;
}
// Effects don't get the clocks only gradients use (the effect context is built without them).
export type EffectCtx = Omit<DrawCtx, 'fieldAnimTime' | 'turrellAnimTime' | 'hatchAnimTime' | 'noiseAnimTime' | 'radialAnimTime'> & EffectFrame;
