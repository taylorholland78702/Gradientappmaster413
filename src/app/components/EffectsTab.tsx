import { PedalKnobs } from './PedalKnobs';
import { LookStrip } from './LookStrip';
import { isCameraSupported } from '../utils/cameraSource';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Image, Shuffle, TextT } from '@phosphor-icons/react';
import { type EffectType } from '../constants/gradientEffects';
import { costOf, totalCost, MULTI_FX_COST_BUDGET } from '../constants/effectCost';
import { EFFECTS_UI_LIST, EFFECT_LABELS } from '../constants/effectRegistry';
import { EffectSection, EffectOrderCtx } from './EffectSection';
import { EffectAreaCtx } from './EffectAreaRow';
import type { EffectAreas } from '../utils/effectAreas';
import { moveItem } from '../utils/moveItem';
import { EMOJI_PICKER_CATEGORIES, isEmojiRenderable, pickRandomEmojiSet } from '../constants/emojiPicker';
import { SliderRow } from './SliderRow';
import { PicturePicker, type PictureSheet } from './PicturePicker';
import effectPictures from '../../assets/effect-pictures.webp';
import { EFFECT_GROUPS, PICTURE_COLUMNS, PICTURE_ORDER } from '../constants/effectGroups';
import { AngleDial } from './AngleDial';
import type { EffectSpeedKey, EffectSpeeds } from '../constants/effectSpeeds';
import { decayToPosition, positionToDecay } from '../utils/trailScale';
import { StepperRow } from './StepperRow';
import { HueStrip } from './HueStrip';
import { PointPad } from './PointPad';
import { Switch } from './Switch';
import { choice, TabGrid } from './choice';
import { PIXEL_SORT_LOOKS, RAIN_LOOKS, VHS_LOOKS, CRT_LOOKS, STREAK_LOOKS, STIPPLE_LOOKS, HUNT_LOOKS, SCREEN_LOOKS, SIGNAL_LOSS_LOOKS, PEDAL_LOOKS, FROST_LOOKS, BACKDROP_LOOKS, LAYER_SPLIT_LOOKS, LAYER_LOOKS, ROW_SLIDE_LOOKS, TILE_WALL_LOOKS, GLASS_LENS_LOOKS, TRACK_LOOKS, SHATTER_LOOKS, DROSTE_LOOKS, CHECKER_WARP_LOOKS, POINT_BLOOM_LOOKS, SLATS_LOOKS, VANISH_LOOKS, FLOOR_LOOKS, THIN_FILM_LOOKS, HEAT_HALO_LOOKS, ANNOTATE_LOOKS, BEADS_LOOKS, QUAD_MOSAIC_LOOKS, ENGRAVE_LOOKS, SMEAR_LOOKS, SCAN_TEAR_LOOKS, BEVEL_LOOKS } from '../constants/effectLooks';

const EFFECT_SHEET: PictureSheet = { url: effectPictures, columns: PICTURE_COLUMNS, order: PICTURE_ORDER };

export interface EffectsTabProps {
  isMobile: boolean;
  /** Phones: the pinned area under the panel title that the active effect's settings are shown in. */
  settingsSlot?: HTMLElement | null;
  /** Phones: the left of the panel's title bar, for Shuffle and Multi. */
  headerSlot?: HTMLElement | null;
  /** Phones: the panel is at full height, so the pictures are a grid; upright, that leaves no room for the settings. */
  isPickerFull?: boolean;
  isSettingsHidden?: boolean;
  onAdjust?: () => void;
  activeEffects: EffectType[];
  setActiveEffects: (v: EffectType[]) => void;
  effectAreas: EffectAreas;
  setEffectAreas: (v: EffectAreas) => void;
  paintArea: (effect: string) => void;
  showBreakdown: () => void;
  gradientColors: { r: number; g: number; b: number }[];
  isMultiFxMode: boolean; setIsMultiFxMode: (v: boolean) => void;
  collapsedEffects: Set<string>;
  toggleEffectCollapsed: (id: string) => void;
  randomizeEffects: () => void;

  // Kaleidoscope
  kaleidoscopeSegments: number; setKaleidoscopeSegments: (v: number) => void;
  kaleidoscopeRotateSpeed: number; setKaleidoscopeRotateSpeed: (v: number) => void;
  // ASCII
  asciiSize: number; setAsciiSize: (v: number) => void;
  asciiChars: string; setAsciiChars: (v: string) => void;
  asciiColor: boolean; setAsciiColor: (v: boolean) => void;
  // Emoji
  emojiChars: string; setEmojiChars: React.Dispatch<React.SetStateAction<string>>;
  emojiSize: number; setEmojiSize: (v: number) => void;
  emojiRotateSpeed: number; setEmojiRotateSpeed: (v: number) => void;
  emojiSizeVariation: number; setEmojiSizeVariation: (v: number) => void;
  emojiOffsetX: number; setEmojiOffsetX: (v: number) => void;
  isEmojiPickerOpen: boolean; setIsEmojiPickerOpen: (v: boolean) => void;
  emojiPickerSearch: string; setEmojiPickerSearch: (v: string) => void;
  // Liquid
  liquidStrength: number; setLiquidStrength: (v: number) => void;
  liquidScale: number; setLiquidScale: (v: number) => void;
  // Displace
  // CRT
  crtIntensity: number; setCrtIntensity: (v: number) => void;
  crtScanlineSpacing: number; setCrtScanlineSpacing: (v: number) => void;
  // Photo
  handlePhotoFileClick: () => void;
  photoFileName: string;
  getPhotoSource: () => CanvasImageSource | null;
  cameraFacing: 'user' | 'environment' | null;
  startCameraSource: (facing: 'user' | 'environment') => void;
  stopCameraSource: () => void;
  photoBlendMode: 'source-over' | 'multiply' | 'screen' | 'overlay'; setPhotoBlendMode: (v: 'source-over' | 'multiply' | 'screen' | 'overlay') => void;
  photoOpacity: number; setPhotoOpacity: (v: number) => void;
  // Chromatic Trails
  chromaticTrailsDecay: number; setChromaticTrailsDecay: (v: number) => void;
  chromaticTrailsOffset: number; setChromaticTrailsOffset: (v: number) => void;
  // Pixelate
  pixelSize: number; setPixelSize: (v: number) => void;
  // Triangulate
  triangleSize: number; setTriangleSize: (v: number) => void;
  triangulateVariation: number; setTriangulateVariation: (v: number) => void;
  // Chromatic
  chromaticOffset: number; setChromaticOffset: (v: number) => void;
  chromaticAngle: number; setChromaticAngle: (v: number) => void;
  // Bloom
  bloomIntensity: number; setBloomIntensity: (v: number) => void;
  bloomRadius: number; setBloomRadius: (v: number) => void;
  // Feedback
  feedbackDecay: number; setFeedbackDecay: (v: number) => void;
  feedbackZoom: number; setFeedbackZoom: (v: number) => void;
  feedbackRotation: number; setFeedbackRotation: (v: number) => void;
  // Mirror
  mirrorMode: 'horizontal' | 'vertical' | 'grid' | 'quad'; setMirrorMode: (v: 'horizontal' | 'vertical' | 'grid' | 'quad') => void;
  mirrorTileCount: number; setMirrorTileCount: (v: number) => void;
  // Vignette
  vignetteStrength: number; setVignetteStrength: (v: number) => void;
  vignetteSoftness: number; setVignetteSoftness: (v: number) => void;
  // Scanlines
  // Shift
  colorShiftHue: number; setColorShiftHue: (v: number) => void;
  // Grain
  grainIntensity: number; setGrainIntensity: (v: number) => void;
  grainSize: number; setGrainSize: (v: number) => void;
  grainType: 'fine' | 'medium' | 'coarse' | 'film'; setGrainType: (v: 'fine' | 'medium' | 'coarse' | 'film') => void;
  // Gesso
  gessoWhiteness: number; setGessoWhiteness: (v: number) => void;
  gessoTexture: number; setGessoTexture: (v: number) => void;
  gessoResponse: number; setGessoResponse: (v: number) => void;
  // Blur
  blurType: 'gaussian' | 'motion' | 'radial' | 'zoom'; setBlurType: (v: 'gaussian' | 'motion' | 'radial' | 'zoom') => void;
  blurGaussianAmount: number; setBlurGaussianAmount: (v: number) => void;
  blurMotionAmount: number; setBlurMotionAmount: (v: number) => void;
  blurMotionDirection: number; setBlurMotionDirection: (v: number) => void;
  blurRadialAmount: number; setBlurRadialAmount: (v: number) => void;
  // Posterize
  posterizeLevels: number; setPosterizeLevels: (v: number) => void;
  // Halftone
  halftoneSize: number; setHalftoneSize: (v: number) => void;
  halftoneCMYK: boolean; setHalftoneCMYK: (v: boolean) => void;
  effectSpeeds: EffectSpeeds; setEffectSpeed: (key: EffectSpeedKey, v: number) => void;
  halftoneMove: boolean; setHalftoneMove: (v: boolean) => void;
  halftoneMoveSpeed: number; setHalftoneMoveSpeed: (v: number) => void;
  gridEffectSpeed: number; setGridEffectSpeed: (v: number) => void;
  liquidSpeed: number; setLiquidSpeed: (v: number) => void;
  halftoneVariation: number; setHalftoneVariation: (v: number) => void;
  // Invert
  // Duotone
  duotoneColor1: string; setDuotoneColor1: (v: string) => void;
  duotoneColor2: string; setDuotoneColor2: (v: string) => void;
  duotoneColor3: string; setDuotoneColor3: (v: string) => void;
  duotoneThreeColor: boolean; setDuotoneThreeColor: (v: boolean) => void;
  duotoneIntensity: number; setDuotoneIntensity: (v: number) => void;
  // Grid (effect)
  gridRows: number; setGridRows: (v: number) => void;
  gridColumns: number; setGridColumns: (v: number) => void;
  gridSides: number; setGridSides: (v: number) => void;
  gridShapeSize: number; setGridShapeSize: (v: number) => void;
  gridVariation: number; setGridVariation: (v: number) => void;
  gridRotationDirection: 'none' | 'clockwise' | 'counterclockwise' | 'sway'; setGridRotationDirection: (v: 'none' | 'clockwise' | 'counterclockwise' | 'sway') => void;
  // VHS
  vhsGlitchIntensity: number; setVhsGlitchIntensity: (v: number) => void;
  vhsJitterAmount: number; setVhsJitterAmount: (v: number) => void;
  dustCrackleIntensity: number; setDustCrackleIntensity: (v: number) => void;
  dustCrackleLength: number; setDustCrackleLength: (v: number) => void;
  dustCrackleColor: string; setDustCrackleColor: (v: string) => void;
  // Wave
  waveDistortionStrength: number; setWaveDistortionStrength: (v: number) => void;
  waveDistortionRotation: number; setWaveDistortionRotation: (v: number) => void;
  // Slit-Scan
  slitScanIntensity: number; setSlitScanIntensity: (v: number) => void;
  slitScanHistory: number; setSlitScanHistory: (v: number) => void;
  slitScanSpeed: number; setSlitScanSpeed: (v: number) => void;
  pixelSortAxis: "across" | "down"; setPixelSortAxis: (v: "across" | "down") => void;
  pixelSortTones: "lights" | "darks"; setPixelSortTones: (v: "lights" | "darks") => void;
  pixelSortReach: number; setPixelSortReach: (v: number) => void;
  pixelSortLength: number; setPixelSortLength: (v: number) => void;
  pixelSortDrift: number; setPixelSortDrift: (v: number) => void;
  rainMode: "beads" | "running"; setRainMode: (v: "beads" | "running") => void;
  rainAmount: number; setRainAmount: (v: number) => void;
  rainFog: number; setRainFog: (v: number) => void;
  rainSpeed: number; setRainSpeed: (v: number) => void;
  huntMode: "smooth" | "snappy"; setHuntMode: (v: "smooth" | "snappy") => void;
  huntBlur: number; setHuntBlur: (v: number) => void;
  huntPace: number; setHuntPace: (v: number) => void;
  screenMode: "slow" | "fast"; setScreenMode: (v: "slow" | "fast") => void;
  screenBar: number; setScreenBar: (v: number) => void;
  screenPump: number; setScreenPump: (v: number) => void;
  screenVignette: number; setScreenVignette: (v: number) => void;
  lossMode: "tape" | "broadcast"; setLossMode: (v: "tape" | "broadcast") => void;
  lossSlip: number; setLossSlip: (v: number) => void;
  lossStatic: number; setLossStatic: (v: number) => void;
  pedalMode: "warm" | "cold"; setPedalMode: (v: "warm" | "cold") => void;
  pedalBias: number; setPedalBias: (v: number) => void;
  pedalGain: number; setPedalGain: (v: number) => void;
  pedalFeedback: number; setPedalFeedback: (v: number) => void;
  frostMode: "frosted" | "milky"; setFrostMode: (v: "frosted" | "milky") => void;
  frostBlur: number; setFrostBlur: (v: number) => void;
  frostAmount: number; setFrostAmount: (v: number) => void;
  backdropMode: "glow" | "tint"; setBackdropMode: (v: "glow" | "tint") => void;
  backdropTheme: number; setBackdropTheme: (v: number) => void;
  backdropAmount: number; setBackdropAmount: (v: number) => void;
  splitMode: "bars" | "diagonal"; setSplitMode: (v: "bars" | "diagonal") => void;
  splitStyle: number; setSplitStyle: (v: number) => void;
  splitSize: number; setSplitSize: (v: number) => void;
  splitOpacity: number; setSplitOpacity: (v: number) => void;
  layerMode: "screen" | "multiply"; setLayerMode: (v: "screen" | "multiply") => void;
  layerStyle: number; setLayerStyle: (v: number) => void;
  layerOpacity: number; setLayerOpacity: (v: number) => void;
  photoLookPhase: number; setPhotoLookPhase: (v: number) => void;
  photoLookChroma: number; setPhotoLookChroma: (v: number) => void;
  photoLookGlow: number; setPhotoLookGlow: (v: number) => void;
  photoLook: "clean" | "herringbone" | "scanlines" | "tear" | "ghost" | "chroma" | "relief" | "contour" | "goop" | "jelly" | "blobs" | "tracer" | "echo" | "echoquad" | "mosaic" | "mosaicquad"; setPhotoLook: (v: "clean" | "herringbone" | "scanlines" | "tear" | "ghost" | "chroma" | "relief" | "contour" | "goop" | "jelly" | "blobs" | "tracer" | "echo" | "echoquad" | "mosaic" | "mosaicquad") => void;
  photoLookAmount: number; setPhotoLookAmount: (v: number) => void;
  photoLookSize: number; setPhotoLookSize: (v: number) => void;
  vignetteMode: "edge" | "spotlight"; setVignetteMode: (v: "edge" | "spotlight") => void;
  vignetteSpotSize: number; setVignetteSpotSize: (v: number) => void;
  vignetteSpotSpeed: number; setVignetteSpotSpeed: (v: number) => void;
  rowSlideMode: "rows" | "columns"; setRowSlideMode: (v: "rows" | "columns") => void;
  rowSlideCount: number; setRowSlideCount: (v: number) => void;
  rowSlideSpeed: number; setRowSlideSpeed: (v: number) => void;
  rowSlideStagger: number; setRowSlideStagger: (v: number) => void;
  tileWallMode: "same" | "mix"; setTileWallMode: (v: "same" | "mix") => void;
  tileWallGrid: number; setTileWallGrid: (v: number) => void;
  tileWallGap: number; setTileWallGap: (v: number) => void;
  tileWallSpread: number; setTileWallSpread: (v: number) => void;
  glassLensMode: "ball" | "flower"; setGlassLensMode: (v: "ball" | "flower") => void;
  glassLensSize: number; setGlassLensSize: (v: number) => void;
  glassLensPower: number; setGlassLensPower: (v: number) => void;
  glassLensDrift: number; setGlassLensDrift: (v: number) => void;
  trackMode: "brackets" | "rings"; setTrackMode: (v: "brackets" | "rings") => void;
  trackThreshold: number; setTrackThreshold: (v: number) => void;
  trackCount: number; setTrackCount: (v: number) => void;
  trackSize: number; setTrackSize: (v: number) => void;
  shatterMode: "cells" | "shards"; setShatterMode: (v: "cells" | "shards") => void;
  shatterCells: number; setShatterCells: (v: number) => void;
  shatterScatter: number; setShatterScatter: (v: number) => void;
  shatterPace: number; setShatterPace: (v: number) => void;
  drosteMode: "spiral" | "flat"; setDrosteMode: (v: "spiral" | "flat") => void;
  drosteShrink: number; setDrosteShrink: (v: number) => void;
  drosteTwist: number; setDrosteTwist: (v: number) => void;
  drosteSpeed: number; setDrosteSpeed: (v: number) => void;
  checkerMode: "cut" | "invert"; setCheckerMode: (v: "cut" | "invert") => void;
  checkerSize: number; setCheckerSize: (v: number) => void;
  checkerWarp: number; setCheckerWarp: (v: number) => void;
  pointBloomMode: "glow" | "rings"; setPointBloomMode: (v: "glow" | "rings") => void;
  pointBloomSize: number; setPointBloomSize: (v: number) => void;
  pointBloomGlow: number; setPointBloomGlow: (v: number) => void;
  slatsMode: "slide" | "tilt"; setSlatsMode: (v: "slide" | "tilt") => void;
  slatsCount: number; setSlatsCount: (v: number) => void;
  slatsShift: number; setSlatsShift: (v: number) => void;
  vanishMode: "floor" | "tunnel"; setVanishMode: (v: "floor" | "tunnel") => void;
  vanishDepth: number; setVanishDepth: (v: number) => void;
  vanishScroll: number; setVanishScroll: (v: number) => void;
  floorMode: "sharp" | "soft"; setFloorMode: (v: "sharp" | "soft") => void;
  floorHorizon: number; setFloorHorizon: (v: number) => void;
  floorFade: number; setFloorFade: (v: number) => void;
  thinFilmMode: "edges" | "full"; setThinFilmMode: (v: "edges" | "full") => void;
  thinFilmStrength: number; setThinFilmStrength: (v: number) => void;
  thinFilmScale: number; setThinFilmScale: (v: number) => void;
  heatHaloMode: "glow" | "mirror"; setHeatHaloMode: (v: "glow" | "mirror") => void;
  heatHaloSize: number; setHeatHaloSize: (v: number) => void;
  heatHaloGlow: number; setHeatHaloGlow: (v: number) => void;
  annotateMode: "boxes" | "path" | "guides" | "marks"; setAnnotateMode: (v: "boxes" | "path" | "guides" | "marks") => void;
  annotateCount: number; setAnnotateCount: (v: number) => void;
  annotateSize: number; setAnnotateSize: (v: number) => void;
  stippleMode: "dust" | "sparks"; setStippleMode: (v: "dust" | "sparks") => void;
  captionReveal: "static" | "type" | "fade" | "scroll"; setCaptionReveal: (v: "static" | "type" | "fade" | "scroll") => void;
  impastoMode: "paint" | "bevel"; setImpastoMode: (v: "paint" | "bevel") => void;
  impastoFringe: number; setImpastoFringe: (v: number) => void;
  bloomMode: "glow" | "streak"; setBloomMode: (v: "glow" | "streak") => void;
  captionText: string; setCaptionText: (v: string) => void;
  captionSize: number; setCaptionSize: (v: number) => void;
  captionPosition: "top" | "center" | "bottom" | "corner"; setCaptionPosition: (v: "top" | "center" | "bottom" | "corner") => void;
  captionSpacing: number; setCaptionSpacing: (v: number) => void;
  captionOpacity: number; setCaptionOpacity: (v: number) => void;
  scanTearPeriod: number; setScanTearPeriod: (v: number) => void;
  scanTearAmount: number; setScanTearAmount: (v: number) => void;
  scanTearBand: number; setScanTearBand: (v: number) => void;
  smearLength: number; setSmearLength: (v: number) => void;
  smearDistance: number; setSmearDistance: (v: number) => void;
  smearAngle: number; setSmearAngle: (v: number) => void;
  engraveFloor: number; setEngraveFloor: (v: number) => void;
  engraveSpacing: number; setEngraveSpacing: (v: number) => void;
  engraveAngle: number; setEngraveAngle: (v: number) => void;
  quadSize: number; setQuadSize: (v: number) => void;
  quadDetail: number; setQuadDetail: (v: number) => void;
  beadsSize: number; setBeadsSize: (v: number) => void;
  beadsGloss: number; setBeadsGloss: (v: number) => void;
  stippleSize: number; setStippleSize: (v: number) => void;
  stippleDensity: number; setStippleDensity: (v: number) => void;
  streakAngle: number; setStreakAngle: (v: number) => void;
  streakAmount: number; setStreakAmount: (v: number) => void;
  streakLength: number; setStreakLength: (v: number) => void;
  streakThreshold: number; setStreakThreshold: (v: number) => void;
  streakTint: number; setStreakTint: (v: number) => void;
  invertAmount: number; setInvertAmount: (v: number) => void;
  invertStrobe: number; setInvertStrobe: (v: number) => void;
  pixelShape: "square" | "diamond" | "hex" | "dot"; setPixelShape: (v: "square" | "diamond" | "hex" | "dot") => void;
  chromaticMode: "shift" | "radial"; setChromaticMode: (v: "shift" | "radial") => void;
  posterizeMode: "levels" | "palette"; setPosterizeMode: (v: "levels" | "palette") => void;
  filmMode: "stock" | "burn"; setFilmMode: (v: "stock" | "burn") => void;
  glitchMode: "blocks" | "rows" | "tear" | "slice"; setGlitchMode: (v: "blocks" | "rows" | "tear" | "slice") => void;
  nestedFramesTwist: number; setNestedFramesTwist: (v: number) => void;
  filmBurnAmount: number; setFilmBurnAmount: (v: number) => void;
  filmBurnDust: number; setFilmBurnDust: (v: number) => void;
  filmBurnScratches: number; setFilmBurnScratches: (v: number) => void;
  filmBurnFlicker: number; setFilmBurnFlicker: (v: number) => void;
  filmBurnFlash: number; setFilmBurnFlash: (v: number) => void;
  filmBurnSpeed: number; setFilmBurnSpeed: (v: number) => void;
  moshBlock: number; setMoshBlock: (v: number) => void;
  moshSmear: number; setMoshSmear: (v: number) => void;
  moshDrift: number; setMoshDrift: (v: number) => void;
  moshRefresh: number; setMoshRefresh: (v: number) => void;
  filmStockLook: "warm" | "cool" | "faded" | "punchy"; setFilmStockLook: (v: "warm" | "cool" | "faded" | "punchy") => void;
  filmStockHalation: number; setFilmStockHalation: (v: number) => void;
  filmStockGrain: number; setFilmStockGrain: (v: number) => void;
  filmStockRoll: number; setFilmStockRoll: (v: number) => void;
  glitchBlocksCount: number; setGlitchBlocksCount: (v: number) => void;
  glitchBlocksShift: number; setGlitchBlocksShift: (v: number) => void;
  glitchBlocksSplit: number; setGlitchBlocksSplit: (v: number) => void;
  glitchBlocksSpeed: number; setGlitchBlocksSpeed: (v: number) => void;
  tilePuzzleEmpty: "off" | "on"; setTilePuzzleEmpty: (v: "off" | "on") => void;
  tilePuzzleCount: number; setTilePuzzleCount: (v: number) => void;
  tilePuzzleShuffle: number; setTilePuzzleShuffle: (v: number) => void;
  tilePuzzleRotate: number; setTilePuzzleRotate: (v: number) => void;
  tilePuzzleGap: number; setTilePuzzleGap: (v: number) => void;
  tilePuzzleSpeed: number; setTilePuzzleSpeed: (v: number) => void;
  neonStrength: number; setNeonStrength: (v: number) => void;
  neonGlow: number; setNeonGlow: (v: number) => void;
  neonDim: number; setNeonDim: (v: number) => void;
  polarMode: "tunnel" | "unwrap"; setPolarMode: (v: "tunnel" | "unwrap") => void;
  polarRepeat: number; setPolarRepeat: (v: number) => void;
  polarTwist: number; setPolarTwist: (v: number) => void;
  polarX: number; setPolarX: (v: number) => void;
  polarY: number; setPolarY: (v: number) => void;
  polarSpeed: number; setPolarSpeed: (v: number) => void;
  crtGlass: number; setCrtGlass: (v: number) => void;
  crtMoire: number; setCrtMoire: (v: number) => void;
  crtDrift: number; setCrtDrift: (v: number) => void;
  crtCurve: number; setCrtCurve: (v: number) => void;
  crtGlow: number; setCrtGlow: (v: number) => void;
  crtBleed: number; setCrtBleed: (v: number) => void;
  crtFlicker: number; setCrtFlicker: (v: number) => void;
  vhsBleed: number; setVhsBleed: (v: number) => void;
  vhsNoise: number; setVhsNoise: (v: number) => void;
  vhsTracking: number; setVhsTracking: (v: number) => void;
  vhsDropouts: number; setVhsDropouts: (v: number) => void;
  hardBandsSteps: number; setHardBandsSteps: (v: number) => void;
  hardBandsBlend: number; setHardBandsBlend: (v: number) => void;
  rowSmearLength: number; setRowSmearLength: (v: number) => void;
  rowSmearAmount: number; setRowSmearAmount: (v: number) => void;
  rowSmearDirection: "horizontal" | "vertical"; setRowSmearDirection: (v: "horizontal" | "vertical") => void;
  rowSmearSpeed: number; setRowSmearSpeed: (v: number) => void;
  nestedFramesCount: number; setNestedFramesCount: (v: number) => void;
  nestedFramesShrink: number; setNestedFramesShrink: (v: number) => void;
  nestedFramesX: number; setNestedFramesX: (v: number) => void;
  nestedFramesY: number; setNestedFramesY: (v: number) => void;
  nestedFramesSpeed: number; setNestedFramesSpeed: (v: number) => void;
  slitScanDirection: 'horizontal' | 'vertical' | 'radial' | 'circular'; setSlitScanDirection: (v: 'horizontal' | 'vertical' | 'radial' | 'circular') => void;
  // Dither
  ditherLevels: number; setDitherLevels: (v: number) => void;
  ditherScale: number; setDitherScale: (v: number) => void;
  ditherType: 'bayer' | 'floyd-steinberg' | 'star' | 'flower' | 'hex' | 'symbol'; setDitherType: (v: 'bayer' | 'floyd-steinberg' | 'star' | 'flower' | 'hex' | 'symbol') => void;
  // Oil Paint
  oilPaintRadius: number; setOilPaintRadius: (v: number) => void;
  oilPaintLevels: number; setOilPaintLevels: (v: number) => void;
  // Impasto
  impastoStrength: number; setImpastoStrength: (v: number) => void;
  impastoLightAngle: number; setImpastoLightAngle: (v: number) => void;
  // Brush Strokes
  
  
  
  // Dada
  dadaPanels: number; setDadaPanels: (v: number) => void;
  dadaChaos: number; setDadaChaos: (v: number) => void;
  // Aura Glow
  auraGlowCount: number; setAuraGlowCount: (v: number) => void;
  auraGlowSpeed: number; setAuraGlowSpeed: (v: number) => void;
  auraGlowOpacity: number; setAuraGlowOpacity: (v: number) => void;
}

const EffectsTabInner: React.FC<EffectsTabProps> = (props) => {
  const {
    isMobile, settingsSlot, headerSlot, isPickerFull = false, isSettingsHidden = false, onAdjust,
    effectAreas, setEffectAreas, paintArea, showBreakdown, gradientColors,
    activeEffects, setActiveEffects, isMultiFxMode, setIsMultiFxMode, collapsedEffects, toggleEffectCollapsed, randomizeEffects,
    kaleidoscopeSegments, setKaleidoscopeSegments, kaleidoscopeRotateSpeed, setKaleidoscopeRotateSpeed,
    asciiSize, setAsciiSize, asciiChars, setAsciiChars, asciiColor, setAsciiColor,
    emojiChars, setEmojiChars, emojiSize, setEmojiSize, emojiRotateSpeed, setEmojiRotateSpeed,
    emojiSizeVariation, setEmojiSizeVariation, emojiOffsetX, setEmojiOffsetX,
    isEmojiPickerOpen, setIsEmojiPickerOpen, emojiPickerSearch, setEmojiPickerSearch,
    liquidStrength, setLiquidStrength, liquidScale, setLiquidScale,
    crtIntensity, setCrtIntensity, crtScanlineSpacing, setCrtScanlineSpacing,
    handlePhotoFileClick, photoFileName, getPhotoSource, cameraFacing, startCameraSource, stopCameraSource, photoBlendMode, setPhotoBlendMode, photoOpacity, setPhotoOpacity,
    chromaticTrailsDecay, setChromaticTrailsDecay, chromaticTrailsOffset, setChromaticTrailsOffset,
    pixelSize, setPixelSize, triangleSize, setTriangleSize, triangulateVariation, setTriangulateVariation,
    chromaticOffset, setChromaticOffset, chromaticAngle, setChromaticAngle,
    bloomIntensity, setBloomIntensity, bloomRadius, setBloomRadius,
    feedbackDecay, setFeedbackDecay, feedbackZoom, setFeedbackZoom, feedbackRotation, setFeedbackRotation,
    mirrorMode, setMirrorMode, mirrorTileCount, setMirrorTileCount,
    vignetteStrength, setVignetteStrength, vignetteSoftness, setVignetteSoftness,
    colorShiftHue, setColorShiftHue,
    grainIntensity, setGrainIntensity, grainSize, setGrainSize, grainType, setGrainType,
    gessoWhiteness, setGessoWhiteness, gessoTexture, setGessoTexture, gessoResponse, setGessoResponse,
    blurType, setBlurType, blurGaussianAmount, setBlurGaussianAmount, blurMotionAmount, setBlurMotionAmount,
    blurMotionDirection, setBlurMotionDirection, blurRadialAmount, setBlurRadialAmount,
    posterizeLevels, setPosterizeLevels,
    halftoneSize, setHalftoneSize, halftoneCMYK, setHalftoneCMYK, effectSpeeds, setEffectSpeed, halftoneMove, setHalftoneMove, halftoneMoveSpeed, setHalftoneMoveSpeed, gridEffectSpeed, setGridEffectSpeed, liquidSpeed, setLiquidSpeed, halftoneVariation, setHalftoneVariation,
    duotoneColor1, setDuotoneColor1, duotoneColor2, setDuotoneColor2, duotoneColor3, setDuotoneColor3,
    duotoneThreeColor, setDuotoneThreeColor, duotoneIntensity, setDuotoneIntensity,
    gridRows, setGridRows, gridColumns, setGridColumns, gridSides, setGridSides,
    gridShapeSize, setGridShapeSize, gridVariation, setGridVariation, gridRotationDirection, setGridRotationDirection,
    vhsGlitchIntensity, setVhsGlitchIntensity, vhsJitterAmount, setVhsJitterAmount, dustCrackleIntensity, setDustCrackleIntensity,
    dustCrackleLength, setDustCrackleLength, dustCrackleColor, setDustCrackleColor,
    waveDistortionStrength, setWaveDistortionStrength, waveDistortionRotation, setWaveDistortionRotation,
    slitScanIntensity, setSlitScanIntensity, slitScanHistory, setSlitScanHistory, slitScanSpeed, pixelSortAxis, pixelSortTones, pixelSortReach, pixelSortLength, pixelSortDrift, rainMode, rainAmount, rainFog, rainSpeed, huntMode, huntBlur, huntPace, screenMode, screenBar, screenPump, screenVignette, lossMode, lossSlip, lossStatic, pedalMode, pedalBias, pedalGain, pedalFeedback, frostMode, frostBlur, frostAmount, backdropMode, backdropTheme, backdropAmount, splitMode, splitStyle, splitSize, splitOpacity, layerMode, layerStyle, layerOpacity, photoLookPhase, photoLookChroma, photoLookGlow, photoLook, photoLookAmount, photoLookSize, vignetteMode, vignetteSpotSize, vignetteSpotSpeed, rowSlideMode, rowSlideCount, rowSlideSpeed, rowSlideStagger, tileWallMode, tileWallGrid, tileWallGap, tileWallSpread, glassLensMode, glassLensSize, glassLensPower, glassLensDrift, trackMode, trackThreshold, trackCount, trackSize, shatterMode, shatterCells, shatterScatter, shatterPace, drosteMode, drosteShrink, drosteTwist, drosteSpeed, checkerMode, checkerSize, checkerWarp, pointBloomMode, pointBloomSize, pointBloomGlow, slatsMode, slatsCount, slatsShift, vanishMode, vanishDepth, vanishScroll, floorMode, floorHorizon, floorFade, thinFilmMode, thinFilmStrength, thinFilmScale, heatHaloMode, heatHaloSize, heatHaloGlow, annotateMode, annotateCount, annotateSize, stippleMode, captionReveal, impastoMode, impastoFringe, bloomMode, captionText, captionSize, captionPosition, captionSpacing, captionOpacity, scanTearPeriod, scanTearAmount, scanTearBand, smearLength, smearDistance, smearAngle, engraveFloor, engraveSpacing, engraveAngle, quadSize, quadDetail, beadsSize, beadsGloss, stippleSize, stippleDensity, streakAngle, streakAmount, streakLength, streakThreshold, streakTint, invertAmount, setInvertAmount, invertStrobe, pixelShape, chromaticMode, posterizeMode, filmMode, glitchMode, nestedFramesTwist, filmBurnAmount, filmBurnDust, filmBurnScratches, filmBurnFlicker, filmBurnFlash, filmBurnSpeed, moshBlock, moshSmear, moshDrift, moshRefresh, filmStockLook, filmStockHalation, filmStockGrain, filmStockRoll, glitchBlocksCount, glitchBlocksShift, glitchBlocksSplit, glitchBlocksSpeed, tilePuzzleEmpty, tilePuzzleCount, tilePuzzleShuffle, tilePuzzleRotate, tilePuzzleGap, tilePuzzleSpeed, neonStrength, neonGlow, neonDim, polarMode, polarRepeat, polarTwist, polarX, polarY, polarSpeed, crtGlass, crtMoire, crtDrift, crtCurve, crtGlow, crtBleed, crtFlicker, vhsBleed, vhsNoise, vhsTracking, vhsDropouts, hardBandsSteps, hardBandsBlend, rowSmearLength, rowSmearAmount, rowSmearDirection, rowSmearSpeed, nestedFramesCount, nestedFramesShrink, nestedFramesX, nestedFramesY, nestedFramesSpeed, setSlitScanSpeed, setPixelSortAxis, setPixelSortTones, setPixelSortReach, setPixelSortLength, setPixelSortDrift, setRainMode, setRainAmount, setRainFog, setRainSpeed, setHuntMode, setHuntBlur, setHuntPace, setScreenMode, setScreenBar, setScreenPump, setScreenVignette, setLossMode, setLossSlip, setLossStatic, setPedalMode, setPedalBias, setPedalGain, setPedalFeedback, setFrostMode, setFrostBlur, setFrostAmount, setBackdropMode, setBackdropTheme, setBackdropAmount, setSplitMode, setSplitStyle, setSplitSize, setSplitOpacity, setLayerMode, setLayerStyle, setLayerOpacity, setPhotoLookPhase, setPhotoLookChroma, setPhotoLookGlow, setPhotoLook, setPhotoLookAmount, setPhotoLookSize, setVignetteMode, setVignetteSpotSize, setVignetteSpotSpeed, setRowSlideMode, setRowSlideCount, setRowSlideSpeed, setRowSlideStagger, setTileWallMode, setTileWallGrid, setTileWallGap, setTileWallSpread, setGlassLensMode, setGlassLensSize, setGlassLensPower, setGlassLensDrift, setTrackMode, setTrackThreshold, setTrackCount, setTrackSize, setShatterMode, setShatterCells, setShatterScatter, setShatterPace, setDrosteMode, setDrosteShrink, setDrosteTwist, setDrosteSpeed, setCheckerMode, setCheckerSize, setCheckerWarp, setPointBloomMode, setPointBloomSize, setPointBloomGlow, setSlatsMode, setSlatsCount, setSlatsShift, setVanishMode, setVanishDepth, setVanishScroll, setFloorMode, setFloorHorizon, setFloorFade, setThinFilmMode, setThinFilmStrength, setThinFilmScale, setHeatHaloMode, setHeatHaloSize, setHeatHaloGlow, setAnnotateMode, setAnnotateCount, setAnnotateSize, setStippleMode, setCaptionReveal, setImpastoMode, setImpastoFringe, setBloomMode, setCaptionText, setCaptionSize, setCaptionPosition, setCaptionSpacing, setCaptionOpacity, setScanTearPeriod, setScanTearAmount, setScanTearBand, setSmearLength, setSmearDistance, setSmearAngle, setEngraveFloor, setEngraveSpacing, setEngraveAngle, setQuadSize, setQuadDetail, setBeadsSize, setBeadsGloss, setStippleSize, setStippleDensity, setStreakAngle, setStreakAmount, setStreakLength, setStreakThreshold, setStreakTint, setInvertStrobe, setPixelShape, setChromaticMode, setPosterizeMode, setFilmMode, setGlitchMode, setNestedFramesTwist, setFilmBurnAmount, setFilmBurnDust, setFilmBurnScratches, setFilmBurnFlicker, setFilmBurnFlash, setFilmBurnSpeed, setMoshBlock, setMoshSmear, setMoshDrift, setMoshRefresh, setFilmStockLook, setFilmStockHalation, setFilmStockGrain, setFilmStockRoll, setGlitchBlocksCount, setGlitchBlocksShift, setGlitchBlocksSplit, setGlitchBlocksSpeed, setTilePuzzleEmpty, setTilePuzzleCount, setTilePuzzleShuffle, setTilePuzzleRotate, setTilePuzzleGap, setTilePuzzleSpeed, setNeonStrength, setNeonGlow, setNeonDim, setPolarMode, setPolarRepeat, setPolarTwist, setPolarX, setPolarY, setPolarSpeed, setCrtGlass, setCrtMoire, setCrtDrift, setCrtCurve, setCrtGlow, setCrtBleed, setCrtFlicker, setVhsBleed, setVhsNoise, setVhsTracking, setVhsDropouts, setHardBandsSteps, setHardBandsBlend, setRowSmearLength, setRowSmearAmount, setRowSmearDirection, setRowSmearSpeed, setNestedFramesCount, setNestedFramesShrink, setNestedFramesX, setNestedFramesY, setNestedFramesSpeed, slitScanDirection, setSlitScanDirection,
    ditherLevels, setDitherLevels, ditherScale, setDitherScale, ditherType, setDitherType,
    oilPaintRadius, setOilPaintRadius, oilPaintLevels, setOilPaintLevels,
    impastoStrength, setImpastoStrength, impastoLightAngle, setImpastoLightAngle,
    dadaPanels, setDadaPanels, dadaChaos, setDadaChaos,
    auraGlowCount, setAuraGlowCount, auraGlowSpeed, setAuraGlowSpeed, auraGlowOpacity, setAuraGlowOpacity,
  } = props;

  // Was recomputed inline on every render this component made (including
  // ones triggered by unrelated effect state elsewhere in the tab), not
  // just when the emoji picker's search query actually changed.
  const emojiPickerCategories = useMemo(() => {
    // Checked only while the picker is open: each emoji is tested once on this device, and only drawable ones show.
    if (!isEmojiPickerOpen) return [];
    const q = emojiPickerSearch.trim().toLowerCase();
    return EMOJI_PICKER_CATEGORIES
      .map(cat => ({ ...cat, emojis: cat.emojis.filter(em => (!q || em.name.includes(q)) && isEmojiRenderable(em.char)) }))
      .filter(cat => cat.emojis.length > 0);
  }, [emojiPickerSearch, isEmojiPickerOpen]);

  // A look sets several sliders at once; every key is a slider's own name, so it goes through that slider's setter.
  const applyLook = (values: Record<string, number>) => {
    const setters: Record<string, (v: number) => void> = {
      vhsGlitchIntensity: setVhsGlitchIntensity, vhsBleed: setVhsBleed, vhsNoise: setVhsNoise, vhsTracking: setVhsTracking, vhsDropouts: setVhsDropouts,
      streakAmount: setStreakAmount, streakLength: setStreakLength, streakThreshold: setStreakThreshold, streakTint: setStreakTint, streakAngle: setStreakAngle,
      stippleSize: setStippleSize, stippleDensity: setStippleDensity, beadsSize: setBeadsSize, beadsGloss: setBeadsGloss,
      annotateCount: setAnnotateCount, annotateSize: setAnnotateSize, heatHaloSize: setHeatHaloSize, heatHaloGlow: setHeatHaloGlow,
      thinFilmStrength: setThinFilmStrength, thinFilmScale: setThinFilmScale, floorHorizon: setFloorHorizon, floorFade: setFloorFade,
      rowSlideCount: setRowSlideCount, rowSlideSpeed: setRowSlideSpeed, rowSlideStagger: setRowSlideStagger, tileWallGrid: setTileWallGrid, tileWallGap: setTileWallGap, tileWallSpread: setTileWallSpread, glassLensSize: setGlassLensSize, glassLensPower: setGlassLensPower, glassLensDrift: setGlassLensDrift, trackThreshold: setTrackThreshold, trackCount: setTrackCount, trackSize: setTrackSize, shatterCells: setShatterCells, shatterScatter: setShatterScatter, shatterPace: setShatterPace, drosteShrink: setDrosteShrink, drosteTwist: setDrosteTwist, drosteSpeed: setDrosteSpeed, checkerSize: setCheckerSize, checkerWarp: setCheckerWarp, pointBloomSize: setPointBloomSize, pointBloomGlow: setPointBloomGlow, vanishDepth: setVanishDepth, vanishScroll: setVanishScroll, slatsCount: setSlatsCount, slatsShift: setSlatsShift, layerStyle: setLayerStyle, layerOpacity: setLayerOpacity, splitStyle: setSplitStyle, splitSize: setSplitSize, splitOpacity: setSplitOpacity, backdropTheme: setBackdropTheme, backdropAmount: setBackdropAmount, frostBlur: setFrostBlur, frostAmount: setFrostAmount, pedalBias: setPedalBias, pedalGain: setPedalGain, pedalFeedback: setPedalFeedback, lossSlip: setLossSlip, lossStatic: setLossStatic, screenBar: setScreenBar, screenPump: setScreenPump, screenVignette: setScreenVignette, pixelSortReach: setPixelSortReach, pixelSortLength: setPixelSortLength, pixelSortDrift: setPixelSortDrift, rainAmount: setRainAmount, rainFog: setRainFog, rainSpeed: setRainSpeed, huntBlur: setHuntBlur, huntPace: setHuntPace,
      quadSize: setQuadSize, quadDetail: setQuadDetail, engraveSpacing: setEngraveSpacing, engraveAngle: setEngraveAngle,
      smearLength: setSmearLength, smearDistance: setSmearDistance, smearAngle: setSmearAngle,
      scanTearPeriod: setScanTearPeriod, scanTearAmount: setScanTearAmount, scanTearBand: setScanTearBand,
      impastoStrength: setImpastoStrength, impastoLightAngle: setImpastoLightAngle, impastoFringe: setImpastoFringe,
      crtIntensity: setCrtIntensity, crtScanlineSpacing: setCrtScanlineSpacing, crtCurve: setCrtCurve, crtGlow: setCrtGlow, crtBleed: setCrtBleed, crtFlicker: setCrtFlicker, crtGlass: setCrtGlass, crtMoire: setCrtMoire, crtDrift: setCrtDrift,
    };
    for (const key of Object.keys(values)) setters[key]?.(values[key]);
  };

  const wouldExceedBudget = (id: EffectType) => isMultiFxMode && !activeEffects.includes(id)
    && totalCost(activeEffects) + costOf(id) > MULTI_FX_COST_BUDGET;
  // Phones: the tapped effect's own settings come into view in the pinned area.
  const tappedRef = useRef<EffectType | null>(null);
  const pickEffect = (id: EffectType) => {
    const isActive = activeEffects.includes(id);
    if (wouldExceedBudget(id)) return;
    tappedRef.current = id;
    // Turning Emoji on draws a fresh random set each time.
    if (id === 'emoji' && !isActive) setEmojiChars(pickRandomEmojiSet(5));
    if (isMultiFxMode) setActiveEffects(isActive ? activeEffects.filter(e => e !== id) : [...activeEffects, id]);
    // One at a time: the only active effect turns off, any other replaces what is on.
    else setActiveEffects(isActive && activeEffects.length === 1 ? [] : [id]);
  };
  useLayoutEffect(() => {
    const id = tappedRef.current;
    tappedRef.current = null;
    if (!id || !settingsSlot || !activeEffects.includes(id)) return;
    const section = settingsSlot.querySelector<HTMLElement>(`[data-effect-section="${id}"]`);
    settingsSlot.scrollTop = section ? settingsSlot.scrollTop + section.getBoundingClientRect().top - settingsSlot.getBoundingClientRect().top : 0;
  }, [activeEffects, settingsSlot]);
  // Turning Multi off keeps the first effect only, so what is marked as on always matches what one-at-a-time can do.
  const toggleMulti = () => {
    const next = !isMultiFxMode;
    setIsMultiFxMode(next);
    if (!next && activeEffects.length > 1) setActiveEffects([activeEffects[0]]);
  };

  return (
    <>
        {isMobile && (<>
          {headerSlot && createPortal(<>
            <button type="button" onClick={randomizeEffects} aria-label="Shuffle Effects" className="w-11 h-full flex items-center justify-center text-white"><Shuffle weight="regular" className="w-4 h-4" /></button>
            <button type="button" onClick={toggleMulti} aria-pressed={isMultiFxMode} title="Stack more than one effect" className={`h-11 px-3 text-[11px] font-semibold ${isMultiFxMode ? 'bg-white text-black' : 'bg-wav-hover text-white'}`}>Multi</button>
          </>, headerSlot)}
          <PicturePicker
            groupsLabel="Effect groups" groups={EFFECT_GROUPS} sheet={EFFECT_SHEET} labelOf={id => EFFECT_LABELS[id]}
            active={activeEffects} isFull={isPickerFull} onPick={id => pickEffect(id as EffectType)} onAdjust={isSettingsHidden ? onAdjust : undefined}
            blockedReason={id => (wouldExceedBudget(id as EffectType) ? 'Effect stack is at its performance budget: remove one to add another' : undefined)}
            badgeOf={id => (isMultiFxMode && activeEffects.includes(id as EffectType) ? { text: `${activeEffects.indexOf(id as EffectType) + 1}`, title: 'Place in the stack' } : undefined)}
            iconOf={id => (id === 'caption' ? <TextT className="w-6 h-6" /> : id === 'photo' ? <Image className="w-6 h-6" /> : null)}
          />
          {!isSettingsHidden && settingsSlot && activeEffects.length === 0 && createPortal(<p className="px-3 py-3 text-[12px] text-wav-text-2">No effect is on. Tap a picture to add one.</p>, settingsSlot)}
        </>)}
        {/* No own card chrome (bg/border/rounded/overflow-hidden) here —
            this renders inside ControlDrawer's own card now, which already
            provides that surface. Used to double up into a visible
            card-in-a-card when the drawer wrapped this component. */}
        {!isMobile && <div className="w-full">
          {/* Top row: MULTI + Shuffle + RESET — folded into the same rounded rectangle as the effects grid below */}
          <div className="w-full flex gap-0 border-b border-wav-line-strong">
            <button
              onClick={toggleMulti}
              aria-pressed={isMultiFxMode}
              className={`wav-choice flex-1 px-0.5 py-1.5 text-[10px] font-semibold transition-all whitespace-nowrap border-r border-wav-line-strong ${isMultiFxMode ? 'bg-white text-black font-bold' : 'text-white hover:bg-wav-hover'}`}
              title="Toggle Multi-FX (M)"
            >Multi</button>
            <button
              onClick={randomizeEffects}
              className="wav-choice flex-1 px-0.5 py-1.5 text-[10px] font-semibold transition-all text-white hover:bg-wav-hover flex items-center justify-center border-r border-wav-line-strong"
              title="Shuffle Effects (Shift+F)"
              aria-label="Shuffle Effects"
            ><Shuffle weight="regular" className="w-4 h-4" /></button>
            <button
              onClick={() => { setActiveEffects([]); setIsMultiFxMode(false); }}
              aria-pressed={activeEffects.length === 0 && !isMultiFxMode}
              className={`wav-choice flex-1 px-0.5 py-1.5 text-[10px] font-semibold transition-all whitespace-nowrap ${activeEffects.length === 0 && !isMultiFxMode ? 'bg-white text-black font-bold' : 'text-white hover:bg-wav-hover'}`}
            >Reset</button>
          </div>
          {(() => {
            // Derived from the single per-effect registry (constants/effectRegistry.ts)
            // instead of a hand-maintained list — adding/removing an effect no longer
            // requires touching this array too.
            const effectsList: { value: EffectType; label: string }[] =
              EFFECTS_UI_LIST.map((value) => ({ value, label: EFFECT_LABELS[value] })).sort((a, b) => a.label.localeCompare(b.label));
            const rows = Math.ceil(effectsList.length / 2);
            return (
              <div className="grid grid-cols-2 gap-0" style={{ gridAutoFlow: 'column', gridTemplateRows: `repeat(${rows}, auto)` }}>
                {effectsList.map((effect, i) => {
                  const isLeftColumn = i < rows;
                  const isActive = activeEffects.includes(effect.value);
                  // Manually stacking effects in Multi-FX had no limit at all
                  // — unlike feelingLucky's remix, which is cost-budgeted
                  // (see constants/effectCost.ts). A handful of effects do
                  // full-canvas per-pixel work every frame, and stacking
                  // several of those manually was the direct cause of real,
                  // reported playback slowdowns. Once the budget's spent,
                  // remaining (not-yet-active) effects are disabled rather
                  // than silently letting the stack keep growing.
                  const isBlocked = wouldExceedBudget(effect.value);
                  return (
                    <button
                      key={effect.value}
                      disabled={isBlocked}
                      title={isBlocked ? 'Effect stack is at its performance budget — remove one to add another' : undefined}
                      aria-pressed={isActive}
                      onClick={() => pickEffect(effect.value)}
                      className={`wav-choice px-1 py-1.5 lg:py-1 text-[10px] transition-all whitespace-nowrap border-b border-wav-line-strong ${isLeftColumn ? 'border-r border-wav-line-strong' : ''} ${
                        isActive
                          ? 'bg-white text-black font-bold'
                          : isBlocked
                            ? 'text-wav-text-3 wav-disabled-text cursor-not-allowed'
                            : 'text-white hover:bg-wav-hover'
                      }`}
                    >
                      {effect.label}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>}

        {activeEffects.length > 0 && !(isMobile && isSettingsHidden) && (() => {
          const isMulti = activeEffects.length > 1;

          const settings = (
          <div className={isMobile ? 'w-full px-3 pb-2' : 'w-full px-1.5 pt-0 pb-1'}>
            {isMobile && (
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-white font-bold">{isMulti ? `${activeEffects.length} effects` : EFFECT_LABELS[activeEffects[0]]}</span>
                <button onClick={() => setActiveEffects([])} aria-label={isMulti ? 'Remove all effects' : `Remove ${EFFECT_LABELS[activeEffects[0]]}`} className="wav-choice text-[10px] text-wav-text-2 hover:text-white">{isMulti ? 'Remove all' : 'Remove'}</button>
              </div>
            )}
            {isMulti && (
              <button onClick={showBreakdown} title="Shows the gradient alone, then adds one effect at a time" className={choice(false, 'w-full my-1 font-semibold')}>Show it step by step</button>
            )}
            <EffectAreaCtx.Provider value={{ areas: effectAreas, colors: gradientColors, paint: paintArea, setArea: (id, area) => { const { [id]: _old, ...rest } = effectAreas; setEffectAreas(area ? { ...rest, [id]: area } : rest); } }}>
            <EffectOrderCtx.Provider value={isMulti ? { order: activeEffects, move: (id, to) => setActiveEffects(moveItem(activeEffects, activeEffects.indexOf(id as EffectType), to)) } : null}>
            <div className={`flex flex-col ${isMulti ? 'gap-0' : 'gap-2'}`}>
              {activeEffects.includes('annotate') && (
                <EffectSection id="annotate" label="Annotate" isMulti={isMulti} expanded={!collapsedEffects.has('annotate')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Annotate looks" value={null} onChange={(name) => applyLook(ANNOTATE_LOOKS.find(l => l.name === name)!.values)} options={ANNOTATE_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="annotateMode" value={annotateMode} onChange={setAnnotateMode} options={[{ id: 'boxes', label: 'Boxes' }, { id: 'path', label: 'Path' }, { id: 'guides', label: 'Guides' }, { id: 'marks', label: 'Marks' }]} />
                  <SliderRow label="Points:" title="How many bright spots are marked." value={annotateCount} onChange={setAnnotateCount} min="1" max="12" step="1" />
                  <SliderRow label="Size:" title="How big the marks and boxes are." value={annotateSize} onChange={setAnnotateSize} min="0.4" max="2" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('ascii') && (
                <EffectSection id="ascii" label="ASCII" isMulti={isMulti} expanded={!collapsedEffects.has('ascii')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Cell Size:" value={asciiSize} onChange={setAsciiSize} min="6" max="40" />
                  <SliderRow label="Speed:" title="How fast the characters flicker. Zero holds them still." value={effectSpeeds.ascii} onChange={(v) => setEffectSpeed('ascii', v)} min="0" max="4" step="0.1" />
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap" title="Darkest to brightest, left to right">Chars:</label>
                    <input
                      type="text"
                      value={asciiChars}
                      onChange={(e) => setAsciiChars(e.target.value)}
                      placeholder=" .:-=+*x#%@"
                      title="Darkest to brightest, left to right"
                      className="flex-1 min-w-0 text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-1"
                    />
                    <label className="text-[10px] text-white whitespace-nowrap">Color:</label>
                    <Switch on={asciiColor} onChange={setAsciiColor} label="ASCII color" />
                  </div>
                </EffectSection>
              )}
              {activeEffects.includes('aura-glow') && (
                <EffectSection id="aura-glow" label="Aura Glow" isMulti={isMulti} expanded={!collapsedEffects.has('aura-glow')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Lights:" value={auraGlowCount} onChange={setAuraGlowCount} min="1" max="6" step="1" />
                  <SliderRow label="Intensity:" value={auraGlowOpacity} onChange={setAuraGlowOpacity} min="0.1" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('beads') && (
                <EffectSection id="beads" label="Beads" isMulti={isMulti} expanded={!collapsedEffects.has('beads')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Beads looks" value={null} onChange={(name) => applyLook(BEADS_LOOKS.find(l => l.name === name)!.values)} options={BEADS_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <SliderRow label="Size:" title="How wide each bead is, in pixels." value={beadsSize} onChange={setBeadsSize} min="6" max="48" step="1" />
                  <SliderRow label="Gloss:" title="How strong the highlight and the dark edge are. Low is flat, high is shiny." value={beadsGloss} onChange={setBeadsGloss} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('bloom') && (
                <EffectSection id="bloom" label="Bloom" isMulti={isMulti} expanded={!collapsedEffects.has('bloom')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="bloomMode" value={bloomMode} onChange={setBloomMode} options={[{ id: 'glow', label: 'Glow' }, { id: 'streak', label: 'Streak' }]} />
                  {bloomMode === 'glow' && (
                    <>
                      <SliderRow label="Intensity:" value={bloomIntensity} onChange={setBloomIntensity} min="0" max="2" step="0.05" />
                      <SliderRow label="Radius:" value={bloomRadius} onChange={setBloomRadius} min="2" max="40" step="1" />
                    </>
                  )}
                  {bloomMode === 'streak' && (
                    <>
                      <TabGrid ariaLabel="Streak looks" value={null} onChange={(name) => applyLook(STREAK_LOOKS.find(l => l.name === name)!.values)} options={STREAK_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                      <SliderRow label="Amount:" title="How strongly the streaks are added over the picture." value={streakAmount} onChange={setStreakAmount} min="0" max="1" step="0.05" />
                      <SliderRow label="Length:" title="How far the bright spots are pulled out sideways." value={streakLength} onChange={setStreakLength} min="0" max="1" step="0.05" />
                      <SliderRow label="Threshold:" title="How bright a spot must be before it streaks. Lower finds more of the picture." value={streakThreshold} onChange={setStreakThreshold} min="0.2" max="0.95" step="0.05" />
                      <SliderRow label="Tint:" title="From plain white streaks to a cool blue, like an anamorphic lens." value={streakTint} onChange={setStreakTint} min="0" max="1" step="0.05" />
                      <SliderRow label="Angle:" title="Direction of the streaks in degrees. 0 is sideways, 90 is straight up and down." value={streakAngle} onChange={setStreakAngle} min="0" max="180" step="5" />
                    </>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('blur') && (
                <EffectSection id="blur" label="Blur" isMulti={isMulti} expanded={!collapsedEffects.has('blur')} onToggle={toggleEffectCollapsed}>
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Type:</label>
                    <TabGrid ariaLabel="blurType" value={blurType} onChange={setBlurType} options={[{ id: 'gaussian', label: 'Gaussian' }, { id: 'motion', label: 'Motion' }, { id: 'radial', label: 'Radial' }, { id: 'zoom', label: 'Zoom' }]} />
                  </div>
                  {blurType === 'gaussian' && (
                    <SliderRow label="Strength:" value={blurGaussianAmount} onChange={setBlurGaussianAmount} min="1" max="50" />
                  )}
                  {blurType === 'motion' && (
                    <>
                      <SliderRow label="Strength:" value={blurMotionAmount} onChange={setBlurMotionAmount} min="1" max="50" />
                      <AngleDial label="Direction" value={blurMotionDirection} onChange={setBlurMotionDirection} />
                    </>
                  )}
                  {(blurType === 'radial' || blurType === 'zoom') && (
                    <SliderRow label="Strength:" value={blurRadialAmount} onChange={setBlurRadialAmount} min="1" max="50" step="1" />
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('crt') && (
                <EffectSection id="crt" label="Cathode" isMulti={isMulti} expanded={!collapsedEffects.has('crt')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Crt looks" value={null} onChange={(name) => applyLook(CRT_LOOKS.find(l => l.name === name)!.values)} options={CRT_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <SliderRow label="Intensity:" value={crtIntensity} onChange={setCrtIntensity} min="0" max="1" step="0.05" />
                  <SliderRow label="Speed:" title="How fast the rolling bar moves. Zero holds it still." value={effectSpeeds.crt} onChange={(v) => setEffectSpeed('crt', v)} min="0" max="4" step="0.1" />
                  <SliderRow label="Scanlines:" title="Gap between scanlines, in pixels." value={crtScanlineSpacing} onChange={setCrtScanlineSpacing} min="1" max="6" step="1" />
                  <SliderRow label="Glass:" title="A soft reflection across the face of the screen." value={crtGlass} onChange={setCrtGlass} min="0" max="1" step="0.05" />
                  <SliderRow label="Moire:" title="A slow interference pattern, like a screen seen through a camera." value={crtMoire} onChange={setCrtMoire} min="0" max="1" step="0.05" />
                  <SliderRow label="Drift:" title="A hand-held sway of the whole frame." value={crtDrift} onChange={setCrtDrift} min="0" max="1" step="0.05" />
                  <SliderRow label="Curve:" title="How much the picture bulges like a tube face, with the corners falling into shadow." value={crtCurve} onChange={setCrtCurve} min="0" max="1" step="0.05" />
                  <SliderRow label="Glow:" title="Phosphor glow around bright areas." value={crtGlow} onChange={setCrtGlow} min="0" max="1" step="0.05" />
                  <SliderRow label="Bleed:" title="How far color smears sideways, like a composite signal." value={crtBleed} onChange={setCrtBleed} min="0" max="1" step="0.05" />
                  <SliderRow label="Flicker:" title="How much the brightness jitters from frame to frame." value={crtFlicker} onChange={setCrtFlicker} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('chromatic-trails') && (
                <EffectSection id="chromatic-trails" label="Chroma Trails" isMulti={isMulti} expanded={!collapsedEffects.has('chromatic-trails')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Decay:" title="How long the trails linger. Each step lengthens them by the same amount, so the subtle end gets as much room as the long end." value={decayToPosition(chromaticTrailsDecay)} convert={{ toReal: positionToDecay, fromReal: decayToPosition }} onChange={(t) => setChromaticTrailsDecay(positionToDecay(t))} min="0" max="1" step="0.01" />
                </EffectSection>
              )}
              {activeEffects.includes('caption') && (
                <EffectSection id="caption" label="Caption" isMulti={isMulti} expanded={!collapsedEffects.has('caption')} onToggle={toggleEffectCollapsed}>
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap" title="The words to print over the picture. Letters are shown in capitals.">Text:</label>
                    <input
                      type="text"
                      value={captionText}
                      onChange={(e) => setCaptionText(e.target.value.slice(0, 40))}
                      placeholder="WĀV"
                      title="The words to print over the picture. Letters are shown in capitals."
                      className="flex-1 min-w-0 text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-1"
                    />
                  </div>
                  <SliderRow label="Size:" title="How big the letters are." value={captionSize} onChange={setCaptionSize} min="8" max="48" step="1" />
                  <TabGrid ariaLabel="captionPosition" value={captionPosition} onChange={setCaptionPosition} options={[{ id: 'top', label: 'Top' }, { id: 'center', label: 'Middle' }, { id: 'bottom', label: 'Bottom' }, { id: 'corner', label: 'Corner' }]} />
                  <SliderRow label="Spacing:" title="The gap between letters." value={captionSpacing} onChange={setCaptionSpacing} min="0" max="1" step="0.05" />
                  <SliderRow label="Opacity:" title="How solid the text is." value={captionOpacity} onChange={setCaptionOpacity} min="0.1" max="1" step="0.05" />
                  <TabGrid ariaLabel="captionReveal" value={captionReveal} onChange={setCaptionReveal} options={[{ id: 'static', label: 'Static' }, { id: 'type', label: 'Type' }, { id: 'fade', label: 'Fade' }, { id: 'scroll', label: 'Scroll' }]} />
                </EffectSection>
              )}
              {activeEffects.includes('chromatic') && (
                <EffectSection id="chromatic" label="Chromatic" isMulti={isMulti} expanded={!collapsedEffects.has('chromatic')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="chromaticMode" value={chromaticMode} onChange={setChromaticMode} options={[{ id: 'shift', label: 'Shift' }, { id: 'radial', label: 'Radial' }]} />
                  <SliderRow label="Offset:" value={chromaticOffset} onChange={setChromaticOffset} min="1" max="200" />
                  {chromaticMode === 'shift' && <AngleDial label="Angle" value={chromaticAngle} onChange={setChromaticAngle} />}
                </EffectSection>
              )}
              {activeEffects.includes('dada') && (
                <EffectSection id="dada" label="Dada" isMulti={isMulti} expanded={!collapsedEffects.has('dada')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Panels:" value={dadaPanels} onChange={setDadaPanels} min="2" max="8" step="1" />
                  <SliderRow label="Chaos:" value={dadaChaos} onChange={setDadaChaos} min="0" max="1" step="0.05" />
                  <SliderRow label="Speed:" title="How fast the panels drift. Zero holds them still." value={effectSpeeds.dada} onChange={(v) => setEffectSpeed('dada', v)} min="0" max="4" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('datamosh') && (
                <EffectSection id="datamosh" label="Datamosh" isMulti={isMulti} expanded={!collapsedEffects.has('datamosh')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Block:" title="Size of the blocks that smear." value={moshBlock} onChange={setMoshBlock} min="8" max="64" step="1" />
                  <SliderRow label="Smear:" title="How many blocks keep their old picture instead of updating." value={moshSmear} onChange={setMoshSmear} min="0.1" max="1" step="0.05" />
                  <SliderRow label="Drift:" title="How far the kept blocks slide." value={moshDrift} onChange={setMoshDrift} min="0" max="1" step="0.05" />
                  <SliderRow label="Refresh:" title="Seconds between full refreshes of the frame." value={moshRefresh} onChange={setMoshRefresh} min="0.5" max="8" step="0.5" />
                </EffectSection>
              )}
              {activeEffects.includes('dither') && (
                <EffectSection id="dither" label="Dither" isMulti={isMulti} expanded={!collapsedEffects.has('dither')} onToggle={toggleEffectCollapsed}>
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Type:</label>
                    <TabGrid ariaLabel="ditherType" value={ditherType} onChange={setDitherType} options={[{ id: 'bayer', label: 'Bayer' }, { id: 'floyd-steinberg', label: 'Floyd-Steinberg' }, { id: 'star', label: 'Star' }, { id: 'flower', label: 'Flower' }, { id: 'hex', label: 'Hex' }, { id: 'symbol', label: 'Symbol' }]} />
                  </div>
                  <SliderRow label="Levels:" title="How many shades each color channel is reduced to. For the shape types it is how many sizes a shape can take." value={ditherLevels} onChange={setDitherLevels} min="2" max="16" step="1" />
                  {ditherType !== 'floyd-steinberg' && (
                    <SliderRow label="Speed:" title="How fast the Bayer pattern crawls, or the shapes turn. Zero holds it still." value={effectSpeeds.dither} onChange={(v) => setEffectSpeed('dither', v)} min="0" max="4" step="0.1" />
                  )}
                  <SliderRow label="Scale:" title="How big each dither dot is, in pixels. The shape types make each cell about six times this wide." value={ditherScale} onChange={setDitherScale} min="1" max="8" step="1" />
                </EffectSection>
              )}
              {activeEffects.includes('duotone') && (
                <EffectSection id="duotone" label="Duotone" isMulti={isMulti} expanded={!collapsedEffects.has('duotone')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Intensity:" value={duotoneIntensity} onChange={setDuotoneIntensity} min="0" max="1" step="0.05">
                    <button
                      onClick={() => {
                        const randomHex = () => {
                          const r = Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
                          const g = Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
                          const b = Math.floor(Math.random() * 256).toString(16).padStart(2, '0');
                          return `#${r}${g}${b}`;
                        };
                        setDuotoneColor1(randomHex());
                        setDuotoneColor2(randomHex());
                        if (duotoneThreeColor) setDuotoneColor3(randomHex());
                      }}
                      title="Shuffle Colors"
                      aria-label="Shuffle Colors"
                      className="shrink-0 p-1 rounded bg-wav-field text-white hover:bg-wav-hover transition-all"
                    >
                      <Shuffle weight="regular" className="w-3 h-3" />
                    </button>
                  </SliderRow>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Color 1:</label>
                    <input
                      type="color"
                      value={duotoneColor1}
                      onChange={(e) => setDuotoneColor1(e.target.value)}
                      className="w-10 h-5 rounded cursor-pointer border-0 p-0"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Color 2:</label>
                    <input
                      type="color"
                      value={duotoneColor2}
                      onChange={(e) => setDuotoneColor2(e.target.value)}
                      className="w-10 h-5 rounded cursor-pointer border-0 p-0"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Tritone:</label>
                    <Switch on={duotoneThreeColor} onChange={setDuotoneThreeColor} label="Tritone" />
                  </div>
                  {duotoneThreeColor && (
                    <div className="flex items-center justify-between gap-1">
                      <label className="text-[10px] text-white whitespace-nowrap">Color 3:</label>
                      <input
                        type="color"
                        value={duotoneColor3}
                        onChange={(e) => setDuotoneColor3(e.target.value)}
                        className="w-10 h-5 rounded cursor-pointer border-0 p-0"
                      />
                    </div>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('emoji') && (
                <EffectSection id="emoji" label="Emoji" isMulti={isMulti} expanded={!collapsedEffects.has('emoji')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Cell Size:" value={emojiSize} onChange={setEmojiSize} min="10" max="60" />
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap" title="Darkest to brightest, left to right">Emojis:</label>
                    <input
                      type="text"
                      value={emojiChars}
                      onChange={(e) => setEmojiChars(e.target.value)}
                      onFocus={() => setIsEmojiPickerOpen(true)}
                      placeholder="😴🙂😃🤩🔥"
                      title="Darkest to brightest, left to right — click to pick from the emoji picker"
                      className="flex-1 min-w-0 text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-1"
                    />
                    {isEmojiPickerOpen && (
                      <button
                        onClick={() => setIsEmojiPickerOpen(false)}
                        className="shrink-0 text-[10px] text-white bg-wav-hover hover:bg-wav-active px-1.5 py-1"
                      >Done</button>
                    )}
                  </div>
                  {isEmojiPickerOpen && (
                    <div className="mt-1 border border-wav-line bg-wav-field">
                      <input
                        type="text"
                        value={emojiPickerSearch}
                        onChange={(e) => setEmojiPickerSearch(e.target.value)}
                        placeholder="Search emoji…"
                        className="w-full text-[10px] text-white bg-wav-field border-b border-wav-line px-1.5 py-1 outline-none"
                      />
                      <div className="max-h-40 overflow-y-auto px-1 py-1">
                        {(() => {
                          const categories = emojiPickerCategories;
                          if (categories.length === 0) {
                            return <div className="text-[10px] text-wav-text-3 text-center py-2">No emoji match "{emojiPickerSearch}"</div>;
                          }
                          return categories.map((cat) => (
                            <div key={cat.label} className="mb-1">
                              <div className="text-[9px] text-wav-text-3 mb-0.5">{cat.label}</div>
                              <div className="flex flex-wrap gap-0.5">
                                {cat.emojis.map((em, i) => (
                                  <button
                                    key={`${cat.label}-${i}`}
                                    onClick={() => setEmojiChars(prev => prev + em.char)}
                                    className="w-7 h-7 flex items-center justify-center text-lg hover:bg-wav-hover transition-all"
                                    title={em.name}
                                    aria-label={em.name}
                                  >{em.char}</button>
                                ))}
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('feedback') && (
                <EffectSection id="feedback" label="Feedback" isMulti={isMulti} expanded={!collapsedEffects.has('feedback')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Decay:" value={feedbackDecay} onChange={setFeedbackDecay} min="0.5" max="0.97" step="0.01" />
                  <span className="text-[10px] text-white">Spin (across) and zoom (down):</span>
                  <PointPad label="Zoom and spin" x={((feedbackRotation + 10) / 20) * 100} y={(feedbackZoom / 5) * 100} onChange={(x, y) => { setFeedbackRotation(Math.round(((x / 100) * 20 - 10) * 2) / 2); setFeedbackZoom(Math.round((y / 100) * 50) / 10); }} />
                </EffectSection>
              )}
              {activeEffects.includes('film') && (
                <EffectSection id="film" label="Film" isMulti={isMulti} expanded={!collapsedEffects.has('film')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="filmMode" value={filmMode} onChange={setFilmMode} options={[{ id: 'stock', label: 'Stock' }, { id: 'burn', label: 'Burn' }]} />
                  {filmMode === 'stock' && (
                    <>
                      <TabGrid ariaLabel="filmStockLook" value={filmStockLook} onChange={setFilmStockLook} options={[{ id: 'warm', label: 'Warm' }, { id: 'cool', label: 'Cool' }, { id: 'faded', label: 'Faded' }, { id: 'punchy', label: 'Punchy' }]} />
                      <SliderRow label="Halation:" title="The red-orange glow around bright edges." value={filmStockHalation} onChange={setFilmStockHalation} min="0" max="1" step="0.05" />
                      <SliderRow label="Grain:" title="Film grain, strongest in the midtones." value={filmStockGrain} onChange={setFilmStockGrain} min="0" max="1" step="0.05" />
                      <SliderRow label="Roll-off:" title="How softly highlights compress instead of clipping." value={filmStockRoll} onChange={setFilmStockRoll} min="0" max="1" step="0.05" />
                    </>
                  )}
                  {filmMode === 'burn' && (
                    <>
                      <SliderRow label="Burn:" title="Orange-red burn glows drifting in from the edges." value={filmBurnAmount} onChange={setFilmBurnAmount} min="0" max="1" step="0.05" />
                      <SliderRow label="Dust:" title="Specks and hairs." value={filmBurnDust} onChange={setFilmBurnDust} min="0" max="1" step="0.05" />
                      <SliderRow label="Scratches:" title="Vertical scratches." value={filmBurnScratches} onChange={setFilmBurnScratches} min="0" max="1" step="0.05" />
                      <SliderRow label="Flicker:" title="Exposure flicker. Held to a faint wobble when Reduce flashing is on." value={filmBurnFlicker} onChange={setFilmBurnFlicker} min="0" max="1" step="0.05" />
                      <SliderRow label="Flash:" title="Occasional hot frames. Off when Reduce flashing is on. Shuffle never turns it on." value={filmBurnFlash} onChange={setFilmBurnFlash} min="0" max="1" step="0.05" />
                      <SliderRow label="Speed:" title="How fast the burns drift. Zero freezes them." value={filmBurnSpeed} onChange={setFilmBurnSpeed} min="0" max="3" step="0.1" />
                    </>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('gesso') && (
                <EffectSection id="gesso" label="Gesso" isMulti={isMulti} expanded={!collapsedEffects.has('gesso')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Whiteness:" value={gessoWhiteness} onChange={setGessoWhiteness} min="0" max="0.94" step="0.01" />
                </EffectSection>
              )}
              {activeEffects.includes('glitch') && (
                <EffectSection id="glitch" label="Glitch" isMulti={isMulti} expanded={!collapsedEffects.has('glitch')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="glitchMode" value={glitchMode} onChange={setGlitchMode} options={[{ id: 'blocks', label: 'Blocks' }, { id: 'rows', label: 'Rows' }, { id: 'tear', label: 'Tear' }, { id: 'slice', label: 'Slice' }]} />
                  {glitchMode === 'blocks' && (
                    <>
                      <SliderRow label="Blocks:" title="How many blocks jump at once." value={glitchBlocksCount} onChange={setGlitchBlocksCount} min="1" max="40" step="1" />
                      <SliderRow label="Shift:" title="How far a block can jump, as a share of the width." value={glitchBlocksShift} onChange={setGlitchBlocksShift} min="0" max="50" step="1" />
                      <SliderRow label="Split:" title="How far the color channels are pulled apart." value={glitchBlocksSplit} onChange={setGlitchBlocksSplit} min="0" max="30" step="1" />
                      <SliderRow label="Blocks Speed:" title="How often the blocks change. Zero freezes them." value={glitchBlocksSpeed} onChange={setGlitchBlocksSpeed} min="0" max="3" step="0.1" />
                    </>
                  )}
                  {(glitchMode === 'tear' || glitchMode === 'slice') && (
                    <>
                      <TabGrid ariaLabel="Scan_Tear looks" value={null} onChange={(name) => applyLook(SCAN_TEAR_LOOKS.find(l => l.name === name)!.values)} options={SCAN_TEAR_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                      <SliderRow label="Period:" title="Seconds the tearing takes to build from clean to wrecked before it resets." value={scanTearPeriod} onChange={setScanTearPeriod} min="2" max="30" step="1" />
                      <SliderRow label="Amount:" title="How far the torn rows can be thrown at the peak." value={scanTearAmount} onChange={setScanTearAmount} min="0.05" max="1" step="0.05" />
                      <SliderRow label="Band:" title="How tall each torn strip is, in pixels." value={scanTearBand} onChange={setScanTearBand} min="1" max="16" step="1" />
                    </>
                  )}
                  {glitchMode === 'rows' && (
                    <>
                      <SliderRow label="Length:" title="How far each streak runs, as a share of the frame." value={rowSmearLength} onChange={setRowSmearLength} min="5" max="100" step="1" />
                      <SliderRow label="Amount:" title="How many of the bands get smeared." value={rowSmearAmount} onChange={setRowSmearAmount} min="0.1" max="1" step="0.05" />
                      <TabGrid ariaLabel="rowSmearDirection" value={rowSmearDirection} onChange={setRowSmearDirection} options={[{ id: 'horizontal', label: 'Horz' }, { id: 'vertical', label: 'Vert' }]} />
                      <SliderRow label="Smear Speed:" title="How fast the streaks shift. Zero freezes them." value={rowSmearSpeed} onChange={setRowSmearSpeed} min="0" max="3" step="0.1" />
                    </>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('grain') && (
                <EffectSection id="grain" label="Grain" isMulti={isMulti} expanded={!collapsedEffects.has('grain')} onToggle={toggleEffectCollapsed}>
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Type:</label>
                    <TabGrid ariaLabel="grainType" value={grainType} onChange={setGrainType} options={[{ id: 'fine', label: 'Fine' }, { id: 'medium', label: 'Med' }, { id: 'coarse', label: 'Coarse' }, { id: 'film', label: 'Film' }]} />
                  </div>
                  <SliderRow label="Intensity:" value={grainIntensity} onChange={setGrainIntensity} min="0" max="1" step="0.01" />
                  <SliderRow label="Size:" value={grainSize} onChange={setGrainSize} min="1" max="6" step="1" />
                  <SliderRow label="Crackle:" value={dustCrackleIntensity} onChange={setDustCrackleIntensity} min="0" max="1" step="0.05" />
                  {dustCrackleIntensity > 0 && (
                    <>
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-[10px] text-white whitespace-nowrap">Crack Color:</label>
                        <input
                          type="color"
                          value={dustCrackleColor}
                          onChange={(e) => setDustCrackleColor(e.target.value)}
                          className="w-12 h-6 rounded cursor-pointer"
                        />
                      </div>
                    </>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('grid-effect') && (
                <EffectSection id="grid-effect" label="Grid" isMulti={isMulti} expanded={!collapsedEffects.has('grid-effect')} onToggle={toggleEffectCollapsed}>
                  <div className="flex items-center gap-1">
                    <label className="text-[10px] text-white whitespace-nowrap">Rotate:</label>
                    <TabGrid ariaLabel="gridRotationDirection" value={gridRotationDirection} onChange={setGridRotationDirection} options={[{ id: 'none', label: 'OFF' }, { id: 'clockwise', label: '⟳', title: 'Clockwise', aria: 'Clockwise' }, { id: 'counterclockwise', label: '⟲', title: 'Counterclockwise', aria: 'Counterclockwise' }, { id: 'sway', label: '⇄', title: 'Sway back and forth', aria: 'Sway' }]} />
                  </div>
                  {gridRotationDirection !== 'none' && (
                    <SliderRow label="Speed:" title="How fast the grid spins" value={gridEffectSpeed} onChange={setGridEffectSpeed} min="0.1" max="4" step="0.1" />
                  )}
                  <StepperRow label="Sides" value={gridSides} onChange={setGridSides} min={1} max={10} />
                  <SliderRow label="Rows:" value={gridRows} onChange={setGridRows} min="2" max="50" />
                  <SliderRow label="Columns:" value={gridColumns} onChange={setGridColumns} min="2" max="50" />
                  {/* Grid Effect Shape Size Control */}
                  <SliderRow label="Size:" value={gridShapeSize} onChange={setGridShapeSize} min={1} max={100} step={1} />
                </EffectSection>
              )}
              {activeEffects.includes('halftone') && (
                <EffectSection id="halftone" label="Halftone" isMulti={isMulti} expanded={!collapsedEffects.has('halftone')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Dot Size:" value={halftoneSize} onChange={setHalftoneSize} min="2" max="200" />
                  {halftoneMove && (
                    <SliderRow label="Move Speed:" title="How fast the dots drift while Move is on" value={halftoneMoveSpeed} onChange={setHalftoneMoveSpeed} min="0.1" max="4" step="0.1" />
                  )}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <label className="text-[10px] text-white whitespace-nowrap">Move:</label>
                      <Switch on={halftoneMove} onChange={setHalftoneMove} label="Halftone move" />
                    </div>
                    <div className="flex items-center gap-1">
                      <label className="text-[10px] text-white whitespace-nowrap">CMYK:</label>
                      <Switch on={halftoneCMYK} onChange={setHalftoneCMYK} label="Halftone CMYK" />
                    </div>
                  </div>
                </EffectSection>
              )}
              {activeEffects.includes('engrave') && (
                <EffectSection id="engrave" label="Engrave" isMulti={isMulti} expanded={!collapsedEffects.has('engrave')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Engrave looks" value={null} onChange={(name) => applyLook(ENGRAVE_LOOKS.find(l => l.name === name)!.values)} options={ENGRAVE_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <SliderRow label="Spacing:" title="The gap between lines, in pixels. Wider lines are drawn thicker." value={engraveSpacing} onChange={setEngraveSpacing} min="3" max="24" step="1" />
                  <SliderRow label="Angle:" title="Which way the lines run, in degrees." value={engraveAngle} onChange={setEngraveAngle} min="0" max="180" step="5" />
                  <SliderRow label="Floor:" title="A minimum line weight, so dark parts of the picture still show faint lines. 0 leaves them empty." value={engraveFloor} onChange={setEngraveFloor} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('heat-halo') && (
                <EffectSection id="heat-halo" label="Heat Halo" isMulti={isMulti} expanded={!collapsedEffects.has('heat-halo')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Heat Halo looks" value={null} onChange={(name) => applyLook(HEAT_HALO_LOOKS.find(l => l.name === name)!.values)} options={HEAT_HALO_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="heatHaloMode" value={heatHaloMode} onChange={setHeatHaloMode} options={[{ id: 'glow', label: 'Glow' }, { id: 'mirror', label: 'Mirror' }]} />
                  <SliderRow label="Size:" title="How far the colored halo spreads around each bright shape." value={heatHaloSize} onChange={setHeatHaloSize} min="6" max="80" step="1" />
                  <SliderRow label="Glow:" title="How strongly the halo is colored. Low leaves it pale." value={heatHaloGlow} onChange={setHeatHaloGlow} min="0.2" max="1.5" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('thin-film') && (
                <EffectSection id="thin-film" label="Thin Film" isMulti={isMulti} expanded={!collapsedEffects.has('thin-film')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Thin Film looks" value={null} onChange={(name) => applyLook(THIN_FILM_LOOKS.find(l => l.name === name)!.values)} options={THIN_FILM_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="thinFilmMode" value={thinFilmMode} onChange={setThinFilmMode} options={[{ id: 'edges', label: 'Edges' }, { id: 'full', label: 'Full' }]} />
                  <SliderRow label="Strength:" title="How strongly the rainbow film shows." value={thinFilmStrength} onChange={setThinFilmStrength} min="0.1" max="1" step="0.05" />
                  <SliderRow label="Bands:" title="How many rainbow bands cross each shape. High gives fine bands." value={thinFilmScale} onChange={setThinFilmScale} min="0.4" max="3" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('floor') && (
                <EffectSection id="floor" label="Floor" isMulti={isMulti} expanded={!collapsedEffects.has('floor')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Floor looks" value={null} onChange={(name) => applyLook(FLOOR_LOOKS.find(l => l.name === name)!.values)} options={FLOOR_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="floorMode" value={floorMode} onChange={setFloorMode} options={[{ id: 'sharp', label: 'Sharp' }, { id: 'soft', label: 'Soft' }]} />
                  <SliderRow label="Horizon:" title="Where the floor starts, from the top of the picture." value={floorHorizon} onChange={setFloorHorizon} min="0.35" max="0.9" step="0.01" />
                  <SliderRow label="Reach:" title="How far the reflection reaches before it fades to black." value={floorFade} onChange={setFloorFade} min="0.1" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('vanish') && (
                <EffectSection id="vanish" label="Vanish" isMulti={isMulti} expanded={!collapsedEffects.has('vanish')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Vanish looks" value={null} onChange={(name) => applyLook(VANISH_LOOKS.find(l => l.name === name)!.values)} options={VANISH_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="vanishMode" value={vanishMode} onChange={setVanishMode} options={[{ id: 'floor', label: 'Floor' }, { id: 'tunnel', label: 'Tunnel' }]} />
                  <SliderRow label="Depth:" title="How steeply the picture runs away to the horizon. High stretches it further." value={vanishDepth} onChange={setVanishDepth} min="0.3" max="2" step="0.1" />
                  <SliderRow label="Scroll:" title="How fast the picture slides toward you. Zero holds it still." value={vanishScroll} onChange={setVanishScroll} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('slats') && (
                <EffectSection id="slats" label="Slats" isMulti={isMulti} expanded={!collapsedEffects.has('slats')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Slats looks" value={null} onChange={(name) => applyLook(SLATS_LOOKS.find(l => l.name === name)!.values)} options={SLATS_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="slatsMode" value={slatsMode} onChange={setSlatsMode} options={[{ id: 'slide', label: 'Slide' }, { id: 'tilt', label: 'Tilt' }]} />
                  <SliderRow label="Count:" title="How many slats the picture is cut into." value={slatsCount} onChange={setSlatsCount} min="6" max="64" step="1" />
                  <SliderRow label="Shift:" title="How far each slat slides sideways, or how far the slats turn." value={slatsShift} onChange={setSlatsShift} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('point-bloom') && (
                <EffectSection id="point-bloom" label="Point Bloom" isMulti={isMulti} expanded={!collapsedEffects.has('point-bloom')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Point Bloom looks" value={null} onChange={(name) => applyLook(POINT_BLOOM_LOOKS.find(l => l.name === name)!.values)} options={POINT_BLOOM_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="pointBloomMode" value={pointBloomMode} onChange={setPointBloomMode} options={[{ id: 'glow', label: 'Glow' }, { id: 'rings', label: 'Rings' }]} />
                  <SliderRow label="Size:" title="How far apart the points sit, in pixels. Small makes a fine dust of light; large makes big beads." value={pointBloomSize} onChange={setPointBloomSize} min="4" max="28" step="1" />
                  <SliderRow label="Glow:" title="How much the points bloom into a soft halo. Zero leaves crisp points on black." value={pointBloomGlow} onChange={setPointBloomGlow} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('checker-warp') && (
                <EffectSection id="checker-warp" label="Checker Warp" isMulti={isMulti} expanded={!collapsedEffects.has('checker-warp')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Checker Warp looks" value={null} onChange={(name) => applyLook(CHECKER_WARP_LOOKS.find(l => l.name === name)!.values)} options={CHECKER_WARP_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="checkerMode" value={checkerMode} onChange={setCheckerMode} options={[{ id: 'cut', label: 'Cut' }, { id: 'invert', label: 'Invert' }]} />
                  <SliderRow label="Size:" title="How big each square of the checkerboard is, in pixels." value={checkerSize} onChange={setCheckerSize} min="24" max="160" step="2" />
                  <SliderRow label="Warp:" title="How far the board is bent by the slow flow. Zero leaves a plain checkerboard." value={checkerWarp} onChange={setCheckerWarp} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('droste') && (
                <EffectSection id="droste" label="Droste" isMulti={isMulti} expanded={!collapsedEffects.has('droste')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Droste looks" value={null} onChange={(name) => applyLook(DROSTE_LOOKS.find(l => l.name === name)!.values)} options={DROSTE_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="drosteMode" value={drosteMode} onChange={setDrosteMode} options={[{ id: 'spiral', label: 'Spiral' }, { id: 'flat', label: 'Flat' }]} />
                  <SliderRow label="Shrink:" title="How much smaller each nested copy is. Low drops away fast; high makes a long hall of copies." value={drosteShrink} onChange={setDrosteShrink} min="0.3" max="0.85" step="0.05" />
                  <SliderRow label="Twist:" title="How far each nested copy is turned, in degrees. Zero stacks them straight." value={drosteTwist} onChange={setDrosteTwist} min="-90" max="90" step="1" />
                  <SliderRow label="Speed:" title="How fast the picture falls into itself. Zero holds still." value={drosteSpeed} onChange={setDrosteSpeed} min="0" max="100" step="1" />
                </EffectSection>
              )}
              {activeEffects.includes('shatter') && (
                <EffectSection id="shatter" label="Shatter" isMulti={isMulti} expanded={!collapsedEffects.has('shatter')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Shatter looks" value={null} onChange={(name) => applyLook(SHATTER_LOOKS.find(l => l.name === name)!.values)} options={SHATTER_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="shatterMode" value={shatterMode} onChange={setShatterMode} options={[{ id: 'cells', label: 'Cells' }, { id: 'shards', label: 'Shards' }]} />
                  <SliderRow label="Cells:" title="How many pieces across the picture breaks into." value={shatterCells} onChange={setShatterCells} min="3" max="20" step="1" />
                  <SliderRow label="Scatter:" title="How far the pieces fly apart at the peak of a break." value={shatterScatter} onChange={setShatterScatter} min="0" max="1" step="0.05" />
                  <SliderRow label="Pace:" title="Seconds between breaks when nothing is playing. With audio on, each kick also breaks it." value={shatterPace} onChange={setShatterPace} min="2" max="20" step="1" />
                </EffectSection>
              )}
              {activeEffects.includes('track') && (
                <EffectSection id="track" label="Track" isMulti={isMulti} expanded={!collapsedEffects.has('track')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Track looks" value={null} onChange={(name) => applyLook(TRACK_LOOKS.find(l => l.name === name)!.values)} options={TRACK_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="trackMode" value={trackMode} onChange={setTrackMode} options={[{ id: 'brackets', label: 'Brackets' }, { id: 'rings', label: 'Rings' }]} />
                  <SliderRow label="Threshold:" title="How bright a spot has to be before it gets a marker. Lower finds more." value={trackThreshold} onChange={setTrackThreshold} min="0.2" max="0.95" step="0.05" />
                  <SliderRow label="Markers:" title="The most markers on screen at once." value={trackCount} onChange={setTrackCount} min="1" max="12" step="1" />
                  <SliderRow label="Size:" title="How big each marker is." value={trackSize} onChange={setTrackSize} min="0.5" max="2" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('glass-lens') && (
                <EffectSection id="glass-lens" label="Glass Lens" isMulti={isMulti} expanded={!collapsedEffects.has('glass-lens')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Glass Lens looks" value={null} onChange={(name) => applyLook(GLASS_LENS_LOOKS.find(l => l.name === name)!.values)} options={GLASS_LENS_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="glassLensMode" value={glassLensMode} onChange={setGlassLensMode} options={[{ id: 'ball', label: 'Ball' }, { id: 'flower', label: 'Flower' }]} />
                  <SliderRow label="Size:" title="How big each lens is, as a share of the screen." value={glassLensSize} onChange={setGlassLensSize} min="12" max="60" step="1" />
                  <SliderRow label="Power:" title="How strongly the glass bends the picture." value={glassLensPower} onChange={setGlassLensPower} min="0" max="1" step="0.05" />
                  <SliderRow label="Drift:" title="How fast the lenses drift. Zero holds them still." value={glassLensDrift} onChange={setGlassLensDrift} min="0" max="2" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('tile-wall') && (
                <EffectSection id="tile-wall" label="Tile Wall" isMulti={isMulti} expanded={!collapsedEffects.has('tile-wall')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Tile Wall looks" value={null} onChange={(name) => applyLook(TILE_WALL_LOOKS.find(l => l.name === name)!.values)} options={TILE_WALL_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="tileWallMode" value={tileWallMode} onChange={setTileWallMode} options={[{ id: 'same', label: 'Same' }, { id: 'mix', label: 'Mix' }]} />
                  <SliderRow label="Grid:" title="Tiles across and down." value={tileWallGrid} onChange={setTileWallGrid} min="2" max="6" step="1" />
                  <SliderRow label="Gap:" title="Space between tiles, in pixels." value={tileWallGap} onChange={setTileWallGap} min="0" max="12" step="1" />
                  <SliderRow label="Spread:" title="How different the tiles are from each other in timing and color." value={tileWallSpread} onChange={setTileWallSpread} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('row-slide') && (
                <EffectSection id="row-slide" label="Row Slide" isMulti={isMulti} expanded={!collapsedEffects.has('row-slide')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Row Slide looks" value={null} onChange={(name) => applyLook(ROW_SLIDE_LOOKS.find(l => l.name === name)!.values)} options={ROW_SLIDE_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="rowSlideMode" value={rowSlideMode} onChange={setRowSlideMode} options={[{ id: 'rows', label: 'Rows' }, { id: 'columns', label: 'Columns' }]} />
                  <SliderRow label="Strips:" title="How many strips the picture is cut into." value={rowSlideCount} onChange={setRowSlideCount} min="3" max="24" step="1" />
                  <SliderRow label="Speed:" title="How fast the strips slide. Zero holds them still." value={rowSlideSpeed} onChange={setRowSlideSpeed} min="0" max="2" step="0.1" />
                  <SliderRow label="Stagger:" title="How different the strips speeds are from each other." value={rowSlideStagger} onChange={setRowSlideStagger} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('layer') && (
                <EffectSection id="layer" label="Layer" isMulti={isMulti} expanded={!collapsedEffects.has('layer')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Layer looks" value={null} onChange={(name) => applyLook(LAYER_LOOKS.find(l => l.name === name)!.values)} options={LAYER_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="layerMode" value={layerMode} onChange={setLayerMode} options={[{ id: 'screen', label: 'Screen' }, { id: 'multiply', label: 'Multiply' }]} />
                  <SliderRow label="Style:" title="Which gradient is laid over: 1 Light Rails, 2 Prism Spokes, 3 Starfield, 4 Beams, 5 Phyllotaxis, 6 Facet Drift, 7 Epicycle, 8 Wire Reveal. It uses your palette read backwards." value={layerStyle} onChange={setLayerStyle} min="1" max="8" step="1" />
                  <SliderRow label="Opacity:" title="How strongly the second gradient shows." value={layerOpacity} onChange={setLayerOpacity} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('layersplit') && (
                <EffectSection id="layersplit" label="Layer Split" isMulti={isMulti} expanded={!collapsedEffects.has('layersplit')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Layer Split looks" value={null} onChange={(name) => applyLook(LAYER_SPLIT_LOOKS.find(l => l.name === name)!.values)} options={LAYER_SPLIT_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="splitMode" value={splitMode} onChange={setSplitMode} options={[{ id: 'bars', label: 'Bars' }, { id: 'diagonal', label: 'Diagonal' }]} />
                  <SliderRow label="Style:" title="Which gradient shows through: 1 Light Rails, 2 Prism Spokes, 3 Starfield, 4 Beams, 5 Phyllotaxis, 6 Facet Drift, 7 Epicycle, 8 Wire Reveal. It uses your palette read backwards." value={splitStyle} onChange={setSplitStyle} min="1" max="8" step="1" />
                  <SliderRow label="Size:" title="How much of the frame the second gradient covers: thin stripes or a wide band." value={splitSize} onChange={setSplitSize} min="0.05" max="1" step="0.05" />
                  <SliderRow label="Opacity:" title="How strongly the second gradient shows where it is cut in." value={splitOpacity} onChange={setSplitOpacity} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('backdrop') && (
                <EffectSection id="backdrop" label="Backdrop" isMulti={isMulti} expanded={!collapsedEffects.has('backdrop')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Backdrop looks" value={null} onChange={(name) => applyLook(BACKDROP_LOOKS.find(l => l.name === name)!.values)} options={BACKDROP_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="backdropMode" value={backdropMode} onChange={setBackdropMode} options={[{ id: 'glow', label: 'Glow' }, { id: 'tint', label: 'Tint' }]} />
                  <SliderRow label="Theme:" title="Which backdrop: 1 Glass, 2 Dawn, 3 Dusk, 4 Aurora, 5 Grove, 6 Ember. It is separate from your palette, so you can swap moods without changing colors." value={backdropTheme} onChange={setBackdropTheme} min="1" max="6" step="1" />
                  <SliderRow label="Amount:" title="How strongly the backdrop shows." value={backdropAmount} onChange={setBackdropAmount} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('frostglass') && (
                <EffectSection id="frostglass" label="Frosted Glass" isMulti={isMulti} expanded={!collapsedEffects.has('frostglass')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Frosted Glass looks" value={null} onChange={(name) => applyLook(FROST_LOOKS.find(l => l.name === name)!.values)} options={FROST_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="frostMode" value={frostMode} onChange={setFrostMode} options={[{ id: 'frosted', label: 'Frosted' }, { id: 'milky', label: 'Milky' }]} />
                  <SliderRow label="Blur:" title="How soft the glass is." value={frostBlur} onChange={setFrostBlur} min="0" max="1" step="0.05" />
                  <SliderRow label="Amount:" title="How much of the frosted picture replaces the sharp one." value={frostAmount} onChange={setFrostAmount} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('pedal') && (
                <EffectSection id="pedal" label="Pedal" isMulti={isMulti} expanded={!collapsedEffects.has('pedal')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Pedal looks" value={null} onChange={(name) => applyLook(PEDAL_LOOKS.find(l => l.name === name)!.values)} options={PEDAL_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="pedalMode" value={pedalMode} onChange={setPedalMode} options={[{ id: 'warm', label: 'Warm' }, { id: 'cold', label: 'Cold' }]} />
                  <SliderRow label="Bias:" title="Lifts the blacks and tints them, warm or cold. Up high the whole picture goes milky." value={pedalBias} onChange={setPedalBias} min="0" max="1" step="0.05" />
                  <SliderRow label="Gain:" title="Pushes contrast and punch: darks go deeper, lights burn." value={pedalGain} onChange={setPedalGain} min="0" max="1" step="0.05" />
                  <SliderRow label="Feedback:" title="Feeds the last frame back in, slightly bigger and turned, so bright parts smear into trails and tunnels." value={pedalFeedback} onChange={setPedalFeedback} min="0" max="1" step="0.05" />
                                  <PedalKnobs />
                </EffectSection>
              )}
              {activeEffects.includes('pixelsort') && (
                <EffectSection id="pixelsort" label="Pixel Sort" isMulti={isMulti} expanded={!collapsedEffects.has('pixelsort')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Pixel Sort looks" value={null} onChange={(name) => applyLook(PIXEL_SORT_LOOKS.find(l => l.name === name)!.values)} options={PIXEL_SORT_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="Direction" value={pixelSortAxis} onChange={setPixelSortAxis} options={[{ id: 'across', label: 'Across' }, { id: 'down', label: 'Down' }]} />
                  <TabGrid ariaLabel="Tones" value={pixelSortTones} onChange={setPixelSortTones} options={[{ id: 'lights', label: 'Lights' }, { id: 'darks', label: 'Darks' }]} />
                  <SliderRow label="Reach:" title="How much of the picture gets sorted, starting from its lightest or darkest parts." value={pixelSortReach} onChange={setPixelSortReach} min="0" max="1" step="0.05" />
                  <SliderRow label="Length:" title="How long the streaks can get." value={pixelSortLength} onChange={setPixelSortLength} min="0" max="1" step="0.05" />
                  <SliderRow label="Drift:" title="How fast the streaks slide along. At 0 they only move when the picture does." value={pixelSortDrift} onChange={setPixelSortDrift} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('rainwindow') && (
                <EffectSection id="rainwindow" label="Rain Window" isMulti={isMulti} expanded={!collapsedEffects.has('rainwindow')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Rain Window looks" value={null} onChange={(name) => applyLook(RAIN_LOOKS.find(l => l.name === name)!.values)} options={RAIN_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="Rain" value={rainMode} onChange={setRainMode} options={[{ id: 'beads', label: 'Beads' }, { id: 'running', label: 'Running' }]} />
                  <SliderRow label="Amount:" title="How much water is on the glass." value={rainAmount} onChange={setRainAmount} min="0" max="1" step="0.05" />
                  <SliderRow label="Fog:" title="How misted the glass is. Running drops wipe it clear." value={rainFog} onChange={setRainFog} min="0" max="1" step="0.05" />
                  <SliderRow label="Speed:" title="How fast the drops run, form and dry." value={rainSpeed} onChange={setRainSpeed} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('signalloss') && (
                <EffectSection id="signalloss" label="Signal Loss" isMulti={isMulti} expanded={!collapsedEffects.has('signalloss')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Signal Loss looks" value={null} onChange={(name) => applyLook(SIGNAL_LOSS_LOOKS.find(l => l.name === name)!.values)} options={SIGNAL_LOSS_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="lossMode" value={lossMode} onChange={setLossMode} options={[{ id: 'tape', label: 'Tape' }, { id: 'broadcast', label: 'Broadcast' }]} />
                  <SliderRow label="Slip:" title="How many bands tear loose and how far they slip sideways." value={lossSlip} onChange={setLossSlip} min="0" max="1" step="0.05" />
                  <SliderRow label="Static:" title="How much dropout and snow creeps across the picture." value={lossStatic} onChange={setLossStatic} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('screenshot') && (
                <EffectSection id="screenshot" label="Filmed Screen" isMulti={isMulti} expanded={!collapsedEffects.has('screenshot')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Filmed Screen looks" value={null} onChange={(name) => applyLook(SCREEN_LOOKS.find(l => l.name === name)!.values)} options={SCREEN_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="screenMode" value={screenMode} onChange={setScreenMode} options={[{ id: 'slow', label: 'Slow' }, { id: 'fast', label: 'Fast' }]} />
                  <SliderRow label="Roll Bar:" title="How dark the refresh bar rolling up the picture is." value={screenBar} onChange={setScreenBar} min="0" max="1" step="0.05" />
                  <SliderRow label="Exposure:" title="How much the camera pumps the brightness up and down as it hunts." value={screenPump} onChange={setScreenPump} min="0" max="1" step="0.05" />
                  <SliderRow label="Vignette:" title="How far the corners fall into shadow, like a phone lens." value={screenVignette} onChange={setScreenVignette} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('focushunt') && (
                <EffectSection id="focushunt" label="Focus Hunt" isMulti={isMulti} expanded={!collapsedEffects.has('focushunt')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Focus Hunt looks" value={null} onChange={(name) => applyLook(HUNT_LOOKS.find(l => l.name === name)!.values)} options={HUNT_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="huntMode" value={huntMode} onChange={setHuntMode} options={[{ id: 'smooth', label: 'Smooth' }, { id: 'snappy', label: 'Snappy' }]} />
                  <SliderRow label="Blur:" title="How far out of focus it drifts." value={huntBlur} onChange={setHuntBlur} min="0" max="1" step="0.05" />
                  <SliderRow label="Pace:" title="How quickly it hunts back and forth." value={huntPace} onChange={setHuntPace} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('impasto') && (
                <EffectSection id="impasto" label="Impasto" isMulti={isMulti} expanded={!collapsedEffects.has('impasto')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="impastoMode" value={impastoMode} onChange={setImpastoMode} options={[{ id: 'paint', label: 'Paint' }, { id: 'bevel', label: 'Bevel' }]} />
                  {impastoMode === 'bevel' && (
                    <>
                      <TabGrid ariaLabel="Bevel looks" value={null} onChange={(name) => applyLook(BEVEL_LOOKS.find(l => l.name === name)!.values)} options={BEVEL_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                    <SliderRow label="Fringe:" title="How far the colors split into a thin rainbow along each beveled edge. Bevel mode only." value={impastoFringe} onChange={setImpastoFringe} min="0" max="1" step="0.05" />
                    </>
                  )}
                  <SliderRow label="Strength:" value={impastoStrength} onChange={setImpastoStrength} min="1" max="7" step="0.1" />
                  <AngleDial label="Light Angle" value={impastoLightAngle} onChange={setImpastoLightAngle} max={359} />
                  <SliderRow label="Speed:" title="How fast the light turns by itself. Zero keeps the Light Angle fixed." value={effectSpeeds.impasto} onChange={(v) => setEffectSpeed('impasto', v)} min="0" max="4" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('invert') && (
                <EffectSection id="invert" label="Invert" isMulti={isMulti} expanded={!collapsedEffects.has('invert')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Amount:" title="How far toward a full invert." value={invertAmount} onChange={setInvertAmount} min="0" max="1" step="0.05" />
                  <SliderRow label="Strobe:" title="Flips the whole frame between normal and inverted, from slow to about three times a second. Off when Reduce flashing is on. Shuffle never turns it on." value={invertStrobe} onChange={setInvertStrobe} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('kaleidoscope') && (
                <EffectSection id="kaleidoscope" label="Kaleido" isMulti={isMulti} expanded={!collapsedEffects.has('kaleidoscope')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Segments:" value={kaleidoscopeSegments} onChange={setKaleidoscopeSegments} min="2" max="50" />
                </EffectSection>
              )}
              {activeEffects.includes('liquid') && (
                <EffectSection id="liquid" label="Liquid" isMulti={isMulti} expanded={!collapsedEffects.has('liquid')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Strength:" value={liquidStrength} onChange={setLiquidStrength} min="0" max="100" />
                  <SliderRow label="Scale:" value={liquidScale} onChange={setLiquidScale} min="0.5" max="10" step="0.5" />
                  <SliderRow label="Speed:" title="How fast the liquid flows" value={liquidSpeed} onChange={setLiquidSpeed} min="0.1" max="4" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('mirror') && (
                <EffectSection id="mirror" label="Mirror" isMulti={isMulti} expanded={!collapsedEffects.has('mirror')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="mirrorMode" value={mirrorMode} onChange={setMirrorMode} options={[{ id: 'horizontal', label: 'Horizontal' }, { id: 'vertical', label: 'Vertical' }, { id: 'grid', label: 'Grid' }, { id: 'quad', label: 'Quad' }]} />
                  {mirrorMode === 'grid' && (
                    <StepperRow label="Tiles" value={mirrorTileCount} onChange={setMirrorTileCount} min={2} max={16} />
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('neon-edges') && (
                <EffectSection id="neon-edges" label="Neon Edges" isMulti={isMulti} expanded={!collapsedEffects.has('neon-edges')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Strength:" title="How easily an edge lights up." value={neonStrength} onChange={setNeonStrength} min="0.5" max="4" step="0.1" />
                  <SliderRow label="Glow:" title="How far the lines glow." value={neonGlow} onChange={setNeonGlow} min="0" max="20" step="1" />
                  <SliderRow label="Dim:" title="How dark the rest of the frame goes." value={neonDim} onChange={setNeonDim} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('nested-frames') && (
                <EffectSection id="nested-frames" label="Nested Frames" isMulti={isMulti} expanded={!collapsedEffects.has('nested-frames')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Frames:" title="How many inset copies are stacked." value={nestedFramesCount} onChange={setNestedFramesCount} min="1" max="14" step="1" />
                  <SliderRow label="Shrink:" title="How much smaller each copy is than the one around it." value={nestedFramesShrink} onChange={setNestedFramesShrink} min="0.5" max="0.95" step="0.01" />
                  <SliderRow label="Point X:" title="Where the copies converge, left to right." value={nestedFramesX} onChange={setNestedFramesX} min="0" max="100" step="1" />
                  <SliderRow label="Point Y:" title="Where the copies converge, top to bottom." value={nestedFramesY} onChange={setNestedFramesY} min="0" max="100" step="1" />
                  <SliderRow label="Speed:" title="How fast the copies stream toward the point. Zero freezes them." value={nestedFramesSpeed} onChange={setNestedFramesSpeed} min="0" max="3" step="0.1" />
                  <SliderRow label="Twist:" title="How much each copy is turned more than the one around it." value={nestedFramesTwist} onChange={setNestedFramesTwist} min="0" max="45" step="1" />
                </EffectSection>
              )}
              {activeEffects.includes('oil-paint') && (
                <EffectSection id="oil-paint" label="Oil Paint" isMulti={isMulti} expanded={!collapsedEffects.has('oil-paint')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Brush Size:" value={oilPaintRadius} onChange={setOilPaintRadius} min="1" max="6" step="1" />
                  <SliderRow label="Detail:" value={oilPaintLevels} onChange={setOilPaintLevels} min="8" max="40" step="1" />
                </EffectSection>
              )}
              {activeEffects.includes('photo') && (
                <EffectSection id="photo" label="Photo" isMulti={isMulti} expanded={!collapsedEffects.has('photo')} onToggle={toggleEffectCollapsed}>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handlePhotoFileClick}
                      className="flex-1 px-2 py-1 text-[10px] font-semibold bg-wav-hover text-white hover:bg-wav-active transition-all truncate"
                      title={photoFileName || 'Upload a photo or a video'}
                    >{photoFileName ? `📷 ${photoFileName}` : 'Upload Photo or Video…'}</button>
                  </div>
                  {isCameraSupported() && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => (cameraFacing ? stopCameraSource() : startCameraSource('user'))}
                        className="flex-1 px-2 py-1 text-[10px] font-semibold bg-wav-hover text-white hover:bg-wav-active transition-all truncate"
                        title={cameraFacing ? 'Turn the camera off' : 'Use the camera as the picture, live'}
                      >{cameraFacing ? 'Stop camera' : 'Use camera'}</button>
                      {cameraFacing && (
                        <button
                          onClick={() => startCameraSource(cameraFacing === 'user' ? 'environment' : 'user')}
                          className="px-2 py-1 text-[10px] font-semibold bg-wav-hover text-white hover:bg-wav-active transition-all"
                          title="Switch between the front and back camera"
                        >Flip</button>
                      )}
                    </div>
                  )}
                  <TabGrid ariaLabel="photoBlendMode" value={photoBlendMode} onChange={setPhotoBlendMode} options={[{ id: 'overlay', label: 'Overlay' }, { id: 'multiply', label: 'Multiply' }, { id: 'screen', label: 'Screen' }, { id: 'source-over', label: 'Normal' }]} />
                  <SliderRow label="Opacity:" value={photoOpacity} onChange={setPhotoOpacity} min="0" max="100" />
                  <LookStrip value={photoLook} onChange={setPhotoLook} getSource={getPhotoSource} />
                  <span className="text-[10px] text-wav-text-3 pt-0.5" title="Five controls that shape the look">Look console</span>
                  <SliderRow label="Strength:" title="How strongly the look bends the picture." value={photoLookAmount} onChange={setPhotoLookAmount} min="0" max="1" step="0.05" />
                  <SliderRow label="Carrier size:" title="How coarse the lines and bands of the look are." value={photoLookSize} onChange={setPhotoLookSize} min="0.5" max="3" step="0.1" />
                  <SliderRow label="Color phase:" title="Tints the picture with one color that turns around the color wheel as you move it. Zero leaves the colors alone." value={photoLookPhase} onChange={setPhotoLookPhase} min="0" max="1" step="0.01" />
                  <SliderRow label="Chroma:" title="How vivid the colors are. 1 leaves them as they are, lower fades toward gray, higher pushes them harder." value={photoLookChroma} onChange={setPhotoLookChroma} min="0" max="2" step="0.05" />
                  <SliderRow label="Glow:" title="A soft halo of light around the bright parts of the look." value={photoLookGlow} onChange={setPhotoLookGlow} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('pixelate') && (
                <EffectSection id="pixelate" label="Pixelate" isMulti={isMulti} expanded={!collapsedEffects.has('pixelate')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="pixelShape" value={pixelShape} onChange={setPixelShape} options={[{ id: 'square', label: 'Square' }, { id: 'diamond', label: 'Diamond' }, { id: 'hex', label: 'Hex' }, { id: 'dot', label: 'Dot' }]} />
                  <SliderRow label="Size:" value={pixelSize} onChange={setPixelSize} min="5" max="200" />
                </EffectSection>
              )}
              {activeEffects.includes('polar-warp') && (
                <EffectSection id="polar-warp" label="Polar Warp" isMulti={isMulti} expanded={!collapsedEffects.has('polar-warp')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="polarMode" value={polarMode} onChange={setPolarMode} options={[{ id: 'tunnel', label: 'Tunnel' }, { id: 'unwrap', label: 'Unwrap' }]} />
                  <SliderRow label="Repeat:" title="How many times the picture is tiled around the point." value={polarRepeat} onChange={setPolarRepeat} min="1" max="6" step="1" />
                  <SliderRow label="Twist:" title="How much the tiling spirals." value={polarTwist} onChange={setPolarTwist} min="0" max="1" step="0.05" />
                  <SliderRow label="Point X:" title="The center of the warp, left to right." value={polarX} onChange={setPolarX} min="0" max="100" step="1" />
                  <SliderRow label="Point Y:" title="The center of the warp, top to bottom." value={polarY} onChange={setPolarY} min="0" max="100" step="1" />
                  <SliderRow label="Speed:" title="How fast the picture flows. Zero freezes it." value={polarSpeed} onChange={setPolarSpeed} min="0" max="3" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('posterize') && (
                <EffectSection id="posterize" label="Posterize" isMulti={isMulti} expanded={!collapsedEffects.has('posterize')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="posterizeMode" value={posterizeMode} onChange={setPosterizeMode} options={[{ id: 'levels', label: 'Levels' }, { id: 'palette', label: 'Palette' }]} />
                  {posterizeMode === 'levels' && (
                    <>
                      <StepperRow label="Levels" value={posterizeLevels} onChange={setPosterizeLevels} min={2} max={16} />
                    </>
                  )}
                  {posterizeMode === 'palette' && (
                    <>
                      <SliderRow label="Steps:" title="How many flat bands the brightness is split into." value={hardBandsSteps} onChange={setHardBandsSteps} min="2" max="12" step="1" />
                      <SliderRow label="Blend:" title="How much of the smooth palette mixes back in. Zero is fully flat bands." value={hardBandsBlend} onChange={setHardBandsBlend} min="0" max="1" step="0.05" />
                    </>
                  )}
                </EffectSection>
              )}
              {activeEffects.includes('quad-mosaic') && (
                <EffectSection id="quad-mosaic" label="Quad Mosaic" isMulti={isMulti} expanded={!collapsedEffects.has('quad-mosaic')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Quad_Mosaic looks" value={null} onChange={(name) => applyLook(QUAD_MOSAIC_LOOKS.find(l => l.name === name)!.values)} options={QUAD_MOSAIC_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <SliderRow label="Size:" title="The smallest block, in pixels. Busy areas split down to this size." value={quadSize} onChange={setQuadSize} min="4" max="24" step="1" />
                  <SliderRow label="Detail:" title="How readily blocks split. Low gives a few big flat blocks, high gives many small ones." value={quadDetail} onChange={setQuadDetail} min="0.05" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('shift') && (
                <EffectSection id="shift" label="Shift" isMulti={isMulti} expanded={!collapsedEffects.has('shift')} onToggle={toggleEffectCollapsed}>
                  <HueStrip label="Hue" value={colorShiftHue} onChange={setColorShiftHue} />
                </EffectSection>
              )}
              {activeEffects.includes('slit-scan') && (
                <EffectSection id="slit-scan" label="Slit-Scan" isMulti={isMulti} expanded={!collapsedEffects.has('slit-scan')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="slitScanDirection" value={slitScanDirection} onChange={setSlitScanDirection} options={[{ id: 'horizontal', label: 'Horz' }, { id: 'vertical', label: 'Vert' }, { id: 'radial', label: 'Radial' }, { id: 'circular', label: 'Circle' }]} />
                  <SliderRow label="Strength:" value={slitScanIntensity} onChange={setSlitScanIntensity} min="0.1" max="10" step="0.1" />
                  <SliderRow label="Speed:" title="How fast the scan evolves. Zero freezes it." value={slitScanSpeed} onChange={setSlitScanSpeed} min="0" max="4" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('smear') && (
                <EffectSection id="smear" label="Smear" isMulti={isMulti} expanded={!collapsedEffects.has('smear')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Smear looks" value={null} onChange={(name) => applyLook(SMEAR_LOOKS.find(l => l.name === name)!.values)} options={SMEAR_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <SliderRow label="Length:" title="How long the trails last before they fade." value={smearLength} onChange={setSmearLength} min="0.1" max="0.98" step="0.02" />
                  <SliderRow label="Distance:" title="How far the trail moves each frame, in pixels." value={smearDistance} onChange={setSmearDistance} min="1" max="24" step="1" />
                  <SliderRow label="Angle:" title="The direction the trails drift, in degrees." value={smearAngle} onChange={setSmearAngle} min="0" max="360" step="5" />
                </EffectSection>
              )}
              {activeEffects.includes('stipple') && (
                <EffectSection id="stipple" label="Stipple" isMulti={isMulti} expanded={!collapsedEffects.has('stipple')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Stipple looks" value={null} onChange={(name) => applyLook(STIPPLE_LOOKS.find(l => l.name === name)!.values)} options={STIPPLE_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <TabGrid ariaLabel="stippleMode" value={stippleMode} onChange={setStippleMode} options={[{ id: 'dust', label: 'Dust' }, { id: 'sparks', label: 'Sparks' }]} />
                  <SliderRow label="Size:" title="How big each dot of dust is, in pixels." value={stippleSize} onChange={setStippleSize} min="2" max="16" step="1" />
                  <SliderRow label="Density:" title="How much dust there is. Low leaves the picture mostly dark." value={stippleDensity} onChange={setStippleDensity} min="0.1" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('tile-puzzle') && (
                <EffectSection id="tile-puzzle" label="Tile Puzzle" isMulti={isMulti} expanded={!collapsedEffects.has('tile-puzzle')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="tilePuzzleEmpty" value={tilePuzzleEmpty} onChange={setTilePuzzleEmpty} options={[{ id: 'off', label: 'Full' }, { id: 'on', label: 'Empty slot' }]} />
                  <SliderRow label="Tiles:" title="How many tiles across and down." value={tilePuzzleCount} onChange={setTilePuzzleCount} min="2" max="10" step="1" />
                  <SliderRow label="Shuffle:" title="How many tiles move each time." value={tilePuzzleShuffle} onChange={setTilePuzzleShuffle} min="0.1" max="1" step="0.05" />
                  <SliderRow label="Turn:" title="How many tiles turn as they move." value={tilePuzzleRotate} onChange={setTilePuzzleRotate} min="0" max="1" step="0.05" />
                  <SliderRow label="Gap:" title="The seam between tiles." value={tilePuzzleGap} onChange={setTilePuzzleGap} min="0" max="12" step="1" />
                  <SliderRow label="Speed:" title="How often the tiles shuffle. Zero freezes them." value={tilePuzzleSpeed} onChange={setTilePuzzleSpeed} min="0" max="3" step="0.1" />
                </EffectSection>
              )}
              {activeEffects.includes('triangulate') && (
                <EffectSection id="triangulate" label="Triangulate" isMulti={isMulti} expanded={!collapsedEffects.has('triangulate')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Size:" value={triangleSize} onChange={setTriangleSize} min="10" max="200" />
                </EffectSection>
              )}
              {activeEffects.includes('vhs') && (
                <EffectSection id="vhs" label="VHS" isMulti={isMulti} expanded={!collapsedEffects.has('vhs')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="Vhs looks" value={null} onChange={(name) => applyLook(VHS_LOOKS.find(l => l.name === name)!.values)} options={VHS_LOOKS.map(l => ({ id: l.name, label: l.name }))} />
                  <SliderRow label="Intensity:" value={vhsGlitchIntensity} onChange={setVhsGlitchIntensity} min="0" max="1" step="0.05" />
                  <SliderRow label="Bleed:" title="How far color smears sideways off its edges." value={vhsBleed} onChange={setVhsBleed} min="0" max="1" step="0.05" />
                  <SliderRow label="Noise:" title="Tape snow over the whole picture." value={vhsNoise} onChange={setVhsNoise} min="0" max="1" step="0.05" />
                  <SliderRow label="Tracking:" title="The skewed, static-filled band along the bottom." value={vhsTracking} onChange={setVhsTracking} min="0" max="1" step="0.05" />
                  <SliderRow label="Dropouts:" title="Short white streaks where the tape lost the signal." value={vhsDropouts} onChange={setVhsDropouts} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('vignette') && (
                <EffectSection id="vignette" label="Vignette" isMulti={isMulti} expanded={!collapsedEffects.has('vignette')} onToggle={toggleEffectCollapsed}>
                  <TabGrid ariaLabel="vignetteMode" value={vignetteMode} onChange={setVignetteMode} options={[{ id: 'edge', label: 'Edge' }, { id: 'spotlight', label: 'Spotlight' }]} />
                  <SliderRow label="Spot size:" title="How wide the pool of light is. Spotlight mode only." value={vignetteSpotSize} onChange={setVignetteSpotSize} min="0.15" max="1" step="0.05" />
                  <SliderRow label="Roam speed:" title="How fast the light wanders over the picture. 0 holds it in the middle. Spotlight mode only." value={vignetteSpotSpeed} onChange={setVignetteSpotSpeed} min="0" max="2" step="0.1" />
                  <SliderRow label="Intensity:" value={vignetteStrength} onChange={setVignetteStrength} min="0" max="1" step="0.05" />
                </EffectSection>
              )}
              {activeEffects.includes('wave') && (
                <EffectSection id="wave" label="Wave" isMulti={isMulti} expanded={!collapsedEffects.has('wave')} onToggle={toggleEffectCollapsed}>
                  <SliderRow label="Strength:" value={waveDistortionStrength} onChange={setWaveDistortionStrength} min="5" max="100" />
                  <AngleDial label="Rotation" value={waveDistortionRotation} onChange={setWaveDistortionRotation} />
                </EffectSection>
              )}
            </div>
            </EffectOrderCtx.Provider>
            </EffectAreaCtx.Provider>
          </div>
          );
          return isMobile ? settingsSlot && createPortal(settings, settingsSlot) : settings;
        })()}

    </>
  );
};

export const EffectsTab = React.memo(EffectsTabInner);
