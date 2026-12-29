import { MOTION_LEVELS, motionSettings, setMotionSettings } from '../utils/audioMotion';
import { orientedGrid } from '../utils/canvasScale';
import { blendLive } from '../utils/lookBlend';
import { NO_LAYERS } from '../utils/layers';
import { NO_AREAS } from '../utils/effectAreas';
import { NO_WEIGHTS } from '../utils/blendLooks';
import type { Snapshot, SnapshotParams } from './snapshotTypes';
import { useCallback } from 'react';
import { DEFAULT_PALETTE_BIAS, DEFAULT_PALETTE_SHARP } from '../utils/color';
import { type GradientType, DEFAULT_COLORS, migrateId } from '../constants/gradientEffects';

export type { SnapshotParams };

export function useSnapshot(params: SnapshotParams) {
  const {
    rotationDirection, setRotationDirection, gridRotationDirection, setGridRotationDirection,
    activeEffects, angleCenterX, angleCenterY, angleStartOffset, angleHardEdge, setAngleHardEdge, asciiChars, asciiColor,
    asciiSize, auroraBandCount, auroraBandHeight, auroraWaveSpeed, autoGainEnabled, depthLayerEnabled, depthLayerStrength, layers, setLayers, blendGradient, setBlendGradient, blendEffects, effectAreas, setBlendEffects, setEffectAreas, baseAIColors,
    bassBeatSync, bassMax, bassMin, bassMultiplier, bassSmoothing, bassThreshold,
    bloomIntensity, bloomRadius, blurGaussianAmount, blurMotionAmount, blurMotionDirection, blurRadialAmount,
    blurType, causticsBrightness, causticsScale, causticsSpeed, chromaticAngle, chromaticOffset,
    chromaticTrailsDecay, chromaticTrailsOffset, colorShiftHue,
    concentricRingCount, concentricRingWidth,
    helixTightness, helixTurns, contrastBeatEnabled, digitalNoiseIntensity, ditherLevels, ditherType, ditherScale,
    oilPaintRadius, setOilPaintRadius, oilPaintLevels, setOilPaintLevels,
    impastoStrength, setImpastoStrength, impastoLightAngle, setImpastoLightAngle,
    dadaPanels, setDadaPanels, dadaChaos, setDadaChaos,
    auraGlowCount, auraGlowSpeed, auraGlowOpacity,
    fieldContrast, paletteMode, fieldScale, fieldSpeed, fieldShapes, fieldSwirl, paletteStops, paletteBias, paletteSharp, audioHueDrift, paletteBands, invertAmount, structuralSeed, audioBindings,
    voronoiAnimTime, auroraAnimTime, causticsAnimTime, lavaAnimTime, marbleAnimTime,
    metaballAnimTime, flowAnimTime, liquidAnimTime, emojiAnimTime, attractorAnimTime, tilingAnimTime,
    waveInterferenceAnimTime, meshWireframeAnimTime,
    duotoneColor1, duotoneColor2, duotoneColor3, duotoneIntensity, duotoneThreeColor, dustCrackleColor, dustCrackleIntensity, dustCrackleLength,
    emojiChars, emojiOffsetX, emojiRotateSpeed, emojiSize, emojiSizeVariation, fadeDirection, fadeMode,
    feedbackDecay, feedbackRotation, feedbackZoom, 
    flowParticleCount, flowScale, flowSpeed, flowThickness, attractorPointCount, attractorScale, attractorSpeed, attractorDotSize, attractorTrailFade,
    particlesCount, particlesSpeed, particlesSize, particlesTrail, particlesGravity, particlesSides, particlesMode,
    marksCount, marksSize, marksDecay,
    tilingSize, tilingSymmetry, tilingComplexity, tilingRotation, tilingRowOffset,
    waveInterferenceSourceCount, waveInterferenceFrequency, waveInterferenceSpeed,
    meshWireframeGridSize, meshWireframeJitter, meshWireframeLineWidth,
    fireworksCount, fireworksParticleCount, fireworksTrailFade,
    lightningBoltCount, lightningJitter, lightningBranchiness,
    reactionDiffusionFeed, reactionDiffusionKill, reactionDiffusionSpeed,
    topographicScale, topographicBands, topographicLineWidth,
    juliaReal, juliaImaginary, juliaZoom, juliaIterations, juliaSpeed,
    gradientAngle, gradientColors, gradientType, grainIntensity, grainSize,
    gessoWhiteness, gessoTexture, gessoResponse,
    grainType, gridCellAngleStep, gridColumns, gridHardEdge, setGridHardEdge, gridRotation, gridRows, gridShapeSize, gridSides,
    gridVariation, halftoneCMYK, halftoneMove, halftoneMoveSpeed, halftoneSize, halftoneVariation,
    hexGridSize, isAudioEnabled, isAudioReactive,
    kaleidoscopeRotateSpeed, kaleidoscopeSegments, lavaBlobCount, lavaBlobSize, lavaSpeed, lightLeakIntensity,
    linesAngle, linesCount, linesThickness, liquidScale, liquidStrength, liquifyStrength, crtIntensity, crtScanlineSpacing,
    marbleOctaves, marbleSpeed, marbleTurbulence, marbleVeinFreq, masterSensitivity,
    metaballCount, metaballSize, metaballSpeed, midsBeatSync, midsMax, midsMin,
    midsMultiplier, midsSmoothing, midsThreshold, mirrorMode, mirrorTileCount,
    noiseDirection, noiseOctaves, noiseScale, noiseType,
    noiseWarp, paletteBeatEnabled, photoBlendMode, photoImageRef, photoOpacity, pinchStrength,
    pixelSize, polygon2Sides,
    posterizeLevels, radialBurstCount, radialBurstSize,
    radialBurstSpread, radialSizeScale, radialHardEdge, setRadialHardEdge, resolutionMultiplier,
    noiseAnimTime, setNoiseAnimTime, noiseSpeed, setNoiseSpeed, radialAnimTime, setRadialAnimTime, radialSpeed, setRadialSpeed,
    sepiaIntensity, setActiveEffects, setAngleCenterX,
    setAngleCenterY, setAngleStartOffset, setAsciiChars, setAsciiColor, setAsciiSize, setAuroraBandCount,
    setAuroraBandHeight, setAuroraWaveSpeed, setAutoGainEnabled, setDepthLayerEnabled, setDepthLayerStrength, setBaseAIColors, setBassBeatSync, setBassMax,
    setBassMin, setBassMultiplier, setBassSmoothing, setBassThreshold, setBloomIntensity, setBloomRadius,
    setBlurGaussianAmount, setBlurMotionAmount, setBlurMotionDirection, setBlurRadialAmount, setBlurType, setCausticsBrightness,
    setCausticsScale, setCausticsSpeed, setChromaticAngle, setChromaticOffset, setChromaticTrailsDecay, setChromaticTrailsOffset,
    setColorShiftHue, setConcentricRingCount, setConcentricRingWidth, setHelixTightness, setHelixTurns,
    setContrastBeatEnabled, setDigitalNoiseIntensity, setDitherLevels, setDitherType, setDitherScale,
    setAuraGlowCount, setAuraGlowSpeed, setAuraGlowOpacity,
    setFieldContrast, setPaletteMode, setFieldScale, setFieldSpeed, setFieldShapes, setFieldSwirl, setPaletteStops, setPaletteBias, setPaletteSharp, setAudioHueDrift, setPaletteBands, setInvertAmount, setStructuralSeed, setAudioBindings,
    setVoronoiAnimTime, setAuroraAnimTime, setCausticsAnimTime, setLavaAnimTime, setMarbleAnimTime,
    setMetaballAnimTime, setFlowAnimTime, setLiquidAnimTime, setEmojiAnimTime, setAttractorAnimTime, setTilingAnimTime,
    setWaveInterferenceAnimTime, setMeshWireframeAnimTime,
    setDuotoneColor1, setDuotoneColor2,
    setDuotoneColor3, setDuotoneIntensity, setDuotoneThreeColor, setDustCrackleColor, setDustCrackleIntensity, setDustCrackleLength, setEmojiChars, setEmojiOffsetX,
    setEmojiRotateSpeed, setEmojiSize, setEmojiSizeVariation, setFadeDirection, setFadeMode, setFeedbackDecay, setFeedbackRotation,
    setFeedbackZoom, setFlowParticleCount, setFlowScale,
    setFlowSpeed, setFlowThickness, setAttractorPointCount, setAttractorScale, setAttractorSpeed, setAttractorDotSize, setAttractorTrailFade,
    setParticlesCount, setParticlesSpeed, setParticlesSize, setParticlesTrail, setParticlesGravity, setParticlesSides, setParticlesMode,
    setMarksCount, setMarksSize, setMarksDecay,
    setTilingSize, setTilingSymmetry, setTilingComplexity, setTilingRotation, setTilingRowOffset,
    setWaveInterferenceSourceCount, setWaveInterferenceFrequency, setWaveInterferenceSpeed,
    setMeshWireframeGridSize, setMeshWireframeJitter, setMeshWireframeLineWidth,
    setFireworksCount, setFireworksParticleCount, setFireworksTrailFade,
    setLightningBoltCount, setLightningJitter, setLightningBranchiness,
    setReactionDiffusionFeed, setReactionDiffusionKill, setReactionDiffusionSpeed,
    setTopographicScale, setTopographicBands, setTopographicLineWidth,
    setJuliaReal, setJuliaImaginary, setJuliaZoom, setJuliaIterations, setJuliaSpeed,
    setGradientAngle, setGradientColors, setGradientType, setGrainIntensity, setGrainType, setGrainSize,
    setGessoWhiteness, setGessoTexture, setGessoResponse,
    setGridCellAngleStep, setGridColumns,
    setGridRotation, setGridRows, setGridShapeSize, setGridSides, setGridVariation, setHalftoneCMYK,
    setHalftoneMove, setHalftoneMoveSpeed, setHalftoneSize, setHalftoneVariation, setHexGridSize,
    setIsAudioEnabled, setIsAudioReactive, setKaleidoscopeRotateSpeed, setKaleidoscopeSegments,
    setLavaBlobCount, setLavaBlobSize, setLavaSpeed, setLightLeakIntensity, setLinesAngle, setLinesCount,
    setLinesThickness, setLiquidScale, setLiquidStrength, setLiquifyStrength, setCrtIntensity, setCrtScanlineSpacing, setMarbleOctaves, setMarbleSpeed, setMarbleTurbulence,
    setMarbleVeinFreq, setMasterSensitivity, setMetaballCount, setMetaballSize,
    setMetaballSpeed, setMidsBeatSync, setMidsMax, setMidsMin, setMidsMultiplier, setMidsSmoothing,
    setMidsThreshold, setMirrorMode, setMirrorTileCount,
    setNoiseDirection, setNoiseOctaves, setNoiseScale, setNoiseType, setNoiseWarp, setPaletteBeatEnabled,
    setPhotoBlendMode, setPhotoOpacity, setPinchStrength, setPixelSize,
    setPolygon2Sides, setPosterizeLevels, 
    setRadialBurstCount, setRadialBurstSize, setRadialBurstSpread, setRadialSizeScale, setResolutionMultiplier,
    setSepiaIntensity,
    setShakeBeatEnabled, setShapesCount, setShapesSpeed, setShapesSides, setShapesMode, setSlitScanDirection, setSlitScanIntensity, setSlitScanHistory, setSlitScanSpeed, setPixelSortAxis, setPixelSortTones, setPixelSortReach, setPixelSortLength, setPixelSortDrift, setRainMode, setRainAmount, setRainFog, setRainSpeed, setHuntMode, setHuntBlur, setHuntPace, setScreenMode, setScreenBar, setScreenPump, setScreenVignette, setLossMode, setLossSlip, setLossStatic, setPedalMode, setPedalBias, setPedalGain, setPedalFeedback, setFrostMode, setFrostBlur, setFrostAmount, setBackdropMode, setBackdropTheme, setBackdropAmount, setSplitMode, setSplitStyle, setSplitSize, setSplitOpacity, setLayerMode, setLayerStyle, setLayerOpacity, setPhotoLookPhase, setPhotoLookChroma, setPhotoLookGlow, setPhotoLook, setPhotoLookAmount, setPhotoLookSize, setVignetteMode, setVignetteSpotSize, setVignetteSpotSpeed, setRowSlideMode, setRowSlideCount, setRowSlideSpeed, setRowSlideStagger, setTileWallMode, setTileWallGrid, setTileWallGap, setTileWallSpread, setGlassLensMode, setGlassLensSize, setGlassLensPower, setGlassLensDrift, setTrackMode, setTrackThreshold, setTrackCount, setTrackSize, setShatterMode, setShatterCells, setShatterScatter, setShatterPace, setDrosteMode, setDrosteShrink, setDrosteTwist, setDrosteSpeed, setCheckerMode, setCheckerSize, setCheckerWarp, setPointBloomMode, setPointBloomSize, setPointBloomGlow, setSlatsMode, setSlatsCount, setSlatsShift, setVanishMode, setVanishDepth, setVanishScroll, setFloorMode, setFloorHorizon, setFloorFade, setThinFilmMode, setThinFilmStrength, setThinFilmScale, setHeatHaloMode, setHeatHaloSize, setHeatHaloGlow, setAnnotateMode, setAnnotateCount, setAnnotateSize, setStippleMode, setCaptionReveal, setImpastoMode, setImpastoFringe, setBloomMode, setCaptionText, setCaptionSize, setCaptionPosition, setCaptionSpacing, setCaptionOpacity, setScanTearPeriod, setScanTearAmount, setScanTearBand, setSmearLength, setSmearDistance, setSmearAngle, setEngraveFloor, setEngraveSpacing, setEngraveAngle, setQuadSize, setQuadDetail, setBeadsSize, setBeadsGloss, setStippleSize, setStippleDensity, setStreakAngle, setStreakAmount, setStreakLength, setStreakThreshold, setStreakTint, setInvertStrobe, setPixelShape, setChromaticMode, setPosterizeMode, setFilmMode, setGlitchMode, setNestedFramesTwist, setFilmBurnAmount, setFilmBurnDust, setFilmBurnScratches, setFilmBurnFlicker, setFilmBurnFlash, setFilmBurnSpeed, setMoshBlock, setMoshSmear, setMoshDrift, setMoshRefresh, setFilmStockLook, setFilmStockHalation, setFilmStockGrain, setFilmStockRoll, setGlitchBlocksCount, setGlitchBlocksShift, setGlitchBlocksSplit, setGlitchBlocksSpeed, setTilePuzzleEmpty, setTilePuzzleCount, setTilePuzzleShuffle, setTilePuzzleRotate, setTilePuzzleGap, setTilePuzzleSpeed, setNeonStrength, setNeonGlow, setNeonDim, setPolarMode, setPolarRepeat, setPolarTwist, setPolarX, setPolarY, setPolarSpeed, setCrtGlass, setCrtMoire, setCrtDrift, setCrtCurve, setCrtGlow, setCrtBleed, setCrtFlicker, setVhsBleed, setVhsNoise, setVhsTracking, setVhsDropouts, setHardBandsSteps, setHardBandsBlend, setRowSmearLength, setRowSmearAmount, setRowSmearDirection, setRowSmearSpeed, setNestedFramesCount, setNestedFramesShrink, setNestedFramesX, setNestedFramesY, setNestedFramesSpeed, setCrtSpeed, setDitherSpeed, setDadaSpeed, setAsciiSpeed, setImpastoSpeed, setGridEffectSpeed, setLiquidSpeed, setSolarizeThreshold,
    setTurrellAnimTime, setTurrellSpeed, setTurrellGlow,
    setHatchLayers, setHatchSpacing, setHatchResponse, setHatchAnimTime, setHatchSpeed,
    setWindmillRotations, setWindmillThickness, setWindmillTightness, setWindmillZoom, setWindmillZoomResponse, setWindmillMode, setSubBassBeatSync, setSubBassMultiplier,
    setSubmittedAIPrompt, setTargetAngle, setTargetColors, setTargetZoom, setTrebleBeatSync, setTrebleMax,
    setTrebleMin, setTrebleMultiplier, setTrebleSmoothing, setTrebleThreshold, setTriangleSize, setTriangulateVariation, setTruchetSize,
    setTruchetThickness, setTruchetSpeed, setTruchetVariation, setTwistAmount, setVhsGlitchIntensity, setVhsJitterAmount, setVignetteSoftness, setVignetteStrength,
    setVoronoiCellCount, setVoronoiDistortion, setVoronoiSpeed, setWaveDistortionRotation, setWaveDistortionStrength,
    setZoom, setZoomBeatEnabled, shakeBeatEnabled,
    shapesCount, shapesSpeed, shapesSides, shapesMode, slitScanDirection, slitScanIntensity, slitScanHistory, slitScanSpeed, pixelSortAxis, pixelSortTones, pixelSortReach, pixelSortLength, pixelSortDrift, rainMode, rainAmount, rainFog, rainSpeed, huntMode, huntBlur, huntPace, screenMode, screenBar, screenPump, screenVignette, lossMode, lossSlip, lossStatic, pedalMode, pedalBias, pedalGain, pedalFeedback, frostMode, frostBlur, frostAmount, backdropMode, backdropTheme, backdropAmount, splitMode, splitStyle, splitSize, splitOpacity, layerMode, layerStyle, layerOpacity, photoLookPhase, photoLookChroma, photoLookGlow, photoLook, photoLookAmount, photoLookSize, vignetteMode, vignetteSpotSize, vignetteSpotSpeed, rowSlideMode, rowSlideCount, rowSlideSpeed, rowSlideStagger, tileWallMode, tileWallGrid, tileWallGap, tileWallSpread, glassLensMode, glassLensSize, glassLensPower, glassLensDrift, trackMode, trackThreshold, trackCount, trackSize, shatterMode, shatterCells, shatterScatter, shatterPace, drosteMode, drosteShrink, drosteTwist, drosteSpeed, checkerMode, checkerSize, checkerWarp, pointBloomMode, pointBloomSize, pointBloomGlow, slatsMode, slatsCount, slatsShift, vanishMode, vanishDepth, vanishScroll, floorMode, floorHorizon, floorFade, thinFilmMode, thinFilmStrength, thinFilmScale, heatHaloMode, heatHaloSize, heatHaloGlow, annotateMode, annotateCount, annotateSize, stippleMode, captionReveal, impastoMode, impastoFringe, bloomMode, captionText, captionSize, captionPosition, captionSpacing, captionOpacity, scanTearPeriod, scanTearAmount, scanTearBand, smearLength, smearDistance, smearAngle, engraveFloor, engraveSpacing, engraveAngle, quadSize, quadDetail, beadsSize, beadsGloss, stippleSize, stippleDensity, streakAngle, streakAmount, streakLength, streakThreshold, streakTint, invertStrobe, pixelShape, chromaticMode, posterizeMode, filmMode, glitchMode, nestedFramesTwist, filmBurnAmount, filmBurnDust, filmBurnScratches, filmBurnFlicker, filmBurnFlash, filmBurnSpeed, moshBlock, moshSmear, moshDrift, moshRefresh, filmStockLook, filmStockHalation, filmStockGrain, filmStockRoll, glitchBlocksCount, glitchBlocksShift, glitchBlocksSplit, glitchBlocksSpeed, tilePuzzleEmpty, tilePuzzleCount, tilePuzzleShuffle, tilePuzzleRotate, tilePuzzleGap, tilePuzzleSpeed, neonStrength, neonGlow, neonDim, polarMode, polarRepeat, polarTwist, polarX, polarY, polarSpeed, crtGlass, crtMoire, crtDrift, crtCurve, crtGlow, crtBleed, crtFlicker, vhsBleed, vhsNoise, vhsTracking, vhsDropouts, hardBandsSteps, hardBandsBlend, rowSmearLength, rowSmearAmount, rowSmearDirection, rowSmearSpeed, nestedFramesCount, nestedFramesShrink, nestedFramesX, nestedFramesY, nestedFramesSpeed, crtSpeed, ditherSpeed, dadaSpeed, asciiSpeed, impastoSpeed, gridEffectSpeed, liquidSpeed, solarizeThreshold, windmillRotations,
    turrellAnimTime, turrellSpeed, turrellGlow,
    hatchLayers, hatchSpacing, hatchResponse, hatchAnimTime, hatchSpeed,
    windmillThickness, windmillTightness, windmillZoom, windmillZoomResponse, windmillMode, subBassBeatSync, subBassMultiplier, submittedAIPrompt,
    targetAngle, targetColors, targetZoom, trebleBeatSync, trebleMax, trebleMin,
    trebleMultiplier, trebleSmoothing, trebleThreshold, triangleSize, triangulateVariation, truchetSize, truchetThickness, truchetSpeed,
    truchetVariation, twistAmount, vhsGlitchIntensity, vhsJitterAmount, vignetteSoftness, vignetteStrength, voronoiCellCount,
    voronoiDistortion, voronoiSpeed, waveDistortionRotation, waveDistortionStrength,
    zoom, zoomBeatEnabled,
  } = params;

  // Dev-only: every setXxx destructured above must be a real function. A
  // setter missing from the caller-side useSnapshot({...}) call destructures
  // to undefined here and fails silently mid-applySnapshot (this is exactly
  // how the Glitch/Julia/Stir wiring-omission bugs slipped through). Checking
  // the actual local bindings (not params) is what catches an omitted key,
  // since a missing key never lands in `params` at all.
  if (import.meta.env.DEV) {
    const setters: Record<string, unknown> = {
      setActiveEffects, setAngleCenterX, setAngleCenterY, setAngleStartOffset, setAngleHardEdge, setGridHardEdge, setRadialHardEdge, setOilPaintRadius, setOilPaintLevels, setImpastoStrength, setImpastoLightAngle, setDadaPanels, setDadaChaos, setAsciiChars, setAsciiColor, setAsciiSize, setAttractorDotSize, setAttractorPointCount, setAttractorScale, setAttractorSpeed, setAttractorTrailFade, setParticlesCount, setParticlesSpeed, setParticlesSize, setParticlesTrail, setParticlesGravity, setParticlesSides, setParticlesMode, setMarksCount, setMarksSize, setMarksDecay, setTilingSize, setTilingSymmetry, setTilingComplexity, setTilingRotation, setTilingRowOffset, setWaveInterferenceAnimTime, setWaveInterferenceSourceCount, setWaveInterferenceFrequency, setWaveInterferenceSpeed, setMeshWireframeAnimTime, setVoronoiAnimTime, setAuroraAnimTime, setCausticsAnimTime, setLavaAnimTime, setMarbleAnimTime, setMetaballAnimTime, setFlowAnimTime, setLiquidAnimTime, setEmojiAnimTime, setAttractorAnimTime, setTilingAnimTime, setMeshWireframeGridSize, setMeshWireframeJitter, setMeshWireframeLineWidth, setFireworksCount, setFireworksParticleCount, setFireworksTrailFade, setLightningBoltCount, setLightningJitter, setLightningBranchiness, setAudioBindings, setAuroraBandCount, setAuroraBandHeight, setAuroraWaveSpeed, setAutoGainEnabled, setDepthLayerEnabled, setDepthLayerStrength, setBaseAIColors, setBassBeatSync, setBassMax, setBassMin, setBassMultiplier, setBassSmoothing, setBassThreshold, setBloomIntensity, setBloomRadius, setBlurGaussianAmount, setBlurMotionAmount, setBlurMotionDirection, setBlurRadialAmount, setBlurType, setCausticsBrightness, setCausticsScale, setCausticsSpeed, setChromaticAngle, setChromaticOffset, setChromaticTrailsDecay, setChromaticTrailsOffset, setColorShiftHue, setConcentricRingCount, setConcentricRingWidth, setContrastBeatEnabled, setDigitalNoiseIntensity, setDitherLevels, setDitherType, setDitherScale, setDuotoneColor1, setDuotoneColor2, setDuotoneColor3, setDuotoneIntensity, setDuotoneThreeColor, setDustCrackleColor, setDustCrackleIntensity, setDustCrackleLength, setEmojiChars, setEmojiOffsetX, setEmojiRotateSpeed, setEmojiSize, setEmojiSizeVariation, setFadeDirection, setFeedbackDecay, setFeedbackRotation, setFeedbackZoom, setFieldContrast, setFlowParticleCount, setFlowScale, setFlowSpeed, setFlowThickness, setAuraGlowCount, setAuraGlowSpeed, setAuraGlowOpacity, setGradientAngle, setGradientColors, setGradientType, setGrainIntensity, setGrainType, setGrainSize, setGessoWhiteness, setGessoTexture, setGessoResponse, setGridCellAngleStep, setGridColumns, setGridRotation, setGridRows, setGridShapeSize, setGridSides, setGridVariation, setHalftoneCMYK, setHalftoneMove, setHalftoneMoveSpeed, setHalftoneSize, setHalftoneVariation, setHelixTightness, setHelixTurns, setHexGridSize, setInvertAmount, setIsAudioEnabled, setIsAudioReactive, setJuliaImaginary, setJuliaIterations, setJuliaSpeed, setJuliaReal, setJuliaZoom, setKaleidoscopeRotateSpeed, setKaleidoscopeSegments, setLavaBlobCount, setLavaBlobSize, setLavaSpeed, setLightLeakIntensity, setLinesAngle, setLinesCount, setLinesThickness, setLiquidScale, setLiquidStrength, setLiquifyStrength, setCrtIntensity, setCrtScanlineSpacing, setMarbleOctaves, setMarbleSpeed, setMarbleTurbulence, setMarbleVeinFreq, setMasterSensitivity, setMetaballCount, setMetaballSize, setMetaballSpeed, setMidsBeatSync, setMidsMax, setMidsMin, setMidsMultiplier, setMidsSmoothing, setMidsThreshold, setMirrorMode, setMirrorTileCount, setNoiseDirection, setNoiseOctaves, setNoiseScale, setNoiseType, setNoiseWarp, setNoiseAnimTime, setNoiseSpeed, setRadialAnimTime, setRadialSpeed, setPaletteBands, setPaletteBeatEnabled, setPaletteMode, setFieldScale, setFieldSpeed, setFieldShapes, setFieldSwirl, setPaletteStops, setPaletteBias, setPaletteSharp, setAudioHueDrift, setPhotoBlendMode, setPhotoOpacity, setPinchStrength, setPixelSize, setPolygon2Sides, setPosterizeLevels, setRadialBurstCount, setRadialBurstSize, setRadialBurstSpread, setRadialSizeScale, setReactionDiffusionFeed, setReactionDiffusionKill, setReactionDiffusionSpeed, setResolutionMultiplier, setSepiaIntensity, setShakeBeatEnabled, setShapesCount, setShapesSpeed, setShapesSides, setShapesMode, setFadeMode, setTurrellAnimTime, setTurrellSpeed, setTurrellGlow, setHatchLayers, setHatchSpacing, setHatchResponse, setHatchAnimTime, setHatchSpeed, setSlitScanDirection, setSlitScanIntensity, setSlitScanHistory, setSlitScanSpeed, setPixelSortAxis, setPixelSortTones, setPixelSortReach, setPixelSortLength, setPixelSortDrift, setRainMode, setRainAmount, setRainFog, setRainSpeed, setHuntMode, setHuntBlur, setHuntPace, setScreenMode, setScreenBar, setScreenPump, setScreenVignette, setLossMode, setLossSlip, setLossStatic, setPedalMode, setPedalBias, setPedalGain, setPedalFeedback, setFrostMode, setFrostBlur, setFrostAmount, setBackdropMode, setBackdropTheme, setBackdropAmount, setSplitMode, setSplitStyle, setSplitSize, setSplitOpacity, setLayerMode, setLayerStyle, setLayerOpacity, setPhotoLookPhase, setPhotoLookChroma, setPhotoLookGlow, setPhotoLook, setPhotoLookAmount, setPhotoLookSize, setVignetteMode, setVignetteSpotSize, setVignetteSpotSpeed, setRowSlideMode, setRowSlideCount, setRowSlideSpeed, setRowSlideStagger, setTileWallMode, setTileWallGrid, setTileWallGap, setTileWallSpread, setGlassLensMode, setGlassLensSize, setGlassLensPower, setGlassLensDrift, setTrackMode, setTrackThreshold, setTrackCount, setTrackSize, setShatterMode, setShatterCells, setShatterScatter, setShatterPace, setDrosteMode, setDrosteShrink, setDrosteTwist, setDrosteSpeed, setCheckerMode, setCheckerSize, setCheckerWarp, setPointBloomMode, setPointBloomSize, setPointBloomGlow, setSlatsMode, setSlatsCount, setSlatsShift, setVanishMode, setVanishDepth, setVanishScroll, setFloorMode, setFloorHorizon, setFloorFade, setThinFilmMode, setThinFilmStrength, setThinFilmScale, setHeatHaloMode, setHeatHaloSize, setHeatHaloGlow, setAnnotateMode, setAnnotateCount, setAnnotateSize, setStippleMode, setCaptionReveal, setImpastoMode, setImpastoFringe, setBloomMode, setCaptionText, setCaptionSize, setCaptionPosition, setCaptionSpacing, setCaptionOpacity, setScanTearPeriod, setScanTearAmount, setScanTearBand, setSmearLength, setSmearDistance, setSmearAngle, setEngraveFloor, setEngraveSpacing, setEngraveAngle, setQuadSize, setQuadDetail, setBeadsSize, setBeadsGloss, setStippleSize, setStippleDensity, setStreakAngle, setStreakAmount, setStreakLength, setStreakThreshold, setStreakTint, setInvertStrobe, setPixelShape, setChromaticMode, setPosterizeMode, setFilmMode, setGlitchMode, setNestedFramesTwist, setFilmBurnAmount, setFilmBurnDust, setFilmBurnScratches, setFilmBurnFlicker, setFilmBurnFlash, setFilmBurnSpeed, setMoshBlock, setMoshSmear, setMoshDrift, setMoshRefresh, setFilmStockLook, setFilmStockHalation, setFilmStockGrain, setFilmStockRoll, setGlitchBlocksCount, setGlitchBlocksShift, setGlitchBlocksSplit, setGlitchBlocksSpeed, setTilePuzzleEmpty, setTilePuzzleCount, setTilePuzzleShuffle, setTilePuzzleRotate, setTilePuzzleGap, setTilePuzzleSpeed, setNeonStrength, setNeonGlow, setNeonDim, setPolarMode, setPolarRepeat, setPolarTwist, setPolarX, setPolarY, setPolarSpeed, setCrtGlass, setCrtMoire, setCrtDrift, setCrtCurve, setCrtGlow, setCrtBleed, setCrtFlicker, setVhsBleed, setVhsNoise, setVhsTracking, setVhsDropouts, setHardBandsSteps, setHardBandsBlend, setRowSmearLength, setRowSmearAmount, setRowSmearDirection, setRowSmearSpeed, setNestedFramesCount, setNestedFramesShrink, setNestedFramesX, setNestedFramesY, setNestedFramesSpeed, setCrtSpeed, setDitherSpeed, setDadaSpeed, setAsciiSpeed, setImpastoSpeed, setGridEffectSpeed, setLiquidSpeed, setSolarizeThreshold, setStructuralSeed, setSubBassBeatSync, setSubBassMultiplier, setSubmittedAIPrompt, setTargetAngle, setTargetColors, setTargetZoom, setTopographicBands, setTopographicLineWidth, setTopographicScale, setTrebleBeatSync, setTrebleMax, setTrebleMin, setTrebleMultiplier, setTrebleSmoothing, setTrebleThreshold, setTriangleSize, setTriangulateVariation, setTruchetSize, setTruchetThickness, setTruchetSpeed, setTruchetVariation, setTwistAmount, setVhsGlitchIntensity, setVhsJitterAmount, setVignetteSoftness, setVignetteStrength, setVoronoiCellCount, setVoronoiDistortion, setWaveDistortionRotation, setWaveDistortionStrength, setWindmillRotations, setWindmillThickness, setWindmillTightness, setWindmillZoom, setWindmillZoomResponse, setWindmillMode, setZoom, setZoomBeatEnabled,
    };
    for (const name in setters) {
      if (typeof setters[name] !== 'function') {
        console.error(`useSnapshot: "${name}" is not a function (got ${typeof setters[name]}) — it's likely missing from the useSnapshot({...}) call in InteractiveGradient.tsx.`);
      }
    }
  }

  const buildSnapshot = useCallback(() => {
    return {
      canvasAspect: Number((window.innerWidth / Math.max(1, window.innerHeight)).toFixed(2)),
      gradientColors: [...gradientColors],
      targetColors: [...targetColors],
      gradientType,
      gradientAngle,
      targetAngle,
      zoom,
      targetZoom,
      activeEffects: [...activeEffects],
      kaleidoscopeSegments,
      twistAmount,
      pixelSize,
      triangleSize,
      triangulateVariation,
      chromaticOffset,
      grainIntensity,
      grainSize,
      gessoWhiteness,
      gessoTexture,
      gessoResponse,
      blurMotionAmount,
      blurMotionDirection,
      blurGaussianAmount,
      blurRadialAmount,
      blurType,
      posterizeLevels,
      halftoneSize,
      halftoneVariation,
      halftoneMove,
      halftoneMoveSpeed,
      vignetteStrength,
      colorShiftHue,
      digitalNoiseIntensity,
      duotoneIntensity,
      duotoneColor1,
      duotoneColor2,
      dustCrackleColor,
      dustCrackleIntensity,
      dustCrackleLength,
      hexGridSize,
      lightLeakIntensity,
      linesCount,
      linesAngle,
      linesThickness,
      liquifyStrength,
      pinchStrength,
      sepiaIntensity,
      solarizeThreshold,
      gridSides,
      gridRows,
      gridColumns,
      duotoneColor3,
      duotoneThreeColor,
      vhsGlitchIntensity,
      vhsJitterAmount,
      polygon2Sides,
      waveDistortionStrength,
      windmillTightness,
      windmillRotations,
      windmillThickness,
      windmillZoom,
      windmillZoomResponse,
      windmillMode,
      shapesSides,
      shapesCount, shapesSpeed,
      shapesMode,
      turrellAnimTime,
      turrellSpeed,
      turrellGlow,
      hatchLayers,
      hatchSpacing,
      hatchResponse,
      hatchAnimTime,
      hatchSpeed,
      concentricRingWidth,
      concentricRingCount,
      noiseScale,
      noiseOctaves,
      noiseDirection,
      radialBurstCount,
      radialBurstSpread,
      radialBurstSize,
      helixTurns,
      helixTightness,
            gridRotation,
      gridCellAngleStep,
      gridHardEdge,
      angleStartOffset,
      angleCenterX,
      angleCenterY,
      angleHardEdge,
      resolutionMultiplier,
      baseAIColors: baseAIColors ? [...baseAIColors] : null,
      submittedAIPrompt,
      // Fields below were added after this snapshot was first written and
      // had never been folded in — undo/redo and presets silently dropped
      // every gradient/effect added since, snapping back to defaults on
      // restore instead of the values that were actually live when saved.
      asciiChars, asciiColor, asciiSize,
      emojiChars, emojiSize, emojiRotateSpeed, emojiOffsetX, emojiSizeVariation,
      photoBlendMode, photoOpacity,
      auroraBandCount, auroraBandHeight, auroraWaveSpeed,
      bloomIntensity, bloomRadius,
      causticsBrightness, causticsScale, causticsSpeed,
      chromaticAngle, chromaticTrailsDecay, chromaticTrailsOffset,
      ditherLevels, ditherType, ditherScale,
      oilPaintRadius, oilPaintLevels,
      impastoStrength, impastoLightAngle,
      dadaPanels, dadaChaos,
    auraGlowCount, auraGlowSpeed, auraGlowOpacity,
      fieldContrast, paletteMode, fieldScale, fieldSpeed, fieldShapes, fieldSwirl, paletteStops, paletteBias, paletteSharp, audioHueDrift, paletteBands, invertAmount, structuralSeed, audioBindings,
      voronoiAnimTime, auroraAnimTime, causticsAnimTime, lavaAnimTime, marbleAnimTime,
      metaballAnimTime, flowAnimTime, liquidAnimTime, emojiAnimTime, attractorAnimTime, tilingAnimTime,
    waveInterferenceAnimTime, meshWireframeAnimTime,
      fadeDirection,
      fadeMode,
      feedbackDecay, feedbackRotation, feedbackZoom,
      flowParticleCount, flowScale, flowSpeed, flowThickness,
      attractorPointCount, attractorScale, attractorSpeed, attractorDotSize, attractorTrailFade,
      particlesCount, particlesSpeed, particlesSize, particlesTrail, particlesGravity, particlesSides, particlesMode, marksCount, marksSize, marksDecay,
      tilingSize, tilingSymmetry, tilingComplexity, tilingRotation, tilingRowOffset,
    waveInterferenceSourceCount, waveInterferenceFrequency, waveInterferenceSpeed,
    meshWireframeGridSize, meshWireframeJitter, meshWireframeLineWidth,
      fireworksCount, fireworksParticleCount, fireworksTrailFade,
      lightningBoltCount, lightningJitter, lightningBranchiness,
      reactionDiffusionFeed, reactionDiffusionKill, reactionDiffusionSpeed,
      topographicScale, topographicBands, topographicLineWidth,
      juliaReal, juliaImaginary, juliaZoom, juliaIterations, juliaSpeed,
      grainType,
      gridShapeSize, gridVariation,
      halftoneCMYK,
      isAudioEnabled, isAudioReactive,
      bassMultiplier, midsMultiplier, trebleMultiplier, subBassMultiplier,
      motionLevel: motionSettings.level,
      rotationDirection, gridRotationDirection,
      masterSensitivity, autoGainEnabled, depthLayerEnabled, depthLayerStrength, blendGradient, blendEffects, effectAreas, layers,
      bassBeatSync, midsBeatSync, trebleBeatSync, subBassBeatSync,
      bassSmoothing, midsSmoothing, trebleSmoothing,
      bassThreshold, midsThreshold, trebleThreshold,
      bassMin, bassMax, midsMin, midsMax, trebleMin, trebleMax,
      zoomBeatEnabled, shakeBeatEnabled, contrastBeatEnabled, paletteBeatEnabled,
      kaleidoscopeRotateSpeed,
      lavaBlobCount, lavaBlobSize, lavaSpeed,
      liquidScale, liquidStrength, crtIntensity, crtScanlineSpacing,
      marbleOctaves, marbleSpeed, marbleTurbulence, marbleVeinFreq,
      metaballCount, metaballSize, metaballSpeed,
      mirrorMode, mirrorTileCount,
      noiseType, noiseWarp,
      noiseAnimTime, noiseSpeed,
      
      radialSizeScale,
      radialHardEdge,
      radialAnimTime, radialSpeed,
      slitScanDirection, slitScanIntensity, slitScanHistory, slitScanSpeed, pixelSortAxis, pixelSortTones, pixelSortReach, pixelSortLength, pixelSortDrift, rainMode, rainAmount, rainFog, rainSpeed, huntMode, huntBlur, huntPace, screenMode, screenBar, screenPump, screenVignette, lossMode, lossSlip, lossStatic, pedalMode, pedalBias, pedalGain, pedalFeedback, frostMode, frostBlur, frostAmount, backdropMode, backdropTheme, backdropAmount, splitMode, splitStyle, splitSize, splitOpacity, layerMode, layerStyle, layerOpacity, photoLookPhase, photoLookChroma, photoLookGlow, photoLook, photoLookAmount, photoLookSize, vignetteMode, vignetteSpotSize, vignetteSpotSpeed, rowSlideMode, rowSlideCount, rowSlideSpeed, rowSlideStagger, tileWallMode, tileWallGrid, tileWallGap, tileWallSpread, glassLensMode, glassLensSize, glassLensPower, glassLensDrift, trackMode, trackThreshold, trackCount, trackSize, shatterMode, shatterCells, shatterScatter, shatterPace, drosteMode, drosteShrink, drosteTwist, drosteSpeed, checkerMode, checkerSize, checkerWarp, pointBloomMode, pointBloomSize, pointBloomGlow, slatsMode, slatsCount, slatsShift, vanishMode, vanishDepth, vanishScroll, floorMode, floorHorizon, floorFade, thinFilmMode, thinFilmStrength, thinFilmScale, heatHaloMode, heatHaloSize, heatHaloGlow, annotateMode, annotateCount, annotateSize, stippleMode, captionReveal, impastoMode, impastoFringe, bloomMode, captionText, captionSize, captionPosition, captionSpacing, captionOpacity, scanTearPeriod, scanTearAmount, scanTearBand, smearLength, smearDistance, smearAngle, engraveFloor, engraveSpacing, engraveAngle, quadSize, quadDetail, beadsSize, beadsGloss, stippleSize, stippleDensity, streakAngle, streakAmount, streakLength, streakThreshold, streakTint, invertStrobe, pixelShape, chromaticMode, posterizeMode, filmMode, glitchMode, nestedFramesTwist, filmBurnAmount, filmBurnDust, filmBurnScratches, filmBurnFlicker, filmBurnFlash, filmBurnSpeed, moshBlock, moshSmear, moshDrift, moshRefresh, filmStockLook, filmStockHalation, filmStockGrain, filmStockRoll, glitchBlocksCount, glitchBlocksShift, glitchBlocksSplit, glitchBlocksSpeed, tilePuzzleEmpty, tilePuzzleCount, tilePuzzleShuffle, tilePuzzleRotate, tilePuzzleGap, tilePuzzleSpeed, neonStrength, neonGlow, neonDim, polarMode, polarRepeat, polarTwist, polarX, polarY, polarSpeed, crtGlass, crtMoire, crtDrift, crtCurve, crtGlow, crtBleed, crtFlicker, vhsBleed, vhsNoise, vhsTracking, vhsDropouts, hardBandsSteps, hardBandsBlend, rowSmearLength, rowSmearAmount, rowSmearDirection, rowSmearSpeed, nestedFramesCount, nestedFramesShrink, nestedFramesX, nestedFramesY, nestedFramesSpeed, crtSpeed, ditherSpeed, dadaSpeed, asciiSpeed, impastoSpeed, gridEffectSpeed, liquidSpeed,
      truchetSize, truchetThickness, truchetSpeed, truchetVariation,
      vignetteSoftness,
      voronoiCellCount, voronoiDistortion, voronoiSpeed,
      waveDistortionRotation,
    };
  }, [resolutionMultiplier, gradientColors, targetColors, gradientType, gradientAngle, targetAngle, zoom, targetZoom,
      activeEffects, kaleidoscopeSegments, twistAmount, pixelSize, triangleSize, triangulateVariation,
      chromaticOffset, grainIntensity, grainSize, gessoWhiteness, gessoTexture, gessoResponse, blurMotionAmount,
      blurMotionDirection, blurGaussianAmount, blurRadialAmount, blurType, posterizeLevels, halftoneSize, halftoneVariation, halftoneMove, halftoneMoveSpeed,
      vignetteStrength, colorShiftHue, digitalNoiseIntensity, duotoneIntensity, duotoneColor1, duotoneColor2,
      dustCrackleColor, dustCrackleIntensity, dustCrackleLength, hexGridSize, lightLeakIntensity, linesCount, linesAngle,
      linesThickness, liquifyStrength, pinchStrength,
      sepiaIntensity, solarizeThreshold, gridSides, gridRows, gridColumns,
      duotoneColor3, duotoneThreeColor, vhsGlitchIntensity, vhsJitterAmount,
      polygon2Sides, waveDistortionStrength,
      windmillTightness, windmillRotations, windmillThickness, windmillZoom, windmillZoomResponse, windmillMode, shapesSides, shapesCount, shapesSpeed, shapesMode, turrellAnimTime, turrellSpeed, turrellGlow, hatchLayers, hatchSpacing, hatchResponse, hatchAnimTime, hatchSpeed, concentricRingWidth, concentricRingCount,
      noiseScale, noiseOctaves, noiseDirection,
      radialBurstCount, radialBurstSpread, radialBurstSize,
      helixTurns, helixTightness, gridRotation, gridCellAngleStep, gridHardEdge,
      angleStartOffset, angleCenterX, angleCenterY, angleHardEdge,
      baseAIColors, submittedAIPrompt,
      asciiChars, asciiColor, asciiSize,
      emojiChars, emojiSize, emojiRotateSpeed, emojiOffsetX, emojiSizeVariation,
      photoBlendMode, photoOpacity,
      auroraBandCount, auroraBandHeight, auroraWaveSpeed,
      bloomIntensity, bloomRadius,
      causticsBrightness, causticsScale, causticsSpeed,
      chromaticAngle, chromaticTrailsDecay, chromaticTrailsOffset,
      ditherLevels, ditherType, ditherScale,
      oilPaintRadius, oilPaintLevels,
      impastoStrength, impastoLightAngle,
      dadaPanels, dadaChaos,
    auraGlowCount, auraGlowSpeed, auraGlowOpacity,
      fieldContrast, paletteMode, fieldScale, fieldSpeed, fieldShapes, fieldSwirl, paletteStops, paletteBias, paletteSharp, audioHueDrift, paletteBands, invertAmount, structuralSeed, audioBindings,
      voronoiAnimTime, auroraAnimTime, causticsAnimTime, lavaAnimTime, marbleAnimTime,
      metaballAnimTime, flowAnimTime, liquidAnimTime, emojiAnimTime, attractorAnimTime, tilingAnimTime,
    waveInterferenceAnimTime, meshWireframeAnimTime,
      fadeDirection,
      fadeMode,
      feedbackDecay, feedbackRotation, feedbackZoom,
      flowParticleCount, flowScale, flowSpeed, flowThickness,
      attractorPointCount, attractorScale, attractorSpeed, attractorDotSize, attractorTrailFade,
      particlesCount, particlesSpeed, particlesSize, particlesTrail, particlesGravity, particlesSides, particlesMode, marksCount, marksSize, marksDecay,
      tilingSize, tilingSymmetry, tilingComplexity, tilingRotation, tilingRowOffset,
    waveInterferenceSourceCount, waveInterferenceFrequency, waveInterferenceSpeed,
    meshWireframeGridSize, meshWireframeJitter, meshWireframeLineWidth,
      fireworksCount, fireworksParticleCount, fireworksTrailFade,
      lightningBoltCount, lightningJitter, lightningBranchiness,
      reactionDiffusionFeed, reactionDiffusionKill, reactionDiffusionSpeed,
      topographicScale, topographicBands, topographicLineWidth,
      juliaReal, juliaImaginary, juliaZoom, juliaIterations, juliaSpeed,
      grainType,
      gridShapeSize, gridVariation,
      halftoneCMYK,
      isAudioEnabled, isAudioReactive,
      bassMultiplier, midsMultiplier, trebleMultiplier, subBassMultiplier,
      rotationDirection, gridRotationDirection,
      masterSensitivity, autoGainEnabled, depthLayerEnabled, depthLayerStrength, blendGradient, blendEffects, effectAreas, layers,
      bassBeatSync, midsBeatSync, trebleBeatSync, subBassBeatSync,
      bassSmoothing, midsSmoothing, trebleSmoothing,
      bassThreshold, midsThreshold, trebleThreshold,
      bassMin, bassMax, midsMin, midsMax, trebleMin, trebleMax,
      zoomBeatEnabled, shakeBeatEnabled, contrastBeatEnabled, paletteBeatEnabled,
      kaleidoscopeRotateSpeed,
      lavaBlobCount, lavaBlobSize, lavaSpeed,
      liquidScale, liquidStrength, crtIntensity, crtScanlineSpacing,
      marbleOctaves, marbleSpeed, marbleTurbulence, marbleVeinFreq,
      metaballCount, metaballSize, metaballSpeed,
      mirrorMode, mirrorTileCount,
      noiseType, noiseWarp, noiseAnimTime, noiseSpeed,
      
      radialSizeScale, radialHardEdge, radialAnimTime, radialSpeed,
      slitScanDirection, slitScanIntensity, slitScanHistory, slitScanSpeed, pixelSortAxis, pixelSortTones, pixelSortReach, pixelSortLength, pixelSortDrift, rainMode, rainAmount, rainFog, rainSpeed, huntMode, huntBlur, huntPace, screenMode, screenBar, screenPump, screenVignette, lossMode, lossSlip, lossStatic, pedalMode, pedalBias, pedalGain, pedalFeedback, frostMode, frostBlur, frostAmount, backdropMode, backdropTheme, backdropAmount, splitMode, splitStyle, splitSize, splitOpacity, layerMode, layerStyle, layerOpacity, photoLookPhase, photoLookChroma, photoLookGlow, photoLook, photoLookAmount, photoLookSize, vignetteMode, vignetteSpotSize, vignetteSpotSpeed, rowSlideMode, rowSlideCount, rowSlideSpeed, rowSlideStagger, tileWallMode, tileWallGrid, tileWallGap, tileWallSpread, glassLensMode, glassLensSize, glassLensPower, glassLensDrift, trackMode, trackThreshold, trackCount, trackSize, shatterMode, shatterCells, shatterScatter, shatterPace, drosteMode, drosteShrink, drosteTwist, drosteSpeed, checkerMode, checkerSize, checkerWarp, pointBloomMode, pointBloomSize, pointBloomGlow, slatsMode, slatsCount, slatsShift, vanishMode, vanishDepth, vanishScroll, floorMode, floorHorizon, floorFade, thinFilmMode, thinFilmStrength, thinFilmScale, heatHaloMode, heatHaloSize, heatHaloGlow, annotateMode, annotateCount, annotateSize, stippleMode, captionReveal, impastoMode, impastoFringe, bloomMode, captionText, captionSize, captionPosition, captionSpacing, captionOpacity, scanTearPeriod, scanTearAmount, scanTearBand, smearLength, smearDistance, smearAngle, engraveFloor, engraveSpacing, engraveAngle, quadSize, quadDetail, beadsSize, beadsGloss, stippleSize, stippleDensity, streakAngle, streakAmount, streakLength, streakThreshold, streakTint, invertStrobe, pixelShape, chromaticMode, posterizeMode, filmMode, glitchMode, nestedFramesTwist, filmBurnAmount, filmBurnDust, filmBurnScratches, filmBurnFlicker, filmBurnFlash, filmBurnSpeed, moshBlock, moshSmear, moshDrift, moshRefresh, filmStockLook, filmStockHalation, filmStockGrain, filmStockRoll, glitchBlocksCount, glitchBlocksShift, glitchBlocksSplit, glitchBlocksSpeed, tilePuzzleEmpty, tilePuzzleCount, tilePuzzleShuffle, tilePuzzleRotate, tilePuzzleGap, tilePuzzleSpeed, neonStrength, neonGlow, neonDim, polarMode, polarRepeat, polarTwist, polarX, polarY, polarSpeed, crtGlass, crtMoire, crtDrift, crtCurve, crtGlow, crtBleed, crtFlicker, vhsBleed, vhsNoise, vhsTracking, vhsDropouts, hardBandsSteps, hardBandsBlend, rowSmearLength, rowSmearAmount, rowSmearDirection, rowSmearSpeed, nestedFramesCount, nestedFramesShrink, nestedFramesX, nestedFramesY, nestedFramesSpeed, crtSpeed, ditherSpeed, dadaSpeed, asciiSpeed, impastoSpeed, gridEffectSpeed, liquidSpeed,
      truchetSize, truchetThickness, truchetSpeed, truchetVariation,
      vignetteSoftness,
      voronoiCellCount, voronoiDistortion, voronoiSpeed,
      waveDistortionRotation]);

  const applySnapshot = useCallback((snapshot: Snapshot) => {
    const colors = snapshot.gradientColors || DEFAULT_COLORS;
    const targets = snapshot.targetColors || colors;
    setGradientColors(colors);
    setTargetColors(targets);
    // gradientType and activeEffects gate whether the draw loop renders
    // anything at all — a preset saved by older code (missing a field that
    // didn't exist yet) or a partially-written one (e.g. a localStorage
    // quota failure mid-save) would otherwise set these to undefined,
    // which the huge switch-case draw logic has no guard for: the canvas
    // goes solid black, and since the bad state is already applied by the
    // time anything throws, the ErrorBoundary's remount just reapplies the
    // same broken preset and crash-loops instead of recovering.
    // Ids of removed or renamed gradients (Aurora, Mesh Wireframe, ...) land on their replacement.
    setGradientType(migrateId(snapshot.gradientType ?? 'angle') as GradientType);
    setGradientAngle(snapshot.gradientAngle ?? 45);
    setTargetAngle(snapshot.targetAngle ?? snapshot.gradientAngle ?? 45);
    setZoom(snapshot.zoom ?? 1);
    setTargetZoom(snapshot.targetZoom ?? snapshot.zoom ?? 1);
    // A moving blend puts the same effects back several times a second. Keeping the same list lets the ones drawn in the background carry on.
    const effects = snapshot.activeEffects ?? [];
    setActiveEffects(prev => (blendLive.on && prev.length === effects.length && prev.every((e, i) => e === effects[i]) ? prev : effects));
    setKaleidoscopeSegments(snapshot.kaleidoscopeSegments ?? 10);
    setTwistAmount(snapshot.twistAmount ?? 2);
    setPixelSize(snapshot.pixelSize ?? 20);
    setTriangleSize(snapshot.triangleSize ?? 40);
    setTriangulateVariation(snapshot.triangulateVariation ?? 0);
    setChromaticOffset(snapshot.chromaticOffset ?? 100);
    setGrainIntensity(snapshot.grainIntensity ?? 0.1);
    setGrainSize(snapshot.grainSize ?? 1);
    setGessoWhiteness(snapshot.gessoWhiteness ?? 0.85);
    setGessoTexture(snapshot.gessoTexture ?? 0.4);
    setGessoResponse(snapshot.gessoResponse ?? 0.5);
    setBlurMotionAmount(snapshot.blurMotionAmount ?? 40);
    setBlurMotionDirection(snapshot.blurMotionDirection ?? 250);
    setBlurGaussianAmount(snapshot.blurGaussianAmount ?? 7);
    setBlurRadialAmount(snapshot.blurRadialAmount ?? 5);
    setBlurType(snapshot.blurType ?? 'gaussian');
    setPosterizeLevels(snapshot.posterizeLevels ?? 10);
    setHalftoneSize(snapshot.halftoneSize ?? 10);
    setHalftoneVariation(snapshot.halftoneVariation ?? 0);
    setHalftoneMove(snapshot.halftoneMove ?? false);
    setHalftoneMoveSpeed(snapshot.halftoneMoveSpeed ?? 1);
    setVignetteStrength(snapshot.vignetteStrength ?? 0.5);
    setColorShiftHue(snapshot.colorShiftHue ?? 5);
    // Palette hue/saturation/brightness/contrast and the blend space no longer have controls, so a saved value cannot be changed back.
    setDigitalNoiseIntensity(snapshot.digitalNoiseIntensity ?? 0.3);
    setDuotoneIntensity(snapshot.duotoneIntensity ?? 1);
    setDuotoneColor1(snapshot.duotoneColor1 ?? '#000033');
    setDuotoneColor2(snapshot.duotoneColor2 ?? '#FF6B35');
    setDustCrackleIntensity(snapshot.dustCrackleIntensity ?? 0.3);
    setDustCrackleLength(snapshot.dustCrackleLength ?? 1);
    setDustCrackleColor(snapshot.dustCrackleColor ?? '#000000');
    setHexGridSize(snapshot.hexGridSize ?? 20);
    setLightLeakIntensity(snapshot.lightLeakIntensity ?? 0.5);
    setLinesCount(snapshot.linesCount ?? 50);
    setLinesAngle(snapshot.linesAngle ?? 0);
    setLinesThickness(snapshot.linesThickness ?? 1);
    setLiquifyStrength(snapshot.liquifyStrength ?? 30);
    setPinchStrength(snapshot.pinchStrength ?? 0.5);
    setSepiaIntensity(snapshot.sepiaIntensity ?? 1);
    setSolarizeThreshold(snapshot.solarizeThreshold ?? 128);
    setGridSides(snapshot.gridSides ?? 7);
    setDuotoneColor3(snapshot.duotoneColor3 || '#F7F7FF');
    setDuotoneThreeColor(snapshot.duotoneThreeColor || false);
    setVhsGlitchIntensity(snapshot.vhsGlitchIntensity ?? 0.2);
    setVhsJitterAmount(snapshot.vhsJitterAmount ?? 300);
    // Rows and columns follow the screen's shape: a look made landscape opens with them swapped on a portrait phone.
    const grid = orientedGrid(snapshot, window.innerWidth >= window.innerHeight);
    setGridRows(grid.rows ?? 25);
    setGridColumns(grid.columns ?? 25);
    setPolygon2Sides(snapshot.polygon2Sides ?? 5);
    setWaveDistortionStrength(snapshot.waveDistortionStrength ?? 100);
    setWindmillTightness(snapshot.windmillTightness ?? 11);
    setWindmillRotations(snapshot.windmillRotations ?? 3);
    setWindmillThickness(snapshot.windmillThickness ?? 49);
    setWindmillZoom(snapshot.windmillZoom ?? 3.5);
    setWindmillZoomResponse(snapshot.windmillZoomResponse ?? 0.3);
    setWindmillMode(snapshot.windmillMode ?? 'blades');
    setShapesSides(snapshot.shapesSides ?? 4);
    setShapesCount(snapshot.shapesCount ?? 8);
    setShapesSpeed(snapshot.shapesSpeed ?? 1);
    setShapesMode(snapshot.shapesMode ?? 'polygon');
    setTurrellAnimTime(snapshot.turrellAnimTime ?? 0);
    setTurrellSpeed(snapshot.turrellSpeed ?? 1);
    setTurrellGlow(snapshot.turrellGlow ?? 0.4);
    setHatchLayers(snapshot.hatchLayers ?? 3);
    setHatchSpacing(snapshot.hatchSpacing ?? 14);
    setHatchResponse(snapshot.hatchResponse ?? 0.5);
    setHatchAnimTime(snapshot.hatchAnimTime ?? 0);
    setHatchSpeed(snapshot.hatchSpeed ?? 1);
    setConcentricRingWidth(snapshot.concentricRingWidth ?? 100);
    setConcentricRingCount(snapshot.concentricRingCount ?? 10);
    setNoiseScale(snapshot.noiseScale ?? 25);
    setNoiseOctaves(snapshot.noiseOctaves ?? 2);
    setNoiseDirection(snapshot.noiseDirection || 0);
    setRadialBurstCount(snapshot.radialBurstCount ?? 12);
    setRadialBurstSpread(snapshot.radialBurstSpread ?? 70);
    setRadialBurstSize(snapshot.radialBurstSize ?? 70);
    setHelixTurns(snapshot.helixTurns ?? 3);
    setHelixTightness(snapshot.helixTightness ?? 2);
    setGridRotation(snapshot.gridRotation ?? 0);
    setGridCellAngleStep(snapshot.gridCellAngleStep ?? 30);
    setGridHardEdge(snapshot.gridHardEdge ?? false);
      setAngleStartOffset(snapshot.angleStartOffset ?? 0);
    setAngleCenterX(snapshot.angleCenterX ?? 50);
    setAngleCenterY(snapshot.angleCenterY ?? 50);
    setAngleHardEdge(snapshot.angleHardEdge ?? false);
    setResolutionMultiplier(snapshot.resolutionMultiplier || 1);
    setBaseAIColors(snapshot.baseAIColors);
    setSubmittedAIPrompt(snapshot.submittedAIPrompt);
    // Fields below were added after this function was first written (see
    // matching note in buildSnapshot) — restored with the same defaults
    // their own useState declarations use, for snapshots saved before they existed.
    setAsciiChars(snapshot.asciiChars ?? ' .:-=+*x#%@');
    setAsciiColor(snapshot.asciiColor ?? false);
    setAsciiSize(snapshot.asciiSize ?? 14);
    setEmojiChars(snapshot.emojiChars ?? '😴🙂😃🤩🔥');
    setEmojiSize(snapshot.emojiSize ?? 28);
    setEmojiRotateSpeed(snapshot.emojiRotateSpeed ?? 41);
    setEmojiOffsetX(snapshot.emojiOffsetX ?? 0);
    setEmojiSizeVariation(snapshot.emojiSizeVariation ?? 0);
    // The picture or video itself is not part of a snapshot. A saved preset or
    // show step carries a reference to it instead (see utils/clipStore.ts).
    setPhotoBlendMode(snapshot.photoBlendMode ?? 'overlay');
    setPhotoOpacity(snapshot.photoOpacity ?? 80);
    setAuroraBandCount(snapshot.auroraBandCount ?? 6);
    setAuroraBandHeight(snapshot.auroraBandHeight ?? 1);
    setAuroraWaveSpeed(snapshot.auroraWaveSpeed ?? 0.2);
    setBloomIntensity(snapshot.bloomIntensity ?? 0.7);
    setBloomRadius(snapshot.bloomRadius ?? 12);
    setCausticsBrightness(snapshot.causticsBrightness ?? 1.5);
    setCausticsScale(snapshot.causticsScale ?? 5);
    setCausticsSpeed(snapshot.causticsSpeed ?? 1);
    setChromaticAngle(snapshot.chromaticAngle ?? 0);
    setChromaticTrailsDecay(snapshot.chromaticTrailsDecay ?? 0.85);
    setChromaticTrailsOffset(snapshot.chromaticTrailsOffset ?? 8);
    setDitherLevels(snapshot.ditherLevels ?? 2);
    setDitherScale(snapshot.ditherScale ?? 1);
    setDitherType(snapshot.ditherType ?? 'bayer');
    setOilPaintRadius(snapshot.oilPaintRadius ?? 3);
    setOilPaintLevels(snapshot.oilPaintLevels ?? 20);
    setImpastoStrength(snapshot.impastoStrength ?? 3);
    setImpastoLightAngle(snapshot.impastoLightAngle ?? 135);
    setDadaPanels(snapshot.dadaPanels ?? 4);
    setDadaChaos(snapshot.dadaChaos ?? 0.3);
    setAuraGlowCount(snapshot.auraGlowCount ?? 3);
    setAuraGlowSpeed(snapshot.auraGlowSpeed ?? 1);
    setAuraGlowOpacity(snapshot.auraGlowOpacity ?? 0.8);
    setFieldContrast(snapshot.fieldContrast ?? 1);
    setPaletteMode(snapshot.paletteMode ?? 'linear');
    setFieldScale(snapshot.fieldScale ?? 1);
    setFieldSpeed(snapshot.fieldSpeed ?? 1);
    setFieldShapes(snapshot.fieldShapes ?? {});
    setFieldSwirl(snapshot.fieldSwirl ?? 0);
    setPaletteStops(snapshot.paletteStops ?? null);
    // Bias and Sharpness are no longer adjustable, so a saved or shared look always loads with the defaults.
    setPaletteBias(DEFAULT_PALETTE_BIAS);
    setPaletteSharp(DEFAULT_PALETTE_SHARP);
    setPaletteBands(snapshot.paletteBands ?? 5);
    setAudioHueDrift(snapshot.audioHueDrift ?? 1);
    setInvertAmount(snapshot.invertAmount ?? 1);
    setStructuralSeed(snapshot.structuralSeed ?? 0);
    setAudioBindings(snapshot.audioBindings ?? []);
    // Per-gradient animation clocks — previously not part of the snapshot at
    // all, so reloading a preset for any of these types rendered whatever
    // phase that clock's already-running counter happened to be at (it never
    // stops advancing while Auto Mode/VCR/mic is on) instead of the phase
    // that was actually on screen when the preset was saved. That's the
    // "doesn't look the same every time" bug for these gradient types.
    setVoronoiAnimTime(snapshot.voronoiAnimTime ?? 0);
    setAuroraAnimTime(snapshot.auroraAnimTime ?? 0);
    setCausticsAnimTime(snapshot.causticsAnimTime ?? 0);
    setLavaAnimTime(snapshot.lavaAnimTime ?? 0);
    setMarbleAnimTime(snapshot.marbleAnimTime ?? 0);
    setMetaballAnimTime(snapshot.metaballAnimTime ?? 0);
    setFlowAnimTime(snapshot.flowAnimTime ?? 0);
    setLiquidAnimTime(snapshot.liquidAnimTime ?? 0);
    setEmojiAnimTime(snapshot.emojiAnimTime ?? 0);
    setAttractorAnimTime(snapshot.attractorAnimTime ?? 0);
    setTilingAnimTime(snapshot.tilingAnimTime ?? 0);
    setFadeDirection(snapshot.fadeDirection ?? 0);
    setFadeMode(snapshot.fadeMode ?? 'angle');
    setFeedbackDecay(snapshot.feedbackDecay ?? 0.85);
    setFeedbackRotation(snapshot.feedbackRotation ?? 0);
    setFeedbackZoom(snapshot.feedbackZoom ?? 1.0);
    setFlowParticleCount(snapshot.flowParticleCount ?? 250);
    setFlowScale(snapshot.flowScale ?? 3);
    setFlowSpeed(snapshot.flowSpeed ?? 1);
    setFlowThickness(snapshot.flowThickness ?? 1.5);
    setAttractorPointCount(snapshot.attractorPointCount ?? 6);
    setAttractorScale(snapshot.attractorScale ?? 1);
    setAttractorSpeed(snapshot.attractorSpeed ?? 1);
    setAttractorDotSize(snapshot.attractorDotSize ?? 1);
    setAttractorTrailFade(snapshot.attractorTrailFade ?? 0.04);
    setParticlesCount(snapshot.particlesCount ?? 120);
    setParticlesSpeed(snapshot.particlesSpeed ?? 1);
    setParticlesSize(snapshot.particlesSize ?? 3);
    setParticlesTrail(snapshot.particlesTrail ?? 0.08);
    setParticlesGravity(snapshot.particlesGravity ?? 0);
    setParticlesSides(snapshot.particlesSides ?? 2);
    setParticlesMode(snapshot.particlesMode ?? 'drift');
    setMarksCount(snapshot.marksCount ?? 8);
    setMarksSize(snapshot.marksSize ?? 40);
    setMarksDecay(snapshot.marksDecay ?? 0.94);
    setTilingSize(snapshot.tilingSize ?? 120);
    setTilingSymmetry(snapshot.tilingSymmetry ?? 6);
    setTilingComplexity(snapshot.tilingComplexity ?? 3);
    setTilingRotation(snapshot.tilingRotation ?? 0);
    setTilingRowOffset(snapshot.tilingRowOffset ?? 0);
    setWaveInterferenceAnimTime(snapshot.waveInterferenceAnimTime ?? 0);
    setWaveInterferenceSourceCount(snapshot.waveInterferenceSourceCount ?? 4);
    setWaveInterferenceFrequency(snapshot.waveInterferenceFrequency ?? 6);
    setWaveInterferenceSpeed(snapshot.waveInterferenceSpeed ?? 1);
    setMeshWireframeAnimTime(snapshot.meshWireframeAnimTime ?? 0);
    setMeshWireframeGridSize(snapshot.meshWireframeGridSize ?? 10);
    setMeshWireframeJitter(snapshot.meshWireframeJitter ?? 0.4);
    setMeshWireframeLineWidth(snapshot.meshWireframeLineWidth ?? 1);
    setFireworksCount(snapshot.fireworksCount ?? 10);
    setFireworksParticleCount(snapshot.fireworksParticleCount ?? 70);
    setFireworksTrailFade(snapshot.fireworksTrailFade ?? 0.09);
    setLightningBoltCount(snapshot.lightningBoltCount ?? 5);
    setLightningJitter(snapshot.lightningJitter ?? 0.6);
    setLightningBranchiness(snapshot.lightningBranchiness ?? 0.5);
    setReactionDiffusionFeed(snapshot.reactionDiffusionFeed ?? 0.037);
    setReactionDiffusionKill(snapshot.reactionDiffusionKill ?? 0.06);
    setReactionDiffusionSpeed(snapshot.reactionDiffusionSpeed ?? 1);
    setTopographicScale(snapshot.topographicScale ?? 40);
    setTopographicBands(snapshot.topographicBands ?? 10);
    setTopographicLineWidth(snapshot.topographicLineWidth ?? 0.04);
    setJuliaReal(snapshot.juliaReal ?? -0.7);
    setJuliaImaginary(snapshot.juliaImaginary ?? 0.27);
    setJuliaZoom(snapshot.juliaZoom ?? 1);
    setJuliaIterations(snapshot.juliaIterations ?? 60);
    setJuliaSpeed(snapshot.juliaSpeed ?? 1);
    setGrainType(snapshot.grainType ?? 'medium');
    setGridShapeSize(snapshot.gridShapeSize ?? 52);
    setGridVariation(snapshot.gridVariation ?? 0);
    setHalftoneCMYK(snapshot.halftoneCMYK ?? false);
    setIsAudioEnabled(snapshot.isAudioEnabled ?? false);
    setIsAudioReactive(snapshot.isAudioReactive ?? false);
    // Audio reactivity tuning — previously only isAudioEnabled/isAudioReactive
    // were saved, so presets silently forgot every band multiplier, beat-sync
    // toggle, and FX-on-beat setting and reset them to defaults on load.
    setBassMultiplier(snapshot.bassMultiplier ?? 3.5);
    setMidsMultiplier(snapshot.midsMultiplier ?? 2.5);
    setTrebleMultiplier(snapshot.trebleMultiplier ?? 2);
    setSubBassMultiplier(snapshot.subBassMultiplier ?? 3.0);
    setMasterSensitivity(snapshot.masterSensitivity ?? 0.4);
    // Which way things turn. Looks saved before it was kept leave it as it is.
    if (snapshot.rotationDirection) setRotationDirection(snapshot.rotationDirection);
    if (snapshot.gridRotationDirection) setGridRotationDirection(snapshot.gridRotationDirection);
    // Looks saved before this was part of them leave it alone.
    if (MOTION_LEVELS.some(l => l.id === snapshot.motionLevel)) setMotionSettings({ level: snapshot.motionLevel });
    // Always on — no UI toggle for either anymore (AudioPanel.tsx), so a
    // saved snapshot/preset from before that removal can't silently turn
    // them back off.
    setAutoGainEnabled(true);
    setDepthLayerEnabled(true);
    setBlendGradient(snapshot.blendGradient ?? null);
    setBlendEffects(snapshot.blendEffects ?? NO_WEIGHTS);
    setEffectAreas(snapshot.effectAreas ?? NO_AREAS);
    setLayers(snapshot.layers ?? NO_LAYERS);
    setDepthLayerStrength(snapshot.depthLayerStrength ?? 2);
    setBassBeatSync(snapshot.bassBeatSync ?? true);
    setMidsBeatSync(snapshot.midsBeatSync ?? false);
    setTrebleBeatSync(snapshot.trebleBeatSync ?? false);
    setSubBassBeatSync(snapshot.subBassBeatSync ?? true);
    setBassSmoothing(snapshot.bassSmoothing ?? 0.2);
    setMidsSmoothing(snapshot.midsSmoothing ?? 0.2);
    setTrebleSmoothing(snapshot.trebleSmoothing ?? 0.2);
    setBassThreshold(snapshot.bassThreshold ?? 0);
    setMidsThreshold(snapshot.midsThreshold ?? 0);
    setTrebleThreshold(snapshot.trebleThreshold ?? 0);
    setBassMin(snapshot.bassMin ?? 0);
    setBassMax(snapshot.bassMax ?? 5);
    setMidsMin(snapshot.midsMin ?? 0);
    setMidsMax(snapshot.midsMax ?? 2);
    setTrebleMin(snapshot.trebleMin ?? 0);
    setTrebleMax(snapshot.trebleMax ?? 2);
    setZoomBeatEnabled(snapshot.zoomBeatEnabled ?? true);
    setShakeBeatEnabled(snapshot.shakeBeatEnabled ?? false);
    setContrastBeatEnabled(snapshot.contrastBeatEnabled ?? true);
    setPaletteBeatEnabled(snapshot.paletteBeatEnabled ?? false);
    setKaleidoscopeRotateSpeed(snapshot.kaleidoscopeRotateSpeed ?? 0.5);
    setLavaBlobCount(snapshot.lavaBlobCount ?? 10);
    setLavaBlobSize(snapshot.lavaBlobSize ?? 0.08);
    setLavaSpeed(snapshot.lavaSpeed ?? 1);
    setLiquidScale(snapshot.liquidScale ?? 3);
    setLiquidStrength(snapshot.liquidStrength ?? 30);
    setCrtIntensity(snapshot.crtIntensity ?? 0.6);
    setCrtScanlineSpacing(snapshot.crtScanlineSpacing ?? 2);
    setMarbleOctaves(snapshot.marbleOctaves ?? 5);
    setMarbleSpeed(snapshot.marbleSpeed ?? 1);
    setMarbleTurbulence(snapshot.marbleTurbulence ?? 1.5);
    setMarbleVeinFreq(snapshot.marbleVeinFreq ?? 2);
    setMetaballCount(snapshot.metaballCount ?? 6);
    setMetaballSize(snapshot.metaballSize ?? 0.16);
    setMetaballSpeed(snapshot.metaballSpeed ?? 1);
    setMirrorMode(snapshot.mirrorMode ?? 'horizontal');
    setMirrorTileCount(snapshot.mirrorTileCount ?? 2);
    setNoiseType(snapshot.noiseType ?? 'smooth');
    setNoiseWarp(snapshot.noiseWarp ?? 0);
    setNoiseAnimTime(snapshot.noiseAnimTime ?? 0);
    setNoiseSpeed(snapshot.noiseSpeed ?? 1);
    setRadialSizeScale(snapshot.radialSizeScale ?? 1.0);
    setRadialHardEdge(snapshot.radialHardEdge ?? false);
    setRadialAnimTime(snapshot.radialAnimTime ?? 0);
    setRadialSpeed(snapshot.radialSpeed ?? 1);
    setSlitScanDirection(snapshot.slitScanDirection ?? 'radial');
    setSlitScanIntensity(snapshot.slitScanIntensity ?? 7);
    setSlitScanHistory(snapshot.slitScanHistory ?? 60);
    setSlitScanSpeed(snapshot.slitScanSpeed ?? 1);
    setPixelSortAxis(snapshot.pixelSortAxis ?? 'across');
    setPixelSortTones(snapshot.pixelSortTones ?? 'lights');
    setPixelSortReach(snapshot.pixelSortReach ?? 0.7);
    setPixelSortLength(snapshot.pixelSortLength ?? 0.5);
    setPixelSortDrift(snapshot.pixelSortDrift ?? 0.3);
    setRainMode(snapshot.rainMode ?? 'beads');
    setRainAmount(snapshot.rainAmount ?? 0.6);
    setRainFog(snapshot.rainFog ?? 0.5);
    setRainSpeed(snapshot.rainSpeed ?? 0.4);
    setHuntMode(snapshot.huntMode ?? 'smooth');
    setHuntBlur(snapshot.huntBlur ?? 0.5);
    setHuntPace(snapshot.huntPace ?? 0.4);
    setScreenMode(snapshot.screenMode ?? 'slow');
    setScreenBar(snapshot.screenBar ?? 0.5);
    setScreenPump(snapshot.screenPump ?? 0.4);
    setScreenVignette(snapshot.screenVignette ?? 0.4);
    setLossMode(snapshot.lossMode ?? 'tape');
    setLossSlip(snapshot.lossSlip ?? 0.4);
    setLossStatic(snapshot.lossStatic ?? 0.3);
    setPedalMode(snapshot.pedalMode ?? 'warm');
    setPedalBias(snapshot.pedalBias ?? 0.3);
    setPedalGain(snapshot.pedalGain ?? 0.4);
    setPedalFeedback(snapshot.pedalFeedback ?? 0.5);
    setFrostMode(snapshot.frostMode ?? 'frosted');
    setFrostBlur(snapshot.frostBlur ?? 0.5);
    setFrostAmount(snapshot.frostAmount ?? 0.8);
    setBackdropMode(snapshot.backdropMode ?? 'glow');
    setBackdropTheme(snapshot.backdropTheme ?? 1);
    setBackdropAmount(snapshot.backdropAmount ?? 0.6);
    setSplitMode(snapshot.splitMode ?? 'bars');
    setSplitStyle(snapshot.splitStyle ?? 1);
    setSplitSize(snapshot.splitSize ?? 0.4);
    setSplitOpacity(snapshot.splitOpacity ?? 0.9);
    setLayerMode(snapshot.layerMode ?? 'screen');
    setLayerStyle(snapshot.layerStyle ?? 1);
    setLayerOpacity(snapshot.layerOpacity ?? 0.6);
    setPhotoLookPhase(snapshot.photoLookPhase ?? 0);
    setPhotoLookChroma(snapshot.photoLookChroma ?? 1);
    setPhotoLookGlow(snapshot.photoLookGlow ?? 0);
    setPhotoLook(snapshot.photoLook ?? 'clean');
    setPhotoLookAmount(snapshot.photoLookAmount ?? 0.5);
    setPhotoLookSize(snapshot.photoLookSize ?? 1);
    setVignetteMode(snapshot.vignetteMode ?? 'edge');
    setVignetteSpotSize(snapshot.vignetteSpotSize ?? 0.5);
    setVignetteSpotSpeed(snapshot.vignetteSpotSpeed ?? 0.6);
    setRowSlideMode(snapshot.rowSlideMode ?? 'rows');
    setRowSlideCount(snapshot.rowSlideCount ?? 8);
    setRowSlideSpeed(snapshot.rowSlideSpeed ?? 0.5);
    setRowSlideStagger(snapshot.rowSlideStagger ?? 0.5);
    setTileWallMode(snapshot.tileWallMode ?? 'same');
    setTileWallGrid(snapshot.tileWallGrid ?? 3);
    setTileWallGap(snapshot.tileWallGap ?? 3);
    setTileWallSpread(snapshot.tileWallSpread ?? 0.5);
    setGlassLensMode(snapshot.glassLensMode ?? 'ball');
    setGlassLensSize(snapshot.glassLensSize ?? 28);
    setGlassLensPower(snapshot.glassLensPower ?? 0.6);
    setGlassLensDrift(snapshot.glassLensDrift ?? 0.5);
    setTrackMode(snapshot.trackMode ?? 'brackets');
    setTrackThreshold(snapshot.trackThreshold ?? 0.6);
    setTrackCount(snapshot.trackCount ?? 6);
    setTrackSize(snapshot.trackSize ?? 1);
    setShatterMode(snapshot.shatterMode ?? 'cells');
    setShatterCells(snapshot.shatterCells ?? 8);
    setShatterScatter(snapshot.shatterScatter ?? 0.6);
    setShatterPace(snapshot.shatterPace ?? 6);
    setDrosteMode(snapshot.drosteMode ?? 'spiral');
    setDrosteShrink(snapshot.drosteShrink ?? 0.6);
    setDrosteTwist(snapshot.drosteTwist ?? 25);
    setDrosteSpeed(snapshot.drosteSpeed ?? 30);
    setCheckerMode(snapshot.checkerMode ?? 'cut');
    setCheckerSize(snapshot.checkerSize ?? 60);
    setCheckerWarp(snapshot.checkerWarp ?? 0.5);
    setPointBloomMode(snapshot.pointBloomMode ?? 'glow');
    setPointBloomSize(snapshot.pointBloomSize ?? 10);
    setPointBloomGlow(snapshot.pointBloomGlow ?? 0.6);
    setSlatsMode(snapshot.slatsMode ?? 'slide');
    setSlatsCount(snapshot.slatsCount ?? 24);
    setSlatsShift(snapshot.slatsShift ?? 0.5);
    setVanishMode(snapshot.vanishMode ?? 'floor');
    setVanishDepth(snapshot.vanishDepth ?? 1);
    setVanishScroll(snapshot.vanishScroll ?? 0.4);
    setFloorMode(snapshot.floorMode ?? 'sharp');
    setFloorHorizon(snapshot.floorHorizon ?? 0.65);
    setFloorFade(snapshot.floorFade ?? 0.6);
    setThinFilmMode(snapshot.thinFilmMode ?? 'edges');
    setThinFilmStrength(snapshot.thinFilmStrength ?? 0.6);
    setThinFilmScale(snapshot.thinFilmScale ?? 1);
    setHeatHaloMode(snapshot.heatHaloMode ?? 'glow');
    setHeatHaloSize(snapshot.heatHaloSize ?? 30);
    setHeatHaloGlow(snapshot.heatHaloGlow ?? 0.8);
    setAnnotateMode(snapshot.annotateMode ?? 'boxes');
    setAnnotateCount(snapshot.annotateCount ?? 5);
    setAnnotateSize(snapshot.annotateSize ?? 1);
    setStippleMode(snapshot.stippleMode ?? 'dust');
    setCaptionReveal(snapshot.captionReveal ?? 'static');
    setImpastoMode(snapshot.impastoMode ?? 'paint');
    setImpastoFringe(snapshot.impastoFringe ?? 0.5);
    setBloomMode(snapshot.bloomMode ?? 'glow');
    setCaptionText(typeof snapshot.captionText === 'string' ? snapshot.captionText.slice(0, 40) : 'WĀV');
    setCaptionSize(snapshot.captionSize ?? 16);
    setCaptionPosition(snapshot.captionPosition ?? 'bottom');
    setCaptionSpacing(snapshot.captionSpacing ?? 0.5);
    setCaptionOpacity(snapshot.captionOpacity ?? 0.85);
    setScanTearPeriod(snapshot.scanTearPeriod ?? 8);
    setScanTearAmount(snapshot.scanTearAmount ?? 0.5);
    setScanTearBand(snapshot.scanTearBand ?? 3);
    setSmearLength(snapshot.smearLength ?? 0.7);
    setSmearDistance(snapshot.smearDistance ?? 6);
    setSmearAngle(snapshot.smearAngle ?? 0);
    setEngraveFloor(snapshot.engraveFloor ?? 0);
    setEngraveSpacing(snapshot.engraveSpacing ?? 8);
    setEngraveAngle(snapshot.engraveAngle ?? 45);
    setQuadSize(snapshot.quadSize ?? 8);
    setQuadDetail(snapshot.quadDetail ?? 0.5);
    setBeadsSize(snapshot.beadsSize ?? 14);
    setBeadsGloss(snapshot.beadsGloss ?? 0.6);
    setStippleSize(snapshot.stippleSize ?? 4);
    setStippleDensity(snapshot.stippleDensity ?? 0.6);
    setStreakAngle(snapshot.streakAngle ?? 0);
    setStreakAmount(snapshot.streakAmount ?? 0.6);
    setStreakLength(snapshot.streakLength ?? 0.6);
    setStreakThreshold(snapshot.streakThreshold ?? 0.6);
    setStreakTint(snapshot.streakTint ?? 0.5);
    setInvertStrobe(snapshot.invertStrobe ?? 0);
    setPixelShape(snapshot.pixelShape ?? 'square');
    setChromaticMode(snapshot.chromaticMode ?? 'shift');
    setPosterizeMode(snapshot.posterizeMode ?? 'levels');
    setFilmMode(snapshot.filmMode ?? 'stock');
    setGlitchMode(snapshot.glitchMode ?? 'blocks');
    setNestedFramesTwist(snapshot.nestedFramesTwist ?? 0);
    setFilmBurnAmount(snapshot.filmBurnAmount ?? 0.6);
    setFilmBurnDust(snapshot.filmBurnDust ?? 0.4);
    setFilmBurnScratches(snapshot.filmBurnScratches ?? 0.3);
    setFilmBurnFlicker(snapshot.filmBurnFlicker ?? 0.2);
    setFilmBurnFlash(snapshot.filmBurnFlash ?? 0);
    setFilmBurnSpeed(snapshot.filmBurnSpeed ?? 1);
    setMoshBlock(snapshot.moshBlock ?? 24);
    setMoshSmear(snapshot.moshSmear ?? 0.7);
    setMoshDrift(snapshot.moshDrift ?? 0.4);
    setMoshRefresh(snapshot.moshRefresh ?? 3);
    setFilmStockLook(snapshot.filmStockLook ?? 'warm');
    setFilmStockHalation(snapshot.filmStockHalation ?? 0.4);
    setFilmStockGrain(snapshot.filmStockGrain ?? 0.3);
    setFilmStockRoll(snapshot.filmStockRoll ?? 0.5);
    setGlitchBlocksCount(snapshot.glitchBlocksCount ?? 12);
    setGlitchBlocksShift(snapshot.glitchBlocksShift ?? 20);
    setGlitchBlocksSplit(snapshot.glitchBlocksSplit ?? 8);
    setGlitchBlocksSpeed(snapshot.glitchBlocksSpeed ?? 1);
    setTilePuzzleEmpty(snapshot.tilePuzzleEmpty ?? 'off');
    setTilePuzzleCount(snapshot.tilePuzzleCount ?? 4);
    setTilePuzzleShuffle(snapshot.tilePuzzleShuffle ?? 0.5);
    setTilePuzzleRotate(snapshot.tilePuzzleRotate ?? 0.25);
    setTilePuzzleGap(snapshot.tilePuzzleGap ?? 2);
    setTilePuzzleSpeed(snapshot.tilePuzzleSpeed ?? 1);
    setNeonStrength(snapshot.neonStrength ?? 2);
    setNeonGlow(snapshot.neonGlow ?? 6);
    setNeonDim(snapshot.neonDim ?? 0.85);
    setPolarMode(snapshot.polarMode ?? 'tunnel');
    setPolarRepeat(snapshot.polarRepeat ?? 2);
    setPolarTwist(snapshot.polarTwist ?? 0.3);
    setPolarX(snapshot.polarX ?? 50);
    setPolarY(snapshot.polarY ?? 50);
    setPolarSpeed(snapshot.polarSpeed ?? 0.5);
    setCrtGlass(snapshot.crtGlass ?? 0);
    setCrtMoire(snapshot.crtMoire ?? 0);
    setCrtDrift(snapshot.crtDrift ?? 0);
    setCrtCurve(snapshot.crtCurve ?? 0);
    setCrtGlow(snapshot.crtGlow ?? 0);
    setCrtBleed(snapshot.crtBleed ?? 0);
    setCrtFlicker(snapshot.crtFlicker ?? 0);
    setVhsBleed(snapshot.vhsBleed ?? 0);
    setVhsNoise(snapshot.vhsNoise ?? 0);
    setVhsTracking(snapshot.vhsTracking ?? 0);
    setVhsDropouts(snapshot.vhsDropouts ?? 0);
    setHardBandsSteps(snapshot.hardBandsSteps ?? 5);
    setHardBandsBlend(snapshot.hardBandsBlend ?? 0);
    setRowSmearLength(snapshot.rowSmearLength ?? 40);
    setRowSmearAmount(snapshot.rowSmearAmount ?? 0.5);
    setRowSmearDirection(snapshot.rowSmearDirection ?? 'horizontal');
    setRowSmearSpeed(snapshot.rowSmearSpeed ?? 1);
    setNestedFramesCount(snapshot.nestedFramesCount ?? 7);
    setNestedFramesShrink(snapshot.nestedFramesShrink ?? 0.82);
    setNestedFramesX(snapshot.nestedFramesX ?? 50);
    setNestedFramesY(snapshot.nestedFramesY ?? 50);
    setNestedFramesSpeed(snapshot.nestedFramesSpeed ?? 0.5);
    setCrtSpeed(snapshot.crtSpeed ?? 1);
    setDitherSpeed(snapshot.ditherSpeed ?? 1);
    setDadaSpeed(snapshot.dadaSpeed ?? 1);
    setAsciiSpeed(snapshot.asciiSpeed ?? 1);
    setImpastoSpeed(snapshot.impastoSpeed ?? 1);
    setGridEffectSpeed(snapshot.gridEffectSpeed ?? 1);
    setLiquidSpeed(snapshot.liquidSpeed ?? 1);
    setTruchetSize(snapshot.truchetSize ?? 40);
    setTruchetThickness(snapshot.truchetThickness ?? 4);
    setTruchetSpeed(snapshot.truchetSpeed ?? 1);
    setTruchetVariation(snapshot.truchetVariation ?? 0.5);
    setVignetteSoftness(snapshot.vignetteSoftness ?? 50);
    setVoronoiCellCount(snapshot.voronoiCellCount ?? 19);
    setVoronoiDistortion(snapshot.voronoiDistortion ?? 100);
    setVoronoiSpeed(snapshot.voronoiSpeed ?? 1);
    setWaveDistortionRotation(snapshot.waveDistortionRotation ?? 200);
    // Live audio-reactivity levels (audioSubBassLevel etc.) are NOT part of
    // buildSnapshot's output — they're continuously-changing values synced
    // separately over the per-frame anim channel (see below), same as
    // gradientColors, rather than through this discrete-change snapshot.
  }, []);

  return { buildSnapshot, applySnapshot };
}
