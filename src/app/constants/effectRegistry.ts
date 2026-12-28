import type { EffectCtx } from '../hooks/canvasDrawTypes';
// Single source of truth for every effect: its draw function, display label,
// relative compute cost, modulation category (for audio-binding pools), and
// whether it visibly reacts to audio. Previously this same information was
// hand-maintained across SIX independent places (EFFECT_DRAW_FNS registry,
// the EffectType union + ALL_EFFECTS/AUDIO_EFFECTS arrays, EFFECT_COST,
// EFFECT_MOD_CATEGORY, and EffectsTab.tsx's effectsList) that all had to be
// edited together by hand every time an effect was added, removed, or
// renamed — exactly the kind of drift that made merging Zoom Blur into Blur
// fiddly. EffectType, ALL_EFFECTS, AUDIO_EFFECTS, EFFECT_DRAW_FNS,
// EFFECT_COST, and EFFECT_MOD_CATEGORY are now all *derived* from this one
// object; only the EffectSection UI block in EffectsTab.tsx (genuinely
// bespoke JSX per effect, not metadata) still needs a manual touch.
import { applyAscii } from '../hooks/effects/applyAscii';
import { applyAuraGlow } from '../hooks/effects/applyAuraGlow';
import { applyBloom } from '../hooks/effects/applyBloom';
import { applyBlur } from '../hooks/effects/applyBlur';
import { applyBlurZoomGL, applyBlurRadialGL, detectBlurGLSupport } from '../hooks/effects/applyBlurGL';
import { applyChromatic } from '../hooks/effects/applyChromatic';
import { applyChromaticTrailsWorkerAuto } from '../hooks/effects/applyChromaticTrailsWorkerAuto';
import { applyCrt } from '../hooks/effects/applyCrt';
import { applyDada } from '../hooks/effects/applyDada';
import { applyDitherWorkerAuto } from '../hooks/effects/applyDitherWorkerAuto';
import { applyDuotone } from '../hooks/effects/applyDuotone';
import { applyEmoji } from '../hooks/effects/applyEmoji';
import { applyFeedback } from '../hooks/effects/applyFeedback';
import { applyGesso } from '../hooks/effects/applyGesso';
import { applyGrain } from '../hooks/effects/applyGrain';
import { applyGridEffectWorkerAuto } from '../hooks/effects/applyGridEffectWorkerAuto';
import { applyHalftoneWorkerAuto } from '../hooks/effects/applyHalftoneWorkerAuto';
import { applyImpasto } from '../hooks/effects/applyImpasto';
import { applyInvert } from '../hooks/effects/applyInvert';
import { applyKaleidoscope } from '../hooks/effects/applyKaleidoscope';
import { applyLiquid } from '../hooks/effects/applyLiquid';
import { applyLiquidGL, detectLiquidGLSupport } from '../hooks/effects/applyLiquidGL';
import { applyMirror } from '../hooks/effects/applyMirror';
import { applyMirrorGL, detectMirrorGLSupport } from '../hooks/effects/applyMirrorGL';
import { applyNestedFrames } from '../hooks/effects/applyNestedFrames';
import { applyPolarWarp } from '../hooks/effects/applyPolarWarp';
import { applyNeonEdges } from '../hooks/effects/applyNeonEdges';
import { applyTilePuzzle } from '../hooks/effects/applyTilePuzzle';
import { applyDatamosh } from '../hooks/effects/applyDatamosh';
import { applyGlitch } from '../hooks/effects/applyGlitch';
import { applyFilm } from '../hooks/effects/applyFilm';
import { applyStipple } from '../hooks/effects/applyStipple';
import { applyBeads } from '../hooks/effects/applyBeads';
import { applyQuadMosaic } from '../hooks/effects/applyQuadMosaic';
import { applyEngrave } from '../hooks/effects/applyEngrave';
import { applySmear } from '../hooks/effects/applySmear';
import { applyCaption } from '../hooks/effects/applyCaption';
import { applyAnnotate } from '../hooks/effects/applyAnnotate';
import { applyHeatHalo } from '../hooks/effects/applyHeatHalo';
import { applyThinFilm } from '../hooks/effects/applyThinFilm';
import { applyFloor } from '../hooks/effects/applyFloor';
import { applyVanish } from '../hooks/effects/applyVanish';
import { applySlats } from '../hooks/effects/applySlats';
import { applyPointBloom } from '../hooks/effects/applyPointBloom';
import { applyCheckerWarp } from '../hooks/effects/applyCheckerWarp';
import { applyDroste } from '../hooks/effects/applyDroste';
import { applyShatter } from '../hooks/effects/applyShatter';
import { applyTrack } from '../hooks/effects/applyTrack';
import { applyGlassLens } from '../hooks/effects/applyGlassLens';
import { applyTileWall } from '../hooks/effects/applyTileWall';
import { applyRowSlide } from '../hooks/effects/applyRowSlide';
import { applyLayer } from '../hooks/effects/applyLayer';
import { applyLayerSplit } from '../hooks/effects/applyLayerSplit';
import { applyBackdrop } from '../hooks/effects/applyBackdrop';
import { applyFrost } from '../hooks/effects/applyFrost';
import { applyPedal } from '../hooks/effects/applyPedal';
import { applyLoss } from '../hooks/effects/applyLoss';
import { applyScreen } from '../hooks/effects/applyScreen';
import { applyPixelSort } from '../hooks/effects/applyPixelSort';
import { applyRain } from '../hooks/effects/applyRain';
import { applyHunt } from '../hooks/effects/applyHunt';
import { applyOilPaint } from '../hooks/effects/applyOilPaint';
import { applyPhoto } from '../hooks/effects/applyPhoto';
import { applyPixelate } from '../hooks/effects/applyPixelate';
import { applyPosterizeBands } from '../hooks/effects/applyPosterizeBands';
import { applyShift } from '../hooks/effects/applyShift';
import { applySlitScan } from '../hooks/effects/applySlitScan';
import { applyTriangulateWorkerAuto } from '../hooks/effects/applyTriangulateWorkerAuto';
import { applyVhs } from '../hooks/effects/applyVhs';
import { applyVignette } from '../hooks/effects/applyVignette';
import { applyWave } from '../hooks/effects/applyWave';
import { applyWaveGL, detectWaveGLSupport } from '../hooks/effects/applyWaveGL';

interface EffectRegistryEntry {
  drawFn: (P: EffectCtx) => void;
  label: string;
  // Relative per-frame compute cost (1 = simple single-pass canvas op).
  // Used by feelingLucky's remix budget and the manual Multi-FX toggle to
  // cap how much gets stacked at once — see MULTI_FX_COST_BUDGET below.
  cost: number;
  // MODULATABLE_PARAMS `category` string(s) this effect's sliders live
  // under, so shuffleAudiovisuals can scope random Modulation bindings to
  // whatever's actually on screen.
  category: string[];
  // Whether this effect visibly pulses/reacts to audio on its own (drives
  // AUDIO_EFFECTS, which biases which effects get picked when audio is
  // active).
  audio: boolean;
}

// Only Blur's Zoom/Radial modes have a genuine per-pixel bottleneck worth a
// GPU port (10-12 texture samples + trig per pixel at full resolution, no
// downsampling compromise — every other effect in this registry is a
// single sample per pixel, already cheap). Gaussian/Motion already run via
// native ctx.filter/ctx.drawImage, so this checks blurType before even
// attempting GL, same reasoning as the gradient layer's sweep/helix-only
// GL wrappers (see gradients/_registry.ts).
function applyBlurAuto(P: EffectCtx): void {
  if ((P.blurType === 'zoom' || P.blurType === 'radial') && detectBlurGLSupport()) {
    try {
      if (P.blurType === 'zoom') applyBlurZoomGL(P); else applyBlurRadialGL(P);
      return;
    } catch (err) {
      console.error('WebGL Blur failed, falling back to CPU:', err);
    }
  }
  applyBlur(P);
}

// Liquid is single-sample-per-pixel (doesn't meet the multi-sample bar
// above) but its displacement math is 6 sin/cos calls per pixel — CPU
// transcendentals are notably slower than basic ALU ops, while GPUs have
// dedicated fast transcendental hardware, so the CPU/GPU gap here is larger
// than "1 sample" suggests. See applyLiquidGL.ts.
function applyLiquidAuto(P: EffectCtx): void {
  if (detectLiquidGLSupport()) {
    try {
      applyLiquidGL(P);
      return;
    } catch (err) {
      console.error('WebGL Liquid failed, falling back to CPU:', err);
    }
  }
  applyLiquid(P);
}

// Same reasoning as applyLiquidAuto above. See
// applyWaveGL.ts.
function applyWaveAuto(P: EffectCtx): void {
  if (detectWaveGLSupport()) {
    try {
      applyWaveGL(P);
      return;
    } catch (err) {
      console.error('WebGL Wave failed, falling back to CPU:', err);
    }
  }
  applyWave(P);
}

// Mirror's CPU path is already native ctx.drawImage calls (not a per-pixel
// loop), so this isn't closing a CPU bottleneck — it exists so Mirror can
// participate in a GL-pipeline chain instead of breaking one. See
// applyMirrorGL.ts.
function applyMirrorAuto(P: EffectCtx): void {
  if (detectMirrorGLSupport()) {
    try {
      applyMirrorGL(P);
      return;
    } catch (err) {
      console.error('WebGL Mirror failed, falling back to CPU:', err);
    }
  }
  applyMirror(P);
}

// Alphabetical by id — this order is what both the Effects-tab button grid
// and ALL_EFFECTS iterate in, so keep new entries sorted in.
const EFFECT_REGISTRY = {
  'annotate': { drawFn: applyAnnotate, label: 'Annotate', cost: 2, category: ['Annotate'], audio: false },
  ascii: { drawFn: applyAscii, label: 'ASCII', cost: 2, category: ['ASCII'], audio: false },
  // Generative overlay (a few drifting native-radial-gradient light
  // sources, doesn't sample the frame beneath it) — no per-pixel loop at
  // all, same technique Aurora/Fade already use, so this sits a tier below
  // the ImageData-based generative effects.
  'aura-glow': { drawFn: applyAuraGlow, label: 'Aura Glow', cost: 2, category: ['Aura Glow'], audio: true },
  'beads': { drawFn: applyBeads, label: 'Beads', cost: 2, category: ['Beads'], audio: false },
  bloom: { drawFn: applyBloom, label: 'Bloom', cost: 1, category: ['Bloom', 'Streak'], audio: true },
  blur: { drawFn: applyBlurAuto, label: 'Blur', cost: 2, category: ['Blur'], audio: true },
  // Rotated, elongated daubs following the local brightness contour (a
  // classic non-photorealistic-rendering trick — strokes read as painted
  // along the shape rather than a uniform hatch). Same per-cell-shape cost
  // tier as Grid, so Worker-backed like it.
  'caption': { drawFn: applyCaption, label: 'Caption', cost: 1, category: ['Caption'], audio: false },
  chromatic: { drawFn: applyChromatic, label: 'Chromatic', cost: 2, category: ['Chromatic'], audio: true },
  'chromatic-trails': { drawFn: applyChromaticTrailsWorkerAuto, label: 'Chroma Trails', cost: 3, category: ['Chroma Trails'], audio: false },
  // Full-resolution barrel-distortion remap plus a per-pixel subpixel mask —
  // same cost tier as Blur/Chromatic.
  crt: { drawFn: applyCrt, label: 'Cathode', cost: 2, category: ['Cathode'], audio: false },
  // Photomontage cut-up — slices the canvas into a panel grid, each panel
  // reading from a different (flipped/rotated) part of the same image with
  // a torn-paper seam between them. Capped working resolution like
  dada: { drawFn: applyDada, label: 'Dada', cost: 3, category: ['Dada'], audio: false },
  // Organic noise-driven pixel warp, distinct from Liquid's periodic
  // sine-wave ripple — full-resolution per-pixel remap, same cost tier as
  // Liquid.
  'datamosh': { drawFn: applyDatamosh, label: 'Datamosh', cost: 3, category: ['Datamosh'], audio: false },
  dither: { drawFn: applyDitherWorkerAuto, label: 'Dither', cost: 3, category: ['Dither'], audio: false },
  duotone: { drawFn: applyDuotone, label: 'Duotone', cost: 2, category: ['Duotone'], audio: true },
  emoji: { drawFn: applyEmoji, label: 'Emoji', cost: 2, category: ['Emoji'], audio: false },
  feedback: { drawFn: applyFeedback, label: 'Feedback', cost: 2, category: ['Feedback'], audio: true },
  // Was priced as cost 1 (same tier as simple single-pass ops) despite doing
  // full-resolution getDisplayImageData + per-pixel trig/bilinear remap —
  // the same class of work as Blur/Chromatic, which cost 2. Under-pricing
  // let Multi-FX/Remix stack it alongside genuinely cheap effects thinking
  // the combined cost was low when it wasn't.
  // Robert Ryman: the ground itself as subject — desaturates and lifts
  // toward near-white, then a fine brushed-texture noise pass. Audio only
  // ever deepens texture, never reintroduces color.
  'film': { drawFn: applyFilm, label: 'Film', cost: 3, category: ['Film Stock', 'Film Burn'], audio: false },
  gesso: { drawFn: applyGesso, label: 'Gesso', cost: 1, category: ['Gesso'], audio: true },
  'glitch': { drawFn: applyGlitch, label: 'Glitch', cost: 2, category: ['Glitch Blocks', 'Row Smear', 'Scan Tear'], audio: false },
  grain: { drawFn: applyGrain, label: 'Grain', cost: 2, category: ['Grain'], audio: true },
  'grid-effect': { drawFn: applyGridEffectWorkerAuto, label: 'Grid', cost: 3, category: ['Grid', 'Grid Effect'], audio: false },
  // CMYK mode (halftoneCMYK, ~40% of shuffles) draws 4 full rotated dot
  // grids with individual ctx.arc()+fill() calls each — even capped (see
  // applyHalftone.ts) that's several times costlier than a single-pass
  // per-pixel effect, so this sits a tier above Dither/Triangulate/Grid.
  halftone: { drawFn: applyHalftoneWorkerAuto, label: 'Halftone', cost: 4, category: ['Halftone'], audio: false },
  // Sobel-derived normal map relit against a directional light — the bump
  // exaggeration + light angle actually simulate raised paint catching and
  // losing light, distinct from Oil Paint's flat color-daub look. Runs
  // synchronously like Oil Paint (see its comment above on why a Worker's
  // one-frame-stale handoff can race the idle-skip optimization) — its
  // working resolution is capped the same way for the same reason.
  'engrave': { drawFn: applyEngrave, label: 'Engrave', cost: 3, category: ['Engrave'], audio: false },
  'heat-halo': { drawFn: applyHeatHalo, label: 'Heat Halo', cost: 2, category: ['Heat Halo'], audio: false },
  'thin-film': { drawFn: applyThinFilm, label: 'Thin Film', cost: 2, category: ['Thin Film'], audio: false },
  'floor': { drawFn: applyFloor, label: 'Floor', cost: 2, category: ['Floor'], audio: false },
  'vanish': { drawFn: applyVanish, label: 'Vanish', cost: 3, category: ['Vanish'], audio: false },
  'slats': { drawFn: applySlats, label: 'Slats', cost: 2, category: ['Slats'], audio: false },
  'point-bloom': { drawFn: applyPointBloom, label: 'Point Bloom', cost: 3, category: ['Point Bloom'], audio: false },
  'checker-warp': { drawFn: applyCheckerWarp, label: 'Checker Warp', cost: 2, category: ['Checker Warp'], audio: false },
  'droste': { drawFn: applyDroste, label: 'Droste', cost: 3, category: ['Droste'], audio: false },
  'shatter': { drawFn: applyShatter, label: 'Shatter', cost: 3, category: ['Shatter'], audio: false },
  'track': { drawFn: applyTrack, label: 'Track', cost: 2, category: ['Track'], audio: false },
  'glass-lens': { drawFn: applyGlassLens, label: 'Glass Lens', cost: 3, category: ['Glass Lens'], audio: false },
  'tile-wall': { drawFn: applyTileWall, label: 'Tile Wall', cost: 4, category: ['Tile Wall'], audio: false },
  'row-slide': { drawFn: applyRowSlide, label: 'Row Slide', cost: 2, category: ['Row Slide'], audio: false },
  'layer': { drawFn: applyLayer, label: 'Overlay', cost: 3, category: ['Layer'], audio: false },
  'layersplit': { drawFn: applyLayerSplit, label: 'Split', cost: 3, category: ['Layer Split'], audio: false },
  'backdrop': { drawFn: applyBackdrop, label: 'Backdrop', cost: 2, category: ['Backdrop'], audio: false },
  'frostglass': { drawFn: applyFrost, label: 'Frosted Glass', cost: 3, category: ['Frosted Glass'], audio: false },
  'pedal': { drawFn: applyPedal, label: 'Pedal', cost: 3, category: ['Pedal'], audio: false },
  'signalloss': { drawFn: applyLoss, label: 'Signal Loss', cost: 3, category: ['Signal Loss'], audio: false },
  'screenshot': { drawFn: applyScreen, label: 'Filmed Screen', cost: 2, category: ['Filmed Screen'], audio: false },
  'pixelsort': { drawFn: applyPixelSort, label: 'Pixel Sort', cost: 4, category: ['Pixel Sort'], audio: false },
  'rainwindow': { drawFn: applyRain, label: 'Rain Window', cost: 3, category: ['Rain Window'], audio: false },
  'focushunt': { drawFn: applyHunt, label: 'Focus Hunt', cost: 3, category: ['Focus Hunt'], audio: false },
  impasto: { drawFn: applyImpasto, label: 'Impasto', cost: 4, category: ['Impasto'], audio: false },
  invert: { drawFn: applyInvert, label: 'Invert', cost: 1, category: ['Invert'], audio: false },
  kaleidoscope: { drawFn: applyKaleidoscope, label: 'Kaleido', cost: 1, category: ['Kaleidoscope'], audio: true },
  // Same under-pricing issue as Liquid above — full-res per-pixel
  // coordinate-distortion math, priced like a cheap single-pass op.
  liquid: { drawFn: applyLiquidAuto, label: 'Liquid', cost: 2, category: ['Liquid'], audio: false },
  mirror: { drawFn: applyMirrorAuto, label: 'Mirror', cost: 2, category: ['Mirror'], audio: true },
  // Neighborhood mode-filter (each pixel replaced by the average color of
  // its most-common local intensity band) — O(width * height * radius^2),
  // the heaviest per-pixel scan in the registry, so this sits at the top
  // cost tier alongside Halftone's multi-pass dot rendering. Runs
  // synchronously (not Worker-backed like Dither/Halftone) — its working
  // resolution is already capped (see oilPaintDownscale.ts) to keep the
  // scan cheap regardless of real canvas size, and a Worker's one-frame-
  // stale-result handoff turned out to race the main draw loop's own
  // "skip drawing once the gradient has converged" idle optimization: the
  // worker's response could arrive after the loop had already stopped
  // calling draw() for good, leaving the finished result computed but
  // never painted — reads as the canvas freezing and refusing to update.
  'neon-edges': { drawFn: applyNeonEdges, label: 'Neon Edges', cost: 3, category: ['Neon Edges'], audio: false },
  'nested-frames': { drawFn: applyNestedFrames, label: 'Nested Frames', cost: 2, category: ['Nested Frames'], audio: false },
  'oil-paint': { drawFn: applyOilPaint, label: 'Oil Paint', cost: 4, category: ['Oil Paint'], audio: false },
  photo: { drawFn: applyPhoto, label: 'Photo', cost: 1, category: ['Photo'], audio: true },
  pixelate: { drawFn: applyPixelate, label: 'Pixelate', cost: 1, category: ['Pixelate'], audio: false },
  'polar-warp': { drawFn: applyPolarWarp, label: 'Polar Warp', cost: 2, category: ['Polar Warp'], audio: false },
  posterize: { drawFn: applyPosterizeBands, label: 'Posterize', cost: 1, category: ['Posterize', 'Hard Bands'], audio: true },
  'quad-mosaic': { drawFn: applyQuadMosaic, label: 'Quad Mosaic', cost: 3, category: ['Quad Mosaic'], audio: false },
  shift: { drawFn: applyShift, label: 'Shift', cost: 1, category: ['Shift'], audio: true },
  'slit-scan': { drawFn: applySlitScan, label: 'Slit-Scan', cost: 2, category: ['Slit-Scan'], audio: false },
  'smear': { drawFn: applySmear, label: 'Smear', cost: 3, category: ['Smear'], audio: false },
  'stipple': { drawFn: applyStipple, label: 'Stipple', cost: 2, category: ['Stipple'], audio: true },
  'tile-puzzle': { drawFn: applyTilePuzzle, label: 'Tile Puzzle', cost: 2, category: ['Tile Puzzle'], audio: false },
  triangulate: { drawFn: applyTriangulateWorkerAuto, label: 'Triangulate', cost: 3, category: ['Triangulate'], audio: false },
  vhs: { drawFn: applyVhs, label: 'VHS', cost: 2, category: ['VHS'], audio: true },
  vignette: { drawFn: applyVignette, label: 'Vignette', cost: 1, category: ['Vignette'], audio: true },
  // Was priced at cost 2 (single-pass-per-pixel tier, alongside Liquid/
  // Liquid) but its per-pixel work is heavier than that tier assumes: a
  // 4-tap directional smear plus 3 valueNoise calls and a hash2 call per
  // pixel for the warp field, paper blotch, and fiber grain — comparable to
  // or more than Dada, already priced at cost 3.
  wave: { drawFn: applyWaveAuto, label: 'Wave', cost: 2, category: ['Wave'], audio: true },
} satisfies Record<string, EffectRegistryEntry>;

// 'none' is a legacy sentinel value (never a real registered effect — no
// drawFn, never appears in EFFECT_DRAW_FNS/ALL_EFFECTS) that a few unrelated
// enum-like props (e.g. gridRotationDirection) happen to reuse the string
// 'none' for; kept in the type union for callers that still compare against
// it defensively.
export type EffectType = keyof typeof EFFECT_REGISTRY | 'none';

export const EFFECT_IDS = Object.keys(EFFECT_REGISTRY) as EffectType[];

// Effects that Layers now does better: Caption is Text there, and Layer is Second scene. Looks saved with one still draw it and
// show its settings, but it can't be picked and Shuffle leaves it out.
export const RETIRED_EFFECTS: EffectType[] = ['caption', 'layer'];

// Every effect that has a button in the Effects tab, in the order the grid
// renders them.
export const EFFECTS_UI_LIST: EffectType[] = EFFECT_IDS.filter((id) => !RETIRED_EFFECTS.includes(id));

// Kept in sync automatically now (derived from EFFECT_IDS) — every effect
// that has a button belongs here so Shuffle can pick it, and nothing
// without a button is listed. Exception: 'photo' has a button but is
// deliberately excluded from this pool — it's a no-op until the user
// uploads an image, so a random shuffle landing on it would just look
// broken.
export const ALL_EFFECTS: EffectType[] = EFFECTS_UI_LIST.filter((id) => id !== 'photo');

// Same 'photo' exclusion as ALL_EFFECTS above, for the same reason — it's
// flagged audio:true (it does react once an image is loaded) but a random
// pick here has no way to know whether one actually has been.
export const AUDIO_EFFECTS: EffectType[] = EFFECTS_UI_LIST.filter(
  (id) => EFFECT_REGISTRY[id as keyof typeof EFFECT_REGISTRY].audio && id !== 'photo',
);

export const EFFECT_LABELS: Record<string, string> = Object.fromEntries(
  EFFECT_IDS.map((id) => [id, EFFECT_REGISTRY[id as keyof typeof EFFECT_REGISTRY].label]),
);

export const EFFECT_DRAW_FNS: Record<string, (P: EffectCtx) => void> = Object.fromEntries(
  EFFECT_IDS.map((id) => [id, EFFECT_REGISTRY[id as keyof typeof EFFECT_REGISTRY].drawFn]),
);

export const EFFECT_COST: Partial<Record<EffectType, number>> = Object.fromEntries(
  EFFECT_IDS.map((id) => [id, EFFECT_REGISTRY[id as keyof typeof EFFECT_REGISTRY].cost]),
);

export const EFFECT_MOD_CATEGORY: Record<string, string[]> = Object.fromEntries(
  EFFECT_IDS.map((id) => [id, EFFECT_REGISTRY[id as keyof typeof EFFECT_REGISTRY].category]),
);
