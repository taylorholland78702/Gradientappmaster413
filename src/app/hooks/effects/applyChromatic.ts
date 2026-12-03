import { getScratchImageData } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

export function applyChromatic(P: EffectCtx): void {
  const {
    activeEffects,
    addGradientStops,
    angleCenterX,
    angleCenterY,
    angleStartOffset,
    asciiChars,
    asciiColor,
    asciiSize,
    attractorAnimTime,
    attractorBufferRef,
    attractorPointCount,
    attractorPointsRef,
    attractorScale,
    audioMidsLevel,
    audioSubBassLevel,
    audioTrebleLevel,
    auroraAnimTime,
    auroraBandCount,
    auroraBandHeight,
    auroraWaveSpeed,
    bassThreshold,
    bloomIntensity,
    bloomRadius,
    blurGaussianAmount,
    blurMotionAmount,
    blurMotionDirection,
    blurRadialAmount,
    blurType,
    canvasRef,
    causticsAnimTime,
    causticsBrightness,
    causticsScale,
    chromaticAngle,
    chromaticOffset,
    chromaticTrailsBufferRef,
    chromaticTrailsDecay,
    chromaticTrailsOffset,
    colorShiftHue,
    concentricRingCount,
    concentricRingWidth,
    helixTightness,
    helixTurns,
    ditherLevels,
    ditherType,
    drawParams,
    drawParamsDirtyRef,
    drawRef,
    duotoneColor1,
    duotoneColor2,
    duotoneColor3,
    duotoneIntensity,
    duotoneThreeColor,
    dustCrackleIntensity,
    emojiAnimTime,
    emojiChars,
    emojiOffsetX,
    emojiSize,
    emojiSizeVariation,
    fadeDirection,
    feedbackBufferRef,
    feedbackDecay,
    feedbackRotation,
    feedbackZoom,
    flowAnimTime,
    flowBufferRef,
    flowParticleCount,
    flowParticlesRef,
    flowScale,
    flowThickness,
    gradientAngle,
    gradientAngleRef,
    gradientColors,
    gradientColorsRef,
    gradientType,
    grainIntensity,
    grainType,
    gridColumns,
    gridRotation,
    gridRows,
    gridShapeSize,
    gridSides,
    gridVariation,
    halftoneCMYK,
    halftoneMove,
    halftoneSize,
    halftoneTimeRef,
    halftoneVariation,
    isAudioEnabled,
    isAudioReactive,
    isAutoModeRef,
    isVCRPlayingRef,
    kaleidoAngleRef,
    kaleidoscopeRotateSpeed,
    kaleidoscopeSegments,
    lavaAnimTime,
    lavaBlobCount,
    lavaBlobSize,
    lavaSpeed,
    liquidAnimTime,
    liquidScale,
    liquidStrength,
    marbleAnimTime,
    marbleOctaves,
    marbleTurbulence,
    marbleVeinFreq,
    metaballAnimTime,
    metaballCount,
    metaballSize,
    mirrorMode,
    mirrorTileCount,
    noiseDirection,
    noiseOctaves,
    noiseScale,
    noiseType,
    noiseWarp,
    photoBlendMode,
    photoImageRef,
    photoOpacity,
    pixelSize,
    polygon2Sides,
    posterizeLevels,
    radialBurstCount,
    radialBurstSize,
    radialBurstSpread,
    radialSizeScale,
    reactionDiffusionFeed,
    reactionDiffusionGridRef,
    reactionDiffusionKill,
    reactionDiffusionSpeed,
    resolutionMultiplier,
    shapesCount,
    shapesSides,
    slitScanBufferRef,
    slitScanDirection,
    slitScanIntensity,
    windmillRotations,
    windmillThickness,
    windmillTightness,
    windmillZoom,
    triangleSize,
    topographicBands,
    topographicLineWidth,
    topographicScale,
    juliaReal,
    juliaImaginary,
    juliaZoom,
    juliaIterations,
    juliaCanvasRef,
    truchetSize,
    truchetThickness,
    truchetVariation,
    vhsGlitchIntensity,
    vignetteSoftness,
    vignetteStrength,
    voronoiAnimTime,
    voronoiCellCount,
    voronoiDistortion,
    waveDistortionRotation,
    waveDistortionStrength,
    zoom,
    zoomRef,
    ctx,
    canvas,
    centerX,
    centerY,
    maxRadius,
    fitRadius,
    angleRad,
    cosAngle,
    sinAngle,
    displayWidth,
    displayHeight,
    putScaledImageData,
    getDisplayImageData,
    effectType,
    index,
    isFirstEffect,
    audioModulation,
    imageData
  } = P;
            if (displayWidth <= 1 || displayHeight <= 1) return;
            const src = getDisplayImageData();
            const dst = getScratchImageData('chromatic', ctx, displayWidth, displayHeight);
            // True 2D RGB split: R→upper-left, G stays, B→lower-right
            // Spikes on treble via audioTrebleLevel
            const trebleSpike = isFirstEffect && isAudioReactive ? (audioTrebleLevel / 90) * chromaticOffset * 1.5 : 0;
            const off = Math.min(Math.abs(chromaticOffset) + trebleSpike, displayWidth / 3);
            const offInt = Math.round(off);
            const chromRad = chromaticAngle * Math.PI / 180;
            const chromDx = Math.round(Math.cos(chromRad) * offInt);
            const chromDy = Math.round(Math.sin(chromRad) * offInt);
            // Shift splits the channels by the same step everywhere, along Angle. Radial splits them along the line out
            // of the centre by a step that grows with the distance from it, so the middle stays clean and the fringe
            // builds toward the edges like a lens.
            const radial = P.chromaticMode === 'radial';
            // Past the edge, take the picture mirrored back in rather than repeating the edge pixel. Repeating it left a band along
            // the lower right (blue) and upper left (red) where one channel stopped changing, so the picture looked pulled in.
            const mirrorIn = (v: number, n: number) => { const m = v < 0 ? -v : v > n - 1 ? 2 * (n - 1) - v : v; return m < 0 ? 0 : m > n - 1 ? n - 1 : m; };
            const halfW = displayWidth / 2, halfH = displayHeight / 2, maxR = Math.hypot(halfW, halfH);
            for (let y = 0; y < displayHeight; y++) {
              for (let x = 0; x < displayWidth; x++) {
                const i = (y * displayWidth + x) * 4;
                let sx = chromDx, sy = chromDy;
                if (radial) {
                  const ox = x - halfW, oy = y - halfH;
                  const d = Math.sqrt(ox * ox + oy * oy);
                  if (d > 0.5) { const k = (off * (d / maxR)) / d; sx = ox * k; sy = oy * k; } else { sx = 0; sy = 0; }
                }
                // R channel: shift in negative direction
                const rx = mirrorIn(Math.round(x - sx), displayWidth);
                const ry = mirrorIn(Math.round(y - sy), displayHeight);
                // B channel: shift in positive direction
                const bx = mirrorIn(Math.round(x + sx), displayWidth);
                const by = mirrorIn(Math.round(y + sy), displayHeight);
                dst.data[i]     = src.data[(ry * displayWidth + rx) * 4];
                dst.data[i + 1] = src.data[i + 1]; // G unchanged
                dst.data[i + 2] = src.data[(by * displayWidth + bx) * 4 + 2];
                dst.data[i + 3] = 255;
              }
            }
            putScaledImageData(dst);
}
