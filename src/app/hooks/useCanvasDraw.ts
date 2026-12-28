import { audioPitch, getPitchMode } from '../utils/audioPitch';
import { noteRestingValues } from '../utils/restingValues';
import { eqCalm } from '../utils/eqReact';
import { boundNow, moveSetting, hasSoundlessSource } from '../utils/modSources';
import { getSwitchTransition, pushOffsets, PUSH_MS, growRadius, GROW_MS } from './useSwitchTransition';
import { isFlashReduced } from './useReduceFlash';
import type { CanvasDrawParams, DrawCtx, EffectCtx } from './canvasDrawTypes';
import { useEffect, useRef } from 'react';
import { cutArea } from './effects/areaMask';
import { breakdownLive, breakdownWeight, drawBreakdownLabel } from '../utils/lookBreakdown';
import { MIX_OPERATION, canBeScene, hasLayersUnderEffects, isSceneInside } from '../utils/layers';
import { drawTitles, type TitleFrame } from './layers/drawTitles';
import { shapeOwner } from '../constants/styleShapeControls';
import { applySongCurves, songLive } from '../utils/songTimeline';
import { liveAmount, liveWeight } from '../utils/lookBlend';
import { getScratchCanvas } from '../utils/scratchCanvas';
import type { GradientType } from '../constants/gradientEffects';
import { setActivePaletteMap, shiftHueByTreble } from '../utils/color';
import { fillRadialGL } from './gradients/drawCanvasGradientGL';
import { exportSizing as exportRender } from '../utils/exportSizing';
import { smoothScale } from '../utils/smoothMode';
import { beginGLFrame, isHeavyGradient, setGLExportMode } from './gradients/glShared';
import { resolveModulationKey } from '../constants/modulatableParams';
import { publishLiveSpeeds } from '../constants/liveSpeeds';
import { canvasSizeScale, PIXEL_SIZED_SETTINGS } from '../utils/canvasScale';
import { EFFECT_SPEED_KEYS, effectSpeedsLive } from '../constants/effectSpeeds';
import {
  ALL_EFFECTS, AUDIO_GRADIENTS, AUDIO_EFFECTS, FULL_GRADIENT_TYPES,
  DEG_TO_RAD, TWO_PI, NO_DRAG_TYPES,
} from '../constants/gradientEffects';
import { pickRandomEmojiSet, splitGraphemes, EMOJI_PICKER_CATEGORIES } from '../constants/emojiPicker';
import { GRADIENT_DRAW_FNS } from './gradients/_registry';
import { getCalm, calmAudio, calmMotion } from './useCalm';
import { setTileWallSource } from './effects/tileWallSource';
import { EFFECT_DRAW_FNS } from './effects/_registry';
import { runGLEffectChain, type GLEffectStage } from './effects/glEffectPipeline';
import { detectLiquidGLSupport, getLiquidGLStage } from './effects/applyLiquidGL';
import { detectBlurGLSupport, getBlurZoomGLStage, getBlurRadialGLStage } from './effects/applyBlurGL';
import { detectNoiseGLSupport, getNoiseGLStage } from './gradients/drawNoiseGL';
import { chainFlips, setDrawnFlipped } from '../utils/drawnFlip';
import { detectAngleGLSupport, getAngleGLStage } from './gradients/drawAngleGL';
import { detectCausticsGLSupport, getCausticsGLStage } from './gradients/drawCausticsGL';
import { detectMarbleGLSupport, getMarbleGLStage } from './gradients/drawMarbleGL';
import { detectLavaLampGLSupport, getLavaLampGLStage } from './gradients/drawLavaLampGL';
import { detectJuliaGLSupport, getJuliaGLStage } from './gradients/drawJuliaGL';
import { detectMetaballsGLSupport, getMetaballsGLStage } from './gradients/drawMetaballsGL';
import { detectTilingGLSupport, getTilingGLStage } from './gradients/drawTilingGL';
import { detectTopographicGLSupport, getTopographicGLStage } from './gradients/drawTopographicGL';
import { detectVoronoiGLSupport, getVoronoiGLStage } from './gradients/drawVoronoiGL';
import { detectWindmillGLSupport, getWindmillHelixGLStage } from './gradients/drawWindmillGL';
import { getPostGradientOverlayStage } from './gradients/glPostGradientOverlay';
import { STYLE_FIELD_GRADIENT_TYPES } from '../constants/gradientEffects';
import { detectWaveGLSupport, getWaveGLStage } from './effects/applyWaveGL';
import { detectMirrorGLSupport, getMirrorGLStage } from './effects/applyMirrorGL';
import { audioMotion } from '../utils/audioMotion';

// Phase-3 pilot: which gradients (given their live params) can lead a
// GL-pipeline run. The field-shader gradients that share glShared.ts's
// infra — Radial Burst and Windmill are mode-gated
// (only their 'helix' submode has a GL renderer at all; their
// default modes already draw via native canvas ops and aren't part of
// this). Mirrors each gradient's own Auto-wrapper eligibility check in
// gradients/_registry.ts.
function getGradientGLStage(gradientType: string, drawCtx: DrawCtx): GLEffectStage | null {
  switch (gradientType) {
    case 'noise': return detectNoiseGLSupport() ? getNoiseGLStage(drawCtx) : null;
    // angleHardEdge forces the CPU path below (drawAngle.ts) since the GL
    // shader doesn't implement the hard-edge nearest-stop lookup — the GL
    // stage is skipped whenever it's on rather than rendering the smooth
    // GL version and silently ignoring the toggle.
    case 'angle': return (!drawCtx.angleHardEdge && detectAngleGLSupport()) ? getAngleGLStage(drawCtx) : null;
    case 'caustics': return detectCausticsGLSupport() ? getCausticsGLStage(drawCtx) : null;
    case 'marble': return detectMarbleGLSupport() ? getMarbleGLStage(drawCtx) : null;
    case 'lava-lamp': return detectLavaLampGLSupport() ? getLavaLampGLStage(drawCtx) : null;
    case 'julia': return detectJuliaGLSupport() ? getJuliaGLStage(drawCtx) : null;
    case 'metaballs': return detectMetaballsGLSupport() ? getMetaballsGLStage(drawCtx) : null;
    case 'tiling': return detectTilingGLSupport() ? getTilingGLStage(drawCtx) : null;
    case 'topographic': return detectTopographicGLSupport() ? getTopographicGLStage(drawCtx) : null;
    case 'voronoi': return detectVoronoiGLSupport() ? getVoronoiGLStage(drawCtx) : null;
    case 'windmill': return drawCtx.windmillMode === 'helix' && detectWindmillGLSupport() ? getWindmillHelixGLStage(drawCtx) : null;
    default: return null;
  }
}

// Phase-3 pilot: which effects (given their live params) can be pipelined
// through glEffectPipeline.ts instead of each independently round-tripping
// the main 2D canvas. Liquid, Wave, Mirror, and Blur's Zoom/Radial
// modes have a GL implementation today — same eligibility check each of
// their standalone Auto wrappers (effectRegistry.ts) already uses, just
// surfaced here so a *run* of them can be detected before any of them
// actually draws.
function getGLStageForEffect(effectType: string, effectCtx: EffectCtx): GLEffectStage | null {
  if (effectType === 'liquid' && detectLiquidGLSupport()) {
    return getLiquidGLStage(effectCtx);
  }
  if (effectType === 'wave' && detectWaveGLSupport()) {
    return getWaveGLStage(effectCtx);
  }
  if (effectType === 'mirror' && detectMirrorGLSupport()) {
    return getMirrorGLStage(effectCtx);
  }
  if (effectType === 'blur' && (effectCtx.blurType === 'zoom' || effectCtx.blurType === 'radial') && detectBlurGLSupport()) {
    return effectCtx.blurType === 'zoom' ? getBlurZoomGLStage(effectCtx) : getBlurRadialGLStage(effectCtx);
  }
  return null;
}

// Cached OffscreenCanvas scratch buffers for the DPR-scaling helpers below —
// these run on every putScaledImageData/getDisplayImageData call, which
// happens multiple times per frame across several gradient/effect draw
// functions on a Retina display. Allocating a fresh OffscreenCanvas on every
// single call (previous behavior) compounds fast in Multi-FX mode with
// several image-data-consuming effects stacked; reuse two scratch buffers
// instead, resized in place only when dimensions actually change.
const scratchOffscreen: Record<string, OffscreenCanvas | undefined> = {};
function getScratchOffscreen(key: string, width: number, height: number): OffscreenCanvas {
  let c = scratchOffscreen[key];
  if (!c) {
    c = new OffscreenCanvas(width, height);
    scratchOffscreen[key] = c;
  } else if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
  }
  return c;
}

// Applies every {param, band, amount} audio binding directly onto a draw
// context object by key name, so any entry in MODULATABLE_PARAMS works
// without wiring a bind-icon onto each individual slider row — the context
// already holds every slider value under that same key via the `...params`
// spread the caller built it with.
export function applyAudioBindings(targetObj: object, bindings: { param: string; band: string; amount: number }[], levels: { sub: number; mids: number; treble: number; energy: number }, tSec = 0) {
  const target = targetObj as Record<string, unknown>;
  // Every entry works from the setting's own value, whatever order they are in.
  const own: Record<string, number> = {};
  for (const binding of bindings) {
    const key = resolveModulationKey(binding.param);
    const base = target[key];
    if (typeof base !== 'number') continue;
    target[key] = boundNow[binding.param] = moveSetting(binding, key, own[key] ??= base, base, levels, tSec);
  }
}

// Same math as applyAudioBindings, but returns a small {param: value} object
// instead of mutating a target in place — every binding always reads off the
// same unmodified `params` base regardless of which effect is currently
// drawing, so the result is identical for every effect in the active stack.
// Computing it once per frame and spreading the (small, bindings-length)
// result into each effect's context avoids re-running the same bindings
// lookup+math once per active effect for a result that never changes within
// the frame.
function computeAudioBoundOverrides(baseObj: object, bindings: { param: string; band: string; amount: number }[], levels: { sub: number; mids: number; treble: number; energy: number }, tSec = 0): Record<string, number> {
  const base = baseObj as Record<string, unknown>;
  const overrides: Record<string, number> = {};
  for (const binding of bindings) {
    const key = resolveModulationKey(binding.param);
    const value = base[key];
    if (typeof value !== 'number') continue;
    // Several entries can share one target (every styled gradient's Scale ->
    // fieldScale); their contributions stack on the same base value.
    overrides[key] = moveSetting(binding, key, value, overrides[key] ?? value, levels, tSec);
  }
  return overrides;
}

// Rotates every color's hue by `degrees` (RGB -> HSL -> rotate -> RGB).
// Used by the global chromatic-drift effect below — a single insertion
// point that shifts hue for every gradient/effect at once instead of
// touching all 28 draw functions individually.
export function rotateHue(colors: { r: number; g: number; b: number }[], degrees: number) {
  const deg = ((degrees % 360) + 360) % 360;
  if (deg < 0.05) return colors;
  return colors.map(({ r, g, b }) => {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0) return { r, g, b }; // grayscale — no hue to rotate
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h: number;
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0));
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = (h * 60 + deg) % 360;
    if (h < 0) h += 360;
    h /= 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return {
      r: Math.round(hue2rgb(h + 1 / 3) * 255),
      g: Math.round(hue2rgb(h) * 255),
      b: Math.round(hue2rgb(h - 1 / 3) * 255),
    };
  });
}

export type { CanvasDrawParams };

// Draw gradient on canvas — stored imperatively in drawRef so the master RAF
// can call it without triggering React reconciliation. Only re-assigned
// when non-animated params change (see the drawParams useMemo in
// InteractiveGradient.tsx, passed through here as a single param so this
// hook's useEffect depends on it exactly as it did before extraction —
// preserves the original memoization/redraw-trigger timing exactly rather
// than reconstructing a ~150-item dependency array by hand).
export { exportRender };

export function useCanvasDraw(params: CanvasDrawParams) {
  noteRestingValues(params);
  const lastSecondRef = useRef<string | null>(null);
  const {
    isMobile,
    blendGradient, blendEffects, effectAreas, layers,
    activeEffects, addGradientStops, angleCenterX, angleCenterY, angleStartOffset, asciiChars,
    asciiColor, asciiSize, attractorBufferRef, attractorPointCount, attractorPointsRef,
    attractorScale, audioBindings, musicIntensityRef, depthLayerEnabled, depthLayerStrength, masterSensitivity, animValuesRef,
    auroraBandCount, auroraBandHeight, auroraWaveSpeed, bassThreshold, bloomIntensity, bloomRadius,
    blurGaussianAmount, blurMotionAmount, blurMotionDirection, blurRadialAmount, blurType, canvasRef,
    causticsBrightness, causticsScale, chromaticAngle, chromaticOffset,
    chromaticTrailsBufferRef, chromaticTrailsDecay, chromaticTrailsOffset, colorShiftHue,
    concentricRingCount,
    concentricRingWidth, helixTightness, helixTurns, ditherLevels, ditherType, drawParams,
    drawParamsDirtyRef, drawRef, duotoneColor1, duotoneColor2, duotoneColor3, duotoneIntensity,
    duotoneThreeColor, dustCrackleIntensity, emojiChars, emojiOffsetX, emojiSize,
    emojiSizeVariation, fadeDirection, feedbackBufferRef, feedbackDecay, feedbackRotation, feedbackZoom,
    flowBufferRef, flowParticleCount,
    flowParticlesRef, flowScale, flowThickness,
    gradientAngle, gradientAngleRef, gradientColors, gradientColorsRef,
    gradientType, grainIntensity, grainType, gridColumns, gridRotation, gridRows,
    gridShapeSize, gridSides, gridVariation, halftoneCMYK, halftoneMove, halftoneSize,
    halftoneTimeRef, halftoneVariation, isAudioEnabled,
    isAudioReactive, isAutoModeRef, isVCRPlayingRef, kaleidoAngleRef, kaleidoscopeRotateSpeed, kaleidoscopeSegments,
    lavaBlobCount, lavaBlobSize, lavaSpeed, liquidScale,
    liquidStrength, marbleOctaves, marbleTurbulence, marbleVeinFreq,
    metaballCount, metaballSize, mirrorMode, mirrorTileCount,
    noiseDirection, noiseOctaves, noiseScale,
    noiseType, noiseWarp, photoBlendMode, photoImageRef, photoOpacity, pixelSize,
    polygon2Sides, posterizeLevels,
    radialBurstCount, radialBurstSize, radialBurstSpread,
    radialSizeScale, reactionDiffusionFeed, reactionDiffusionGridRef, reactionDiffusionKill, reactionDiffusionSpeed,
    resolutionMultiplier,
    shapesCount, shapesSides, slitScanBufferRef, slitScanDirection,
    slitScanIntensity, windmillRotations, windmillThickness, windmillTightness, windmillZoom, triangleSize,
    topographicBands, topographicLineWidth, topographicScale,
    juliaReal, juliaImaginary, juliaZoom, juliaIterations, juliaCanvasRef,
    truchetSize, truchetThickness, truchetVariation, vhsGlitchIntensity, vignetteSoftness, vignetteStrength,
    voronoiCellCount, voronoiDistortion, waveDistortionRotation, waveDistortionStrength,
    zoom, zoomRef,
  } = params;

  // Global chromatic drift: continuous hue rotation driven by mids, applied
  // once here rather than per-gradient. Only accumulates while audio is
  // active/reactive, so idle/no-audio sessions render the user's exact
  // chosen palette with zero drift, unchanged from before this existed.
  const hueDriftRef = useRef(0);
  // Tracks wall-clock time between successive draw() calls so hue drift's
  // rate is delta-time-correct instead of frame-count-based — draw() isn't
  // guaranteed to run every rAF tick (skipped when idle/converged, see
  // InteractiveGradient.tsx's loop), so counting frames instead of real
  // elapsed time would make drift speed depend on how often draw()
  // happened to fire rather than actual time passed.
  const lastDrawTimeRef = useRef<number | null>(null);
  // Crossfade on gradient-type switch: snapshot the last fully-rendered
  // frame right before the type changes, then fade it out over the new
  // frames so switching types (Auto Mode cycling, Shuffle, manual pick)
  // doesn't read as an instant hard cut.
  const prevGradientTypeRef = useRef<string | null>(null);
  const switchSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const switchStartRef = useRef(0);
  const SWITCH_FADE_MS = 320;
  // Push transition: which way the old picture leaves, a different side each switch.
  const pushDirRef = useRef(0);
  // The mode and direction in force for the switch now in flight, fixed when it starts so changing the setting mid-way can't tear it.
  const switchModeRef = useRef<'fade' | 'push' | 'snap' | 'grow'>('fade');

  useEffect(() => {
    drawParamsDirtyRef.current = true; // signal RAF to redraw with new params
    drawRef.current = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // willReadFrequently forces the whole context onto a software (non-GPU) rendering
    // path — getImageData is only used by specific effects (VHS, dither, slit-scan,
    // ripple, etc.), not the base gradient draw, so leave GPU acceleration on by default.
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Read animated values from refs (updated every frame without React state changes)
    const gradientColors = gradientColorsRef.current;
    const gradientAngle = gradientAngleRef.current;
    // Follow the note (Audio panel): low notes swell the picture and high ones shrink it, when that is switched on.
    const pitchMode = getPitchMode();
    const pitchOn = pitchMode !== 'off' && audioPitch.active;
    const zoom = zoomRef.current * audioMotion.zoom * (pitchOn && pitchMode !== 'colour' ? audioPitch.size : 1);
    // These 12 anim-time clocks used to be read directly from React state
    // (via `params`, destructured from the props this hook was called
    // with). Each ticks via its own ~60fps setInterval/RAF-loop setState in
    // InteractiveGradient.tsx, and each was also listed in the huge
    // `drawParams` useMemo's dependency array that gates this whole
    // effect's re-run — meaning every single tick of any one of these
    // (while its gradient/effect was active) tore down and rebuilt this
    // entire ~350-line closure and reassigned drawRef.current, 60x/sec.
    // animValuesRef mirrors all of them (see InteractiveGradient.tsx) and
    // is updated in the same places; reading through the ref here instead
    // lets `drawParams` drop these from its dependency list entirely
    // (still bumps drawParamsDirtyRef so the RAF loop knows to redraw —
    // it just no longer needs to reconstruct this closure to do it).
    const av = animValuesRef.current;
    const auroraAnimTime = av.auroraAnimTime;
    const turrellAnimTime = av.turrellAnimTime;
    const causticsAnimTime = av.causticsAnimTime;
    const lavaAnimTime = av.lavaAnimTime;
    const marbleAnimTime = av.marbleAnimTime;
    const fieldAnimTime = av.fieldAnimTime;
    const metaballAnimTime = av.metaballAnimTime;
    const flowAnimTime = av.flowAnimTime;
    const attractorAnimTime = av.attractorAnimTime;
    const liquidAnimTime = av.liquidAnimTime;
    const emojiAnimTime = av.emojiAnimTime;
    const hatchAnimTime = av.hatchAnimTime;
    const noiseAnimTime = av.noiseAnimTime;
    const radialAnimTime = av.radialAnimTime;
    const voronoiAnimTime = av.voronoiAnimTime;
    // tilingAnimTime was already in animValuesRef's shape but never actually
    // read through it here — still fell back to the params-destructured
    // (state-derived) value above, i.e. never got the redraw/re-render win
    // the other 12 anim-time clocks did. gridRotation is
    // the same class of value (a live per-frame accumulator, not a static
    // slider) but previously had no ref path at all.
    const tilingAnimTime = av.tilingAnimTime;
    const gridRotation = av.gridRotation;
    // Same ref-read treatment as the anim-time clocks above — these come
    // from the audio-analysis loop at ~60fps and used to be destructured
    // straight from `params`, which forced this whole closure to be torn
    // down and rebuilt on every single tick while audio was on (see the
    // comment on drawParams's dependency array in InteractiveGradient.tsx).
    const audioSubBassLevel = av.audioSubBassLevel;
    const audioMidsLevel = av.audioMidsLevel;
    const audioTrebleLevel = av.audioTrebleLevel;
    const audioEnergy = av.audioEnergy;

    // The canvas's own display box, not the window — the rail/drawer are
    // now a real docked sidebar (flex layout) that the canvas area reflows
    // around, rather than a floating overlay on top of a full-window
    // canvas, so its visible size is whatever's left after that layout.
    const displayWidth = canvas.parentElement?.clientWidth || window.innerWidth;
    const displayHeight = canvas.parentElement?.clientHeight || window.innerHeight;
    // Cap total canvas pixel count regardless of window size/DPR — a large
    // external display (esp. a 5K/6K monitor run at DPR 2, maximized) can
    // put the canvas at 3-4x the pixel count of a laptop's own screen, and
    // every per-pixel effect (chromatic-trails, feedback, triangulate, grid,
    // etc.) scales directly with that area. Scaling resolutionMultiplier
    // down once here — rather than only ever scaling it up to match DPR —
    // keeps per-frame cost roughly constant across monitor setups instead
    // of silently ballooning on a bigger/higher-DPR external display. Floor
    // of 0.75 keeps it from going soft on an unreasonably tiny viewport.
    // Lower budget on mobile (same isMobile signal as everywhere else in
    // the app, see resolutionForEffectCost's comment in effectCost.ts) —
    // this budget previously only ever protected against an oversized
    // external-display canvas, never a phone, even though phone hardware
    // has meaningfully less headroom for the same per-pixel effect cost.
    const MAX_CANVAS_PIXELS = isMobile ? 1_500_000 : 2_500_000;
    const rawPixels = displayWidth * displayHeight * resolutionMultiplier * resolutionMultiplier;
    // A high-resolution export (exportAsPNG in InteractiveGradient) sets
    // exportRender.multiplier for the few frames it takes to render and grab the
    // image; it bypasses the budget above on purpose.
    const exporting = exportRender.multiplier > 0;
    const usualMultiplier = rawPixels > MAX_CANVAS_PIXELS
      ? Math.max(0.75, resolutionMultiplier * Math.sqrt(MAX_CANVAS_PIXELS / rawPixels))
      : resolutionMultiplier;
    const smooth = exporting ? 1 : smoothScale(`${gradientType}|${activeEffects.join()}`);
    const effectiveResolutionMultiplier = exporting ? exportRender.multiplier : smooth < 1 ? Math.max(Math.min(0.5, usualMultiplier), usualMultiplier * smooth) : usualMultiplier;
    setGLExportMode(exporting);
    // Whole pixels, as the canvas keeps them: compared with a fraction, its size would look changed on every frame.
    const targetWidth = Math.floor(displayWidth * effectiveResolutionMultiplier);
    const targetHeight = Math.floor(displayHeight * effectiveResolutionMultiplier);
    // Assigning canvas.width/height forces a full reallocation + clear of the backing
    // store, even when the value is unchanged. Only touch it when the size actually
    // changed (window resize, DPR change) — doing this unconditionally every frame was
    // reallocating the entire canvas 60x/sec and was the dominant cause of jank.
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      canvas.style.width = `${displayWidth}px`;
      canvas.style.height = `${displayHeight}px`;
    }

    // Scale context for high-resolution rendering
    // resetTransform first — some browsers skip the state reset when canvas.width
    // hasn't changed, causing ctx.scale to compound across frames (2→4→8→…)
    // which shrinks the CSS coordinate space and moves everything toward (0,0).
    ctx.resetTransform();
    ctx.scale(effectiveResolutionMultiplier, effectiveResolutionMultiplier);

    // Fix this frame's GL render size (the canvas's backing resolution, scaled
    // down only if the budget or adaptive quality says so) before anything draws
    // — every GL gradient/effect stage reads it, so they all agree and nothing
    // resizes the shared GL canvas mid-frame. See beginGLFrame in glShared.ts.
    // With a heavy second scene over a light background both are drawn at the heavy one's size, so the shared canvas isn't resized twice a frame.
    const layerScene = layers.scene && canBeScene(layers.scene.type) ? layers.scene : null;
    const heaviest = layerScene && isHeavyGradient(layerScene.type) && !isHeavyGradient(gradientType) ? layerScene.type : gradientType;
    beginGLFrame({ canvasWidth: canvas.width, canvasHeight: canvas.height, displayWidth, displayHeight, gradientType: heaviest });

    // putImageData ignores ctx transforms, so route through drawImage to respect DPR scale
    const putScaledImageData = (imgData: ImageData, dx = 0, dy = 0) => {
      if (effectiveResolutionMultiplier === 1) {
        ctx.putImageData(imgData, dx, dy);
      } else {
        const tmp = getScratchOffscreen('put', imgData.width, imgData.height);
        (tmp.getContext('2d') as OffscreenCanvasRenderingContext2D).putImageData(imgData, 0, 0);
        ctx.save();
        ctx.resetTransform();
        ctx.drawImage(tmp, dx * effectiveResolutionMultiplier, dy * effectiveResolutionMultiplier,
          imgData.width * effectiveResolutionMultiplier, imgData.height * effectiveResolutionMultiplier);
        ctx.restore();
      }
    };

    // For per-pixel gradients too expensive to compute at full display
    // resolution (marble/caustics/plasma/iridescent — nested trig/noise math
    // per pixel), this renders a smaller ImageData buffer and stretches it up
    // to fill the display area via drawImage, which respects the ctx transform
    // (unlike putImageData) so it composes correctly with the DPR scaling above.
    const putLowResImageData = (imgData: ImageData) => {
      const tmp = getScratchOffscreen('lowres', imgData.width, imgData.height);
      (tmp.getContext('2d') as OffscreenCanvasRenderingContext2D).putImageData(imgData, 0, 0);
      ctx.drawImage(tmp, 0, 0, imgData.width, imgData.height, 0, 0, displayWidth, displayHeight);
    };

    // ctx.getImageData ignores transforms and reads physical pixels.
    // On Retina (2× DPI), getImageData(0,0,displayWidth,displayHeight) captures only
    // the top-left quarter of the physical canvas — centering the gradient at the
    // captured region's bottom-right edge, which maps to the canvas bottom-right corner
    // after putScaledImageData upscales it. This helper downsamples the full physical
    // canvas to CSS-pixel resolution so effects always capture the complete image.
    const getDisplayImageData = (): ImageData => {
      // Always routes through the willReadFrequently-flagged scratch canvas
      // now, even at 1x — previously effectiveResolutionMultiplier===1 read
      // straight off the main `ctx` (deliberately left GPU-accelerated,
      // since most gradients never read it back), but every needsImageData
      // effect (invert/grain/posterize/halftone/shift/duotone/ascii/emoji —
      // see buildEffectCtx below) calls this once each, every frame, when
      // active. A Multi-FX stack combining a few of those meant several
      // full-canvas getImageData reads a frame straight off the
      // GPU-accelerated context — exactly the "Canvas2D: Multiple readback
      // operations..." pattern Chrome's own DevTools warns is faster with
      // willReadFrequently. Routing every read through the same
      // software-backed scratch context this file already uses for the
      // downsampled case makes each of those reads cheaper, regardless of
      // how many needsImageData effects are stacked.
      const tmp = getScratchOffscreen('display', displayWidth, displayHeight);
      const tmpCtx = tmp.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
      tmpCtx.drawImage(canvas, 0, 0, displayWidth, displayHeight);
      return tmpCtx.getImageData(0, 0, displayWidth, displayHeight);
    };

    // Crossfade snapshot: on the first frame after gradientType changes,
    // grab whatever's still on the canvas from the last frame (before
    // anything below clears/overwrites it) so it can be faded out on top
    // of the new type below.
    // The second gradient of a blend (utils/blendLooks.ts), and the effects that are only partly on.
    const second = blendGradient && blendGradient.over === gradientType && liveAmount(blendGradient) > 0.001 ? blendGradient : null;
    const weightOf = (effect: string) => liveWeight(blendEffects, effect) * breakdownWeight(effect);
    // A look shown step by step draws every effect on its own throughout, so nothing shifts when one reaches full strength.
    const isPartial = breakdownLive.on || activeEffects.some(e => weightOf(e) < 1 || effectAreas[e]);
    // Passing the middle of a blend swaps which gradient is the main one; the picture is the same on both sides, so nothing plays.
    const wasSecond = lastSecondRef.current === gradientType || second?.type === prevGradientTypeRef.current;
    lastSecondRef.current = second?.type ?? null;
    if (prevGradientTypeRef.current === null || wasSecond) {
      prevGradientTypeRef.current = gradientType;
    } else if (gradientType !== prevGradientTypeRef.current && canvas.width > 0 && canvas.height > 0) {
      try {
        const snap = document.createElement('canvas');
        snap.width = displayWidth;
        snap.height = displayHeight;
        snap.getContext('2d')!.drawImage(canvas, 0, 0, displayWidth, displayHeight);
        switchSnapshotRef.current = snap;
        switchStartRef.current = performance.now();
        // A big sliding move or a hard cut is the sort of thing Reduce flashing asks to avoid, so both fall back to the gentle fade.
        const style = getSwitchTransition();
        switchModeRef.current = style !== 'fade' && !isFlashReduced() ? style : 'fade';
        // Snap is a plain cut: nothing is kept to blend or slide.
        if (switchModeRef.current === 'snap') switchSnapshotRef.current = null;
        pushDirRef.current = (pushDirRef.current + 1) % 4;
      } catch (err) {
        switchSnapshotRef.current = null;
      }
      prevGradientTypeRef.current = gradientType;
    }

    // Safety check: require a gradient type to be selected
    if (!gradientType) {
      // Clear canvas and show nothing until Randomize is clicked
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, displayWidth, displayHeight);
      return;
    }

    // Safety check: ensure we have valid colors
    if (!gradientColors || gradientColors.length === 0) {
      return;
    }

    // Pre-calculate common values using display dimensions
    const centerX = displayWidth / 2;
    const centerY = displayHeight / 2;
    const maxRadius = Math.max(displayWidth, displayHeight);
    const fitRadius = Math.min(displayWidth, displayHeight) / 2;
    
    // Apply audio reactivity to gradient angle if enabled. audioSubBassLevel
    // isn't naturally 0-1 — its range depends on the Sub multiplier slider
    // (0-5) and master sensitivity — so it's clamped to 0-1 before use.
    // This used to swing up to a full 360° on a single loud kick — since
    // audioSubBassLevel isn't eased frame-to-frame beyond the light smoothing
    // already applied in useAudioReactivity, that read as the whole pattern
    // snapping to a near-random new orientation on every hit. Capped to a
    // much smaller wobble (±20°) so bass still visibly nudges the angle
    // without the pattern appearing to spin wildly.
    const audioAdjustedAngle = (isAudioEnabled && isAudioReactive)
      ? gradientAngle + (Math.min(1, audioSubBassLevel) * 20)
      : gradientAngle;
    
    const angleRad = audioAdjustedAngle * DEG_TO_RAD;
    const cosAngle = Math.cos(angleRad);
    const sinAngle = Math.sin(angleRad);

    // Fill canvas with black background before drawing
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, displayWidth, displayHeight);

    // Audio transformations are applied to specific gradient/effect parameters
    // rather than global canvas transformations

    let gradient: CanvasGradient | undefined;

    // Global chromatic drift — continuous hue rotation, mids-weighted, only
    // while audio is active (see hueDriftRef declaration above for why).
    const audioActiveForDrift = isAudioEnabled && isAudioReactive;
    // musicIntensity: an automatic macro from musicIntensityRef (see
    // useAudioReactivity.ts) reflecting the track's current dynamics
    // relative to its own recent history — above 1 during a real "drop",
    // below 1 during a quiet stretch. Scales drift and the depth layer
    // below so both settle down in sparse sections instead of running at
    // a constant rate regardless of what's actually happening musically.
    const musicIntensity = musicIntensityRef?.current ?? 1;
    // Both hue drift and the depth layer below used to run at this rate
    // (including drift's 0.08 baseline) regardless of the Intensity slider —
    // turning Intensity all the way down still left the palette rotating and
    // the depth layer pulsing at full strength, which read as "still way too
    // reactive" even with the per-band audio gain silenced. Same 0.4-now-
    // needs-5 squeeze as effMasterSensitivity in useAudioReactivity.ts, so
    // both collapse toward motionless as Intensity approaches 0.
    const audioIntensityFraction = Math.min(1, (masterSensitivity ?? 0) / 5);
    // Delta-time-correct instead of frame-count-based — see lastDrawTimeRef's
    // declaration above for why draw()'s own call cadence (not rAF ticks)
    // is what matters here. First call has no prior timestamp to diff
    // against, so it contributes zero drift rather than a bogus huge jump.
    const nowForDrift = performance.now();
    const driftDtScale = lastDrawTimeRef.current !== null
      ? Math.min(3, Math.max(0, (nowForDrift - lastDrawTimeRef.current) / (1000 / 60)))
      : 0;
    lastDrawTimeRef.current = nowForDrift;
    if (audioActiveForDrift) {
      // audioMidsLevel isn't naturally 0-1 — its ceiling depends on the Mids
      // multiplier slider (0-5) and master sensitivity — so it's clamped to
      // 1 here before scaling. Unclamped, loud mids could add up to 2.5°/frame
      // (150°/sec, 2.5 full hue cycles a second), which read as the whole
      // palette spinning rather than drifting.
      hueDriftRef.current += (0.08 + Math.min(1, audioMidsLevel) * 0.15) * musicIntensity * audioIntensityFraction * driftDtScale * Math.max(0, Math.min(1, params.audioHueDrift ?? 1));
    }
    const pitchHue = pitchOn && pitchMode !== 'size' ? audioPitch.hue : 0;
    const driftedColors = audioActiveForDrift || pitchHue ? rotateHue(gradientColors, (audioActiveForDrift ? hueDriftRef.current : 0) + pitchHue) : gradientColors;
    // Every palette interpolation site (CPU lerps + GL shaders) reads this.
    setActivePaletteMap(params.paletteStops, params.paletteBias, params.paletteSharp);
    // Calm turns the picture's reaction to sound down, and slows the clocks the effects keep for themselves.
    const calmNow = getCalm();
    const calmAudioK = calmAudio(calmNow.audio);
    eqCalm.amount = calmAudioK;
    const boundLevels = { sub: (audioSubBassLevel || 0) * calmAudioK, mids: (audioMidsLevel || 0) * calmAudioK, treble: (audioTrebleLevel || 0) * calmAudioK, energy: (audioEnergy || 0) * calmAudioK };
    // Bindings to an LFO (or any non-sound source) apply even with audio off; audio bands then read as zero.
    const modClock = performance.now() / 1000;
    const audioBound = !!(audioBindings && audioBindings.length > 0 && ((isAudioEnabled && isAudioReactive) || hasSoundlessSource(audioBindings)));
    const renderColors = driftedColors;

    const drawCtx: DrawCtx = {
      ...params, ctx, canvas, gradientColors: renderColors, gradientAngle, zoom,
      fieldAnimTime, auroraAnimTime, turrellAnimTime, causticsAnimTime, lavaAnimTime, marbleAnimTime, metaballAnimTime,
      flowAnimTime, attractorAnimTime, liquidAnimTime, emojiAnimTime, hatchAnimTime, noiseAnimTime, radialAnimTime,
      voronoiAnimTime,
      audioSubBassLevel: audioSubBassLevel * calmAudioK, audioMidsLevel: audioMidsLevel * calmAudioK, audioTrebleLevel: audioTrebleLevel * calmAudioK, audioEnergy: audioEnergy * calmAudioK,
      centerX, centerY, maxRadius, fitRadius, angleRad, cosAngle, sinAngle,
      displayWidth, displayHeight, putScaledImageData, getDisplayImageData, putLowResImageData,
      // Overrides params' raw resolutionMultiplier with the pixel-budget-capped
      // value computed above, so effects that sample at resolutionMultiplier
      // (e.g. applyTriangulate) stay consistent with what the canvas is
      // actually sized to.
      resolutionMultiplier: effectiveResolutionMultiplier,
    };

    shapeOwner.type = gradientType ?? '';
    applySongCurves(drawCtx);
    if (audioBound) applyAudioBindings(drawCtx, audioBindings, boundLevels, modClock);
    setTileWallSource(drawCtx);
    // The styled-field clock (advanced in InteractiveGradient.tsx) scales its rate by
    // the Speed this frame actually drew with, so an audio binding on Speed steers it.
    if (typeof drawCtx.fieldSpeed === 'number') av.fieldSpeedLive = Math.max(0, drawCtx.fieldSpeed);
    publishLiveSpeeds(av.liveSpeeds, drawCtx);
    // The effects that keep their own clock read their speed from here, with any audio binding already applied.
    for (const key of EFFECT_SPEED_KEYS) effectSpeedsLive[key] = Math.max(0, (drawCtx as unknown as Record<string, number>)[`${key}Speed`] ?? 1) * calmMotion(calmNow.motion);
    // The shared Speed also paces the effects that spin or drift inside the draw call.
    // Sizes in pixels shrink with the canvas, so a look made on a desktop keeps its proportions on a phone.
    const sizeScale = canvasSizeScale(displayWidth, displayHeight);
    if (sizeScale < 1) {
      const ctxBag = drawCtx as unknown as Record<string, number>;
      for (const key in PIXEL_SIZED_SETTINGS) if (typeof ctxBag[key] === 'number') ctxBag[key] = Math.max(PIXEL_SIZED_SETTINGS[key], Math.round(ctxBag[key] * sizeScale));
    }
    const playbackSpeed = av.liveSpeeds.playbackSpeed ?? 1;
    drawCtx.kaleidoscopeRotateSpeed *= playbackSpeed;
    drawCtx.auraGlowSpeed *= playbackSpeed;

    // Computed once per frame, not once per active effect — every binding
    // always reads off the same unmodified `params`, so re-deriving this
    // per effect in a dense Multi-FX stack repeated identical work for no
    // reason (see computeAudioBoundOverrides above). Also needed earlier
    // than before (moved up from just before the effects loop) so the
    // gradient-pipeline eligibility check below can peek at upcoming
    // effects' contexts before any of them, or the gradient, actually draws.
    const songOverrides = songLive.on ? songLive.values : null;
    const audioBoundOverrides = audioBound
      ? computeAudioBoundOverrides(songOverrides ? { ...params, ...songOverrides } : params, audioBindings, { sub: audioSubBassLevel || 0, mids: audioMidsLevel || 0, treble: audioTrebleLevel || 0, energy: audioEnergy || 0 }, modClock)
      : null;

    // Builds the same per-effect context the old forEach built inline —
    // pulled into a helper so both the gradient-pipeline check below and
    // the effects loop further down can peek at an effect's context (to
    // check GL-pipeline eligibility) without executing it yet.
    // GL-eligibility lookahead peeks at an index's context before the main
    // loop reaches it, then the main loop builds the same index again — this
    // cache makes the second call a lookup instead of a second full ~180-key
    // spread + (for imageData-needing effects) a second getImageData() call.
    // Safe because every effect draws synchronously within this same frame
    // before the cache is discarded, and everything the context is built
    // from (params, renderColors, audioBoundOverrides) is frame-constant.
    const effectCtxCache = new Map<number, EffectCtx | null>();
    const buildEffectCtx = (effectType: string, index: number): EffectCtx | null => {
      if (effectCtxCache.has(index)) return effectCtxCache.get(index)!;
      const isFirstEffect = index === 0;
      const audioModulation = (isAudioEnabled && isAudioReactive && isFirstEffect)
        ? audioMidsLevel
        : 0;
      const needsImageData = ['invert', 'grain', 'gesso', 'posterize', 'halftone', 'shift', 'duotone', 'ascii', 'emoji'].includes(effectType);
      let imageData: ImageData | null = null;
      if (needsImageData) {
        try {
          imageData = getDisplayImageData();
        } catch (e) {
          console.error('Failed to get image data:', e);
          effectCtxCache.set(index, null);
          return null;
        }
      }
      const built = {
        ...params, ctx, canvas, gradientColors: renderColors, gradientAngle, zoom,
        // Same ref-sourced overrides as drawCtx above — effects that read an
        // anim-time value (applyLiquid, applyEmoji) need the live value too,
        // not the stale one baked into `params` from whenever this closure
        // was last rebuilt. Missing this made liquidAnimTime read as
        // `undefined` here, and Math.sin(undefined) => NaN propagated through
        // applyLiquid's coordinate math into a fully-black frame (NaN written
        // into a Uint8ClampedArray clamps to 0).
        auroraAnimTime, causticsAnimTime, lavaAnimTime, marbleAnimTime, metaballAnimTime,
        flowAnimTime, attractorAnimTime, liquidAnimTime, emojiAnimTime,
        voronoiAnimTime,
        centerX, centerY, maxRadius, fitRadius, angleRad, cosAngle, sinAngle,
        displayWidth, displayHeight, putScaledImageData, getDisplayImageData, putLowResImageData,
        effectType, index, isFirstEffect, audioModulation, imageData,
        ...songOverrides,
        ...audioBoundOverrides,
      };
      effectCtxCache.set(index, built);
      return built;
    };

    const copyOfCanvas = (key: string): HTMLCanvasElement => {
      const copy = getScratchCanvas(key, canvas.width, canvas.height);
      const copyCtx = copy.getContext('2d')!;
      copyCtx.globalCompositeOperation = 'copy';
      copyCtx.drawImage(canvas, 0, 0);
      return copy;
    };
    const layOver = (picture: HTMLCanvasElement, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(picture, 0, 0, picture.width, picture.height, 0, 0, displayWidth, displayHeight);
      ctx.restore();
    };

    const runSingleEffect = (effectType: string, effectCtx: EffectCtx) => {
      ctx.save();
      try {
        const effectDrawFn = EFFECT_DRAW_FNS[effectType];
        if (effectDrawFn) {
          effectDrawFn(effectCtx);
        }
      } catch (err) {
        console.error(`Effect "${effectType}" failed:`, err);
        ctx.restore();
      }
      ctx.restore();
    };

    // Gradient-pipeline pilot: if the active gradient has a GL renderer that
    // can target a framebuffer (Plasma plus the 12 other field-shader
    // gradients in getGradientGLStage above), chain it as the first stage
    // of a GL run, with shimmer + depth-layer folded into a single GPU
    // overlay stage (glPostGradientOverlay.ts) right after it — that
    // overlay used to be the reason this pipeline required audio-reactive
    // mode to be off entirely (shimmer/depth-layer were native 2D canvas
    // ops that would have forced a round-trip mid-chain); it's a no-op
    // passthrough when audio isn't driving either, so it's always safe to
    // include. Then peek ahead at the leading effects for a GL-eligible run
    // and append those too. Same glEffectPipeline.ts used below for
    // effect-only runs — a gradient stage just happens to ignore the
    // `inputTexture` parameter every stage receives, since field gradients
    // generate their own content rather than sampling anything. Falls
    // through to the normal gradient draw + shimmer + depth-layer +
    // per-effect path unchanged if ineligible or if the pipeline throws.
    // The second scene is drawn first, on the same canvas, and put aside until the background is there (utils/layers.ts).
    const titles: TitleFrame = { ctx, canvas, W: displayWidth, H: displayHeight, colors: renderColors, bass: isAudioEnabled && isAudioReactive ? boundLevels.sub : 0, scene: null };
    const layerDrawFn = layerScene ? GRADIENT_DRAW_FNS[layerScene.type as GradientType] : undefined;
    if (layerScene && layerDrawFn) {
      const own = layerScene.colors;
      const [fieldShapeA, fieldShapeB, fieldShapeC] = layerScene.shapes;
      ctx.save();
      try {
        if (own) setActivePaletteMap([], 0.5, params.paletteSharp);
        layerDrawFn({
          ...drawCtx, gradientType: layerScene.type as GradientType, fieldScale: layerScene.scale, fieldShapeA, fieldShapeB, fieldShapeC, fieldSwirl: 0,
          ...(own ? { gradientColors: audioActiveForDrift ? rotateHue(own, hueDriftRef.current) : own } : {}),
        } as DrawCtx);
        titles.scene = copyOfCanvas('layer-scene');
      } catch (err) {
        console.error(`Second scene "${layerScene.type}" failed:`, err);
      }
      ctx.restore();
      if (own) setActivePaletteMap(params.paletteStops, params.paletteBias, params.paletteSharp);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, displayWidth, displayHeight);
    }

    let effectStartIndex = 0;
    let gradientHandledByPipeline = false;
    let drawnFlipped = false;
    const gradientStage = gradientType && !second && !isPartial && !hasLayersUnderEffects(layers) ? getGradientGLStage(gradientType, drawCtx) : null;
    if (gradientStage) {
      const shimmerActive = isAudioEnabled && isAudioReactive && audioTrebleLevel > 12;
      const shimmerLevel = shimmerActive ? Math.min(1, audioTrebleLevel / 90) : 0;
      const shimmerCount = shimmerActive ? Math.floor(shimmerLevel * shimmerLevel * 160) : 0;
      const depthActive = audioActiveForDrift && depthLayerEnabled !== false && renderColors.length > 0;
      let depthCenterX = centerX, depthCenterY = centerY, depthRadius = 1, depthAlpha = 0;
      let depthColor = { r: 0, g: 0, b: 0 };
      if (depthActive) {
        const strength = depthLayerStrength ?? 2;
        depthCenterX = centerX + Math.sin(hueDriftRef.current * 0.03) * displayWidth * 0.22;
        depthCenterY = centerY + Math.cos(hueDriftRef.current * 0.021) * displayHeight * 0.18;
        depthColor = renderColors[renderColors.length - 1] || renderColors[0];
        depthRadius = Math.max(displayWidth, displayHeight) * 0.55;
        depthAlpha = Math.min(0.6, 0.2 * musicIntensity * strength * audioIntensityFraction);
      }
      const overlayStage = getPostGradientOverlayStage({
        shimmerFraction: shimmerCount / Math.max(1, displayWidth * displayHeight),
        shimmerLevel,
        trebleLevel: audioTrebleLevel || 0,
        seed: Math.random() * 1000,
        depthEnabled: depthActive,
        depthCenterX, depthCenterY, depthRadius, depthAlpha, depthColor,
      });

      const runStages: GLEffectStage[] = [gradientStage, overlayStage];
      let lookahead = 0;
      while (lookahead < activeEffects.length) {
        const nextType = activeEffects[lookahead];
        const nextCtx = buildEffectCtx(nextType, lookahead);
        if (!nextCtx) break;
        const nextStage = getGLStageForEffect(nextType, nextCtx);
        if (!nextStage) break;
        runStages.push(nextStage);
        lookahead++;
      }
      gradientHandledByPipeline = runGLEffectChain(runStages, canvas, ctx, displayWidth, displayHeight);
      if (gradientHandledByPipeline) {
        effectStartIndex = lookahead;
        drawnFlipped = chainFlips(runStages.length);
      }
      // The lookahead loop above called buildEffectCtx on every peeked
      // effect (including the one that broke the loop, e.g. a needsImageData
      // effect like Halftone) to check GL eligibility — before this GL
      // gradient stage had actually rendered anything onto `canvas`/`ctx`.
      // For a needsImageData effect that context's imageData is a snapshot
      // of last frame's (or a blank) canvas, not this frame's just-rendered
      // gradient. Left cached, the real per-effect loop below would reuse
      // that stale snapshot instead of rebuilding it post-render — e.g.
      // Caustics + Halftone rendered as solid black, since Halftone's dot
      // radius scales with sampled brightness and the stale snapshot read
      // as all-zero. Clearing forces a fresh, correctly-ordered rebuild;
      // effectCtx values already captured into local variables above are
      // untouched by this, so nothing already in flight is invalidated.
      effectCtxCache.clear();
    }

    setDrawnFlipped(drawnFlipped);

    if (!gradientHandledByPipeline) {
      const directRenderTypes = ['mesh', 'voronoi', 'iridescent', 'noise', 'waves', 'zigzag', 'tunnel', 'radial-burst', 'freeform'];
      let gradientDrawFn = gradientType ? GRADIENT_DRAW_FNS[gradientType] : undefined;
      // Tile Wall redraws the gradient once per tile and paints over everything, so drawing it full-size first is wasted work, and
      // it makes the shared GL canvas resize twice a frame (full size, then tile size). Skip it for the shader gradients Tile Wall tiles.
      if (activeEffects.includes('tile-wall') && weightOf('tile-wall') >= 1 && !effectAreas['tile-wall'] && (STYLE_FIELD_GRADIENT_TYPES as string[]).includes(gradientType)) gradientDrawFn = undefined;
      // A blend's second gradient is drawn first, on the same canvas (some gradients write to it directly), and put aside.
      let behind: HTMLCanvasElement | null = null;
      const secondDrawFn = second && gradientDrawFn ? GRADIENT_DRAW_FNS[second.type as GradientType] : undefined;
      if (second && secondDrawFn) {
        ctx.save();
        try {
          const secondCtx = { ...drawCtx, ...second.params, gradientType: second.type as GradientType } as DrawCtx;
          const fill = secondDrawFn(secondCtx);
          if (fill && !directRenderTypes.includes(second.type)) {
            addGradientStops(fill, renderColors, secondCtx.radialHardEdge);
            ctx.fillStyle = fill;
            ctx.fillRect(0, 0, displayWidth, displayHeight);
          }
          behind = copyOfCanvas('blend-second');
        } catch (err) {
          console.error(`Blending "${second.type}" failed:`, err);
        }
        ctx.restore();
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, displayWidth, displayHeight);
      }
      if (gradientDrawFn) {
        gradient = gradientDrawFn(drawCtx);
      }

      // For gradients that use the gradient variable (not direct pixel manipulation)
      if (!directRenderTypes.includes(gradientType)) {
        if (gradient) {
          // Only Radial ever returns a real (unstopped) CanvasGradient
          // through this shared path today — every other indirect type
          // either self-draws its own stops or returns undefined above —
          // so radialHardEdge is the only per-type flag that needs reading
          // here.
          // Radial (the only gradient on this path) is filled by a dithered
          // WebGL shader when it can be — the native canvas gradient bands
          // badly on a slow ramp. Hard Edge keeps the native path, whose
          // duplicate-stop trick the shader doesn't implement.
          let radialFilledGL = false;
          if (gradientType === 'radial' && drawCtx.radialGeometry && !drawCtx.radialHardEdge) {
            const treble = isAudioEnabled && isAudioReactive ? audioTrebleLevel : 0;
            const stopColors = treble > 0 ? renderColors.map((c) => shiftHueByTreble(c, treble)) : renderColors;
            radialFilledGL = fillRadialGL(drawCtx, drawCtx.radialGeometry, stopColors);
          }
          if (!radialFilledGL) {
            addGradientStops(gradient, renderColors, drawCtx.radialHardEdge);
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, displayWidth, displayHeight);
          }
        }
      }

      if (behind && second) layOver(behind, liveAmount(second));

      // Vocal shimmer — treble energy scatters bright sparkle pixels. Toned
      // down from the original (threshold 4->12, max count 400->160, alpha
      // scaled down ~40%) — it was firing on almost any treble content and
      // covering large areas of the canvas in dots.
      if (isAudioEnabled && isAudioReactive && audioTrebleLevel > 12) {
        const shimmer = Math.min(1, audioTrebleLevel / 90);
        const count = Math.floor(shimmer * shimmer * 160);
        ctx.save();
        for (let i = 0; i < count; i++) {
          const sx = Math.random() * displayWidth;
          const sy = Math.random() * displayHeight;
          const alpha = (0.25 + Math.random() * 0.35) * shimmer;
          const size = Math.random() < 0.75 ? 1 : 2;
          const hue = (Math.random() * 60 + audioTrebleLevel * 3) % 360;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = `hsl(${hue}, 100%, 88%)`;
          ctx.fillRect(sx, sy, size, size);
        }
        ctx.restore();
      }

      // Depth layer — a second, softer light source offset from center,
      // screen-blended for an atmosphere/parallax feel. Cheap (one radial
      // gradient fill, no second draw-function pass, so no risk of colliding
      // with gradients that keep persistent state in their own buffers, e.g.
      // Attractor/Flow Field/Reaction-Diffusion). Gated behind audio-active
      // so the default no-audio look is completely unchanged.
      if (audioActiveForDrift && depthLayerEnabled !== false && renderColors.length > 0) {
        const strength = depthLayerStrength ?? 2;
        const depthOffsetX = Math.sin(hueDriftRef.current * 0.03) * displayWidth * 0.22;
        const depthOffsetY = Math.cos(hueDriftRef.current * 0.021) * displayHeight * 0.18;
        const dx = centerX + depthOffsetX;
        const dy = centerY + depthOffsetY;
        const depthColor = renderColors[renderColors.length - 1] || renderColors[0];
        const depthRadius = Math.max(displayWidth, displayHeight) * 0.55;
        const depthAlpha = Math.min(0.6, 0.2 * musicIntensity * strength * audioIntensityFraction);
        const depthGrad = ctx.createRadialGradient(dx, dy, 0, dx, dy, depthRadius);
        depthGrad.addColorStop(0, `rgba(${depthColor.r},${depthColor.g},${depthColor.b},${depthAlpha})`);
        depthGrad.addColorStop(1, `rgba(${depthColor.r},${depthColor.g},${depthColor.b},0)`);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = depthGrad;
        ctx.fillRect(0, 0, displayWidth, displayHeight);
        ctx.restore();
      }
    }

    if (titles.scene && layerScene && !isSceneInside(layers)) {
      ctx.save();
      ctx.globalCompositeOperation = MIX_OPERATION[layerScene.mix];
      ctx.globalAlpha = layerScene.amount;
      ctx.drawImage(titles.scene, 0, 0, titles.scene.width, titles.scene.height, 0, 0, displayWidth, displayHeight);
      ctx.restore();
    }
    drawTitles(titles, layers, true);

    // Apply visual effects after gradient is rendered
    // Apply each active effect in sequence
    // Guard against invalid canvas dimensions
    if (canvas.width === 0 || canvas.height === 0) {
      return;
    }

    // Sequential walk (not a plain forEach) so that at each index the main
    // canvas already reflects every prior effect having run — required for
    // correctness, since a GL-pipeline run's first stage reads the live
    // canvas exactly once as its input. At each index, peek ahead for a
    // *contiguous run* of GL-eligible effects (today: Liquid, Blur zoom/
    // radial) and hand runs of 2+ to glEffectPipeline.ts, which chains them
    // through ping-ponged framebuffers with a single upload + single blit
    // instead of one upload/blit per effect. A run of exactly 1 GL-eligible
    // effect, or a pipeline failure, falls through to the normal per-effect
    // path unchanged.
    let effectIndex = effectStartIndex;
    while (effectIndex < activeEffects.length) {
      if (canvas.width === 0 || canvas.height === 0) break;

      const effectType = activeEffects[effectIndex];
      // An effect that is partly on, or lands on part of the picture: draw it, then lay the picture from just before it back over at what is missing.
      const weight = weightOf(effectType);
      const area = effectAreas[effectType];
      if (weight < 1 || area || breakdownLive.on) {
        if (weight > 0.005) {
          effectCtxCache.clear();
          const partialCtx = buildEffectCtx(effectType, effectIndex);
          if (partialCtx) {
            const before = copyOfCanvas('blend-before');
            runSingleEffect(effectType, partialCtx);
            if (area) { cutArea(effectType, area, before, renderColors, weight); layOver(before, 1); }
            else if (weight < 1) layOver(before, 1 - weight);
          }
        }
        effectCtxCache.clear();
        effectIndex++;
        continue;
      }
      const effectCtx = buildEffectCtx(effectType, effectIndex);
      if (!effectCtx) { effectIndex++; continue; } // imageData fetch failed — skip, same as the old early-return

      const firstStage = getGLStageForEffect(effectType, effectCtx);
      if (firstStage) {
        const runStages: GLEffectStage[] = [firstStage];
        let lookahead = effectIndex + 1;
        while (lookahead < activeEffects.length) {
          const nextType = activeEffects[lookahead];
          if (weightOf(nextType) < 1 || effectAreas[nextType]) break;
          const nextCtx = buildEffectCtx(nextType, lookahead);
          if (!nextCtx) break;
          const nextStage = getGLStageForEffect(nextType, nextCtx);
          if (!nextStage) break;
          runStages.push(nextStage);
          lookahead++;
        }
        // Same staleness issue as the gradient-stage lookahead above: this
        // loop just called buildEffectCtx on every peeked effect (including
        // the one that broke it) before the current GL-eligible effect
        // actually rendered. Clear so a needsImageData effect further down
        // the chain rebuilds its imageData snapshot fresh once this frame's
        // canvas is caught up, rather than reusing a pre-render one.
        effectCtxCache.clear();
        if (runStages.length >= 2) {
          const pipelined = runGLEffectChain(runStages, canvas, ctx, displayWidth, displayHeight);
          if (pipelined) {
            effectIndex = lookahead;
            continue;
          }
          // Pipeline threw — fall through and run this run's effects
          // individually below, same as if no GL eligibility existed.
        }
      }

      runSingleEffect(effectType, effectCtx);
      effectIndex++;
    }

    // Crossfade: composite the pre-switch snapshot on top with decaying
    // alpha. The new frame above is already fully opaque, so this alone
    // produces a fade from old -> new without needing to touch the new
    // frame's own alpha.
    if (switchSnapshotRef.current && switchModeRef.current === 'push') {
      const elapsed = performance.now() - switchStartRef.current;
      if (elapsed < PUSH_MS) {
        const { old, next } = pushOffsets(elapsed / PUSH_MS, pushDirRef.current, displayWidth, displayHeight);
        const fresh = getScratchOffscreen('push', displayWidth, displayHeight);
        const freshCtx = fresh.getContext('2d') as OffscreenCanvasRenderingContext2D;
        freshCtx.clearRect(0, 0, displayWidth, displayHeight);
        freshCtx.drawImage(canvas, 0, 0, displayWidth, displayHeight);
        ctx.save();
        ctx.clearRect(0, 0, displayWidth, displayHeight);
        ctx.drawImage(fresh, next[0], next[1], displayWidth, displayHeight);
        ctx.drawImage(switchSnapshotRef.current, old[0], old[1], displayWidth, displayHeight);
        ctx.restore();
      } else {
        switchSnapshotRef.current = null;
      }
    } else if (switchSnapshotRef.current && switchModeRef.current === 'grow') {
      const elapsed = performance.now() - switchStartRef.current;
      if (elapsed < GROW_MS) {
        const fresh = getScratchOffscreen('push', displayWidth, displayHeight);
        const freshCtx = fresh.getContext('2d') as OffscreenCanvasRenderingContext2D;
        freshCtx.clearRect(0, 0, displayWidth, displayHeight);
        freshCtx.drawImage(canvas, 0, 0, displayWidth, displayHeight);
        ctx.save();
        ctx.clearRect(0, 0, displayWidth, displayHeight);
        ctx.drawImage(switchSnapshotRef.current, 0, 0, displayWidth, displayHeight);
        ctx.beginPath();
        ctx.arc(displayWidth / 2, displayHeight / 2, growRadius(elapsed / GROW_MS, displayWidth, displayHeight), 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(fresh, 0, 0, displayWidth, displayHeight);
        ctx.restore();
      } else {
        switchSnapshotRef.current = null;
      }
    } else if (switchSnapshotRef.current) {
      const elapsed = performance.now() - switchStartRef.current;
      if (elapsed < SWITCH_FADE_MS) {
        ctx.save();
        ctx.globalAlpha = 1 - elapsed / SWITCH_FADE_MS;
        ctx.drawImage(switchSnapshotRef.current, 0, 0, displayWidth, displayHeight);
        ctx.restore();
      } else {
        switchSnapshotRef.current = null;
      }
    }

    drawTitles(titles, layers, false);

    drawBreakdownLabel(ctx, displayWidth, displayHeight);
    }; // end drawRef.current assignment
  // isMobile isn't part of drawParams (InteractiveGradient.tsx's big memo) —
  // it's passed as a separate field on this hook's own params object, which
  // is a fresh object every render, so it can't itself be a meaningful dep.
  // Listed explicitly here instead: it rarely changes (only across the
  // layout breakpoint), but MAX_CANVAS_PIXELS below reads it directly from
  // this closure, so a real value change still needs to force a rebuild —
  // same reasoning as any other non-drawParams closure input.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawParams, isMobile]);
}
