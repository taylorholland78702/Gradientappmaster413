import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';
import { applyPixelateShapeGL, detectPixelateShapeGLSupport } from './applyPixelateShapeGL';

export function applyPixelate(P: EffectCtx): void {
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
            // Audio makes pixels SMALLER on beat (more detail = louder signal)
            const audioPixelReduction = isFirstEffect ? Math.floor(audioModulation * pixelSize * 0.85) : 0;
            const pxSize = Math.max(1, pixelSize - audioPixelReduction);
            const shape = P.pixelShape ?? 'square';
            if (shape !== 'square' && detectPixelateShapeGLSupport()) {
              applyPixelateShapeGL(P, shape, Math.max(2, pxSize));
              return;
            }
            if (shape !== 'square' && pxSize >= 10) {
              // Diamond and hex cells: each cell takes the colour at its centre. Below 10px the cells are too many to
              // draw one by one every frame, so without WebGL those sizes stay square.
              const img = P.getDisplayImageData();
              const w = img.width, h = img.height, data = img.data;
              const at = (x: number, y: number): string => {
                const i = (Math.max(0, Math.min(h - 1, Math.round(y))) * w + Math.max(0, Math.min(w - 1, Math.round(x)))) * 4;
                return `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
              };
              ctx.save();
              ctx.lineWidth = 1;
              if (shape === 'diamond') {
                const half = pxSize / 2;
                for (let j = 0, cy = 0; cy < displayHeight + half; j++, cy += half) {
                  for (let cx = (j % 2) * half; cx < displayWidth + pxSize; cx += pxSize) {
                    const c = at(cx, cy);
                    ctx.fillStyle = c; ctx.strokeStyle = c;
                    ctx.beginPath();
                    ctx.moveTo(cx - half, cy); ctx.lineTo(cx, cy - half); ctx.lineTo(cx + half, cy); ctx.lineTo(cx, cy + half);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                  }
                }
              } else {
                const hexW = pxSize, hexH = pxSize * 1.1547, rowStep = hexH * 0.75;
                for (let j = 0, cy = 0; cy < displayHeight + hexH; j++, cy += rowStep) {
                  for (let cx = (j % 2) * (hexW / 2); cx < displayWidth + hexW; cx += hexW) {
                    const c = at(cx, cy);
                    ctx.fillStyle = c; ctx.strokeStyle = c;
                    ctx.beginPath();
                    ctx.moveTo(cx, cy - hexH / 2); ctx.lineTo(cx + hexW / 2, cy - hexH / 4); ctx.lineTo(cx + hexW / 2, cy + hexH / 4);
                    ctx.lineTo(cx, cy + hexH / 2); ctx.lineTo(cx - hexW / 2, cy + hexH / 4); ctx.lineTo(cx - hexW / 2, cy - hexH / 4);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                  }
                }
              }
              ctx.restore();
              return;
            }
            const pxTmp = getScratchCanvas('pixelate', Math.max(1, Math.floor(displayWidth / pxSize)), Math.max(1, Math.floor(displayHeight / pxSize)));
            const pxCtx = pxTmp.getContext('2d');
            if (pxCtx) {
              pxCtx.drawImage(canvas, 0, 0, pxTmp.width, pxTmp.height);
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(pxTmp, 0, 0, displayWidth, displayHeight);
              ctx.imageSmoothingEnabled = true;
            }
}
