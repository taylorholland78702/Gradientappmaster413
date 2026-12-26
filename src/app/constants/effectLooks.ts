// One-click starting points for VHS and Cathode: each look is a set of slider values, applied together. After a
// look is picked every slider can still be moved. Names follow the kind of screen or tape they imitate.
export interface EffectLook {
  name: string;
  values: Record<string, number>;
}

export const VHS_LOOKS: EffectLook[] = [
  { name: 'Clean Tape', values: { vhsGlitchIntensity: 0.08, vhsBleed: 0.35, vhsNoise: 0.1, vhsTracking: 0.05, vhsDropouts: 0 } },
  { name: 'Camcorder', values: { vhsGlitchIntensity: 0.15, vhsBleed: 0.8, vhsNoise: 0.2, vhsTracking: 0.1, vhsDropouts: 0.1 } },
  { name: 'Worn Tape', values: { vhsGlitchIntensity: 0.3, vhsBleed: 0.6, vhsNoise: 0.35, vhsTracking: 0.3, vhsDropouts: 0.4 } },
  { name: 'Rewind', values: { vhsGlitchIntensity: 0.6, vhsBleed: 0.5, vhsNoise: 0.5, vhsTracking: 0.8, vhsDropouts: 0.5 } },
  { name: 'Night Shift', values: { vhsGlitchIntensity: 0.4, vhsBleed: 0.9, vhsNoise: 0.25, vhsTracking: 0.4, vhsDropouts: 0.3 } },
  { name: 'Broken Deck', values: { vhsGlitchIntensity: 0.85, vhsBleed: 0.7, vhsNoise: 0.7, vhsTracking: 0.6, vhsDropouts: 0.8 } },
];

export const CRT_LOOKS: EffectLook[] = [
  { name: 'Consumer TV', values: { crtIntensity: 0.6, crtScanlineSpacing: 3, crtCurve: 0.35, crtGlow: 0.4, crtBleed: 0.5, crtFlicker: 0.1 } },
  { name: 'Arcade', values: { crtIntensity: 0.8, crtScanlineSpacing: 2, crtCurve: 0.15, crtGlow: 0.6, crtBleed: 0.2, crtFlicker: 0 } },
  { name: 'Monitor', values: { crtIntensity: 0.5, crtScanlineSpacing: 2, crtCurve: 0.1, crtGlow: 0.2, crtBleed: 0.15, crtFlicker: 0 } },
  { name: 'LED Wall', values: { crtIntensity: 0.9, crtScanlineSpacing: 3, crtCurve: 0, crtGlow: 0.5, crtBleed: 0, crtFlicker: 0 } },
  { name: 'Rephoto', values: { crtIntensity: 0.55, crtScanlineSpacing: 2, crtCurve: 0.2, crtGlow: 0.35, crtBleed: 0.2, crtFlicker: 0.05, crtGlass: 0.6, crtMoire: 0.5, crtDrift: 0.4 } },
  { name: 'Broken Set', values: { crtIntensity: 0.7, crtScanlineSpacing: 2, crtCurve: 0.5, crtGlow: 0.8, crtBleed: 0.8, crtFlicker: 0.6 } },
];

export const STREAK_LOOKS: EffectLook[] = [
  { name: 'Anamorphic', values: { streakAmount: 0.6, streakLength: 0.8, streakThreshold: 0.6, streakTint: 0.8, streakAngle: 0 } },
  { name: 'Soft Glow', values: { streakAmount: 0.35, streakLength: 0.4, streakThreshold: 0.55, streakTint: 0, streakAngle: 0 } },
  { name: 'Vertical Beam', values: { streakAmount: 0.7, streakLength: 0.7, streakThreshold: 0.6, streakTint: 0.5, streakAngle: 90 } },
  { name: 'Hot Wire', values: { streakAmount: 0.9, streakLength: 1, streakThreshold: 0.45, streakTint: 0.2, streakAngle: 0 } },
  { name: 'Blue Streak', values: { streakAmount: 0.8, streakLength: 0.9, streakThreshold: 0.5, streakTint: 1, streakAngle: 0 } },
  { name: 'Diagonal', values: { streakAmount: 0.6, streakLength: 0.7, streakThreshold: 0.6, streakTint: 0.6, streakAngle: 45 } },
];

export const STIPPLE_LOOKS: EffectLook[] = [
  { name: 'Fine Dust', values: { stippleSize: 2, stippleDensity: 0.8 } },
  { name: 'Coarse Grit', values: { stippleSize: 8, stippleDensity: 0.5 } },
  { name: 'Sparse', values: { stippleSize: 4, stippleDensity: 0.25 } },
  { name: 'Thick Ink', values: { stippleSize: 5, stippleDensity: 1 } },
];

export const BEADS_LOOKS: EffectLook[] = [
  { name: 'Glass Beads', values: { beadsSize: 12, beadsGloss: 0.9 } },
  { name: 'Matte Beads', values: { beadsSize: 18, beadsGloss: 0.15 } },
  { name: 'Seed Beads', values: { beadsSize: 7, beadsGloss: 0.6 } },
  { name: 'Big Pearls', values: { beadsSize: 36, beadsGloss: 0.8 } },
];

export const QUAD_MOSAIC_LOOKS: EffectLook[] = [
  { name: 'Chunky', values: { quadSize: 14, quadDetail: 0.3 } },
  { name: 'Fine Grid', values: { quadSize: 4, quadDetail: 0.8 } },
  { name: 'Balanced', values: { quadSize: 8, quadDetail: 0.5 } },
  { name: 'Tiles', values: { quadSize: 20, quadDetail: 0.15 } },
];

export const ENGRAVE_LOOKS: EffectLook[] = [
  { name: 'Fine Lines', values: { engraveSpacing: 4, engraveAngle: 45 } },
  { name: 'Bold Lines', values: { engraveSpacing: 14, engraveAngle: 30 } },
  { name: 'Vertical', values: { engraveSpacing: 8, engraveAngle: 90 } },
  { name: 'Cross Cut', values: { engraveSpacing: 6, engraveAngle: 135 } },
];

export const SMEAR_LOOKS: EffectLook[] = [
  { name: 'Comet', values: { smearLength: 0.9, smearDistance: 5, smearAngle: 0 } },
  { name: 'Rain', values: { smearLength: 0.8, smearDistance: 8, smearAngle: 90 } },
  { name: 'Short Drag', values: { smearLength: 0.5, smearDistance: 4, smearAngle: 45 } },
  { name: 'Long Haul', values: { smearLength: 0.96, smearDistance: 12, smearAngle: 180 } },
];

export const SCAN_TEAR_LOOKS: EffectLook[] = [
  { name: 'Slow Build', values: { scanTearPeriod: 20, scanTearAmount: 0.4, scanTearBand: 3 } },
  { name: 'Static Tear', values: { scanTearPeriod: 6, scanTearAmount: 0.5, scanTearBand: 2 } },
  { name: 'Violent', values: { scanTearPeriod: 4, scanTearAmount: 1, scanTearBand: 6 } },
  { name: 'Fine Scan', values: { scanTearPeriod: 10, scanTearAmount: 0.3, scanTearBand: 1 } },
];

export const BEVEL_LOOKS: EffectLook[] = [
  { name: 'Pearl', values: { impastoStrength: 3, impastoLightAngle: 135, impastoFringe: 0.5 } },
  { name: 'Glass Bead', values: { impastoStrength: 5, impastoLightAngle: 135, impastoFringe: 0.8 } },
  { name: 'Soft Emboss', values: { impastoStrength: 2, impastoLightAngle: 135, impastoFringe: 0.2 } },
  { name: 'Prism Edge', values: { impastoStrength: 4, impastoLightAngle: 45, impastoFringe: 1 } },
]

export const ANNOTATE_LOOKS: EffectLook[] = [
  { name: 'Sparse', values: { annotateCount: 3, annotateSize: 1.3 } },
  { name: 'Dense', values: { annotateCount: 10, annotateSize: 0.7 } },
  { name: 'Large', values: { annotateCount: 4, annotateSize: 1.8 } },
  { name: 'Fine', values: { annotateCount: 12, annotateSize: 0.5 } },
];

export const HEAT_HALO_LOOKS: EffectLook[] = [
  { name: 'Thermal', values: { heatHaloSize: 30, heatHaloGlow: 0.8 } },
  { name: 'Soft Bloom', values: { heatHaloSize: 60, heatHaloGlow: 0.6 } },
  { name: 'Tight Core', values: { heatHaloSize: 12, heatHaloGlow: 1.1 } },
  { name: 'Deep Color', values: { heatHaloSize: 40, heatHaloGlow: 1.4 } },
];

export const THIN_FILM_LOOKS: EffectLook[] = [
  { name: 'Subtle', values: { thinFilmStrength: 0.35, thinFilmScale: 1 } },
  { name: 'Strong', values: { thinFilmStrength: 0.9, thinFilmScale: 1 } },
  { name: 'Fine Bands', values: { thinFilmStrength: 0.6, thinFilmScale: 2.4 } },
  { name: 'Wide Bands', values: { thinFilmStrength: 0.7, thinFilmScale: 0.5 } },
];

export const FLOOR_LOOKS: EffectLook[] = [
  { name: 'Low Pool', values: { floorHorizon: 0.78, floorFade: 0.5 } },
  { name: 'Mid Floor', values: { floorHorizon: 0.62, floorFade: 0.7 } },
  { name: 'High Floor', values: { floorHorizon: 0.5, floorFade: 0.9 } },
  { name: 'Short Glow', values: { floorHorizon: 0.68, floorFade: 0.3 } },
];



export const VANISH_LOOKS: EffectLook[] = [
  { name: 'Wide Floor', values: { vanishDepth: 0.6, vanishScroll: 0.3 } },
  { name: 'Long Hall', values: { vanishDepth: 1.4, vanishScroll: 0.5 } },
  { name: 'Fast Lane', values: { vanishDepth: 1, vanishScroll: 0.9 } },
  { name: 'Still Plane', values: { vanishDepth: 0.9, vanishScroll: 0 } },
];

export const SLATS_LOOKS: EffectLook[] = [
  { name: 'Fine Blinds', values: { slatsCount: 48, slatsShift: 0.3 } },
  { name: 'Wide Slats', values: { slatsCount: 12, slatsShift: 0.6 } },
  { name: 'Loose Slats', values: { slatsCount: 24, slatsShift: 1 } },
  { name: 'Still Blinds', values: { slatsCount: 32, slatsShift: 0 } },
];

export const POINT_BLOOM_LOOKS: EffectLook[] = [
  { name: 'Soft Points', values: { pointBloomSize: 12, pointBloomGlow: 0.8 } },
  { name: 'Fine Dust', values: { pointBloomSize: 5, pointBloomGlow: 0.4 } },
  { name: 'Big Beads', values: { pointBloomSize: 22, pointBloomGlow: 0.6 } },
  { name: 'Neon Haze', values: { pointBloomSize: 9, pointBloomGlow: 1 } },
];

export const CHECKER_WARP_LOOKS: EffectLook[] = [
  { name: 'Chess', values: { checkerSize: 80, checkerWarp: 0.15 } },
  { name: 'Ripple Board', values: { checkerSize: 60, checkerWarp: 0.6 } },
  { name: 'Melt', values: { checkerSize: 110, checkerWarp: 0.95 } },
  { name: 'Fine Weave', values: { checkerSize: 30, checkerWarp: 0.5 } },
];

export const DROSTE_LOOKS: EffectLook[] = [
  { name: 'Falling In', values: { drosteShrink: 0.6, drosteTwist: 25, drosteSpeed: 30 } },
  { name: 'Hall of Mirrors', values: { drosteShrink: 0.75, drosteTwist: 0, drosteSpeed: 20 } },
  { name: 'Whirlpool', values: { drosteShrink: 0.5, drosteTwist: 70, drosteSpeed: 50 } },
  { name: 'Tight Spiral', values: { drosteShrink: 0.45, drosteTwist: -35, drosteSpeed: 15 } },
];

export const SHATTER_LOOKS: EffectLook[] = [
  { name: 'Slow Burst', values: { shatterCells: 6, shatterScatter: 0.5, shatterPace: 10 } },
  { name: 'Fine Crack', values: { shatterCells: 16, shatterScatter: 0.3, shatterPace: 5 } },
  { name: 'Big Slabs', values: { shatterCells: 4, shatterScatter: 0.8, shatterPace: 8 } },
  { name: 'Hard Hit', values: { shatterCells: 10, shatterScatter: 1, shatterPace: 4 } },
];

export const TRACK_LOOKS: EffectLook[] = [
  { name: 'Sparse', values: { trackThreshold: 0.8, trackCount: 3, trackSize: 1.4 } },
  { name: 'Crowd', values: { trackThreshold: 0.4, trackCount: 12, trackSize: 0.7 } },
  { name: 'Close Up', values: { trackThreshold: 0.65, trackCount: 2, trackSize: 2 } },
  { name: 'Everything', values: { trackThreshold: 0.3, trackCount: 10, trackSize: 1 } },
];

export const GLASS_LENS_LOOKS: EffectLook[] = [
  { name: 'Marbles', values: { glassLensSize: 16, glassLensPower: 0.5, glassLensDrift: 0.4 } },
  { name: 'Fishbowls', values: { glassLensSize: 50, glassLensPower: 0.8, glassLensDrift: 0.3 } },
  { name: 'Prism Wall', values: { glassLensSize: 24, glassLensPower: 0.9, glassLensDrift: 0.8 } },
  { name: 'Still Glass', values: { glassLensSize: 30, glassLensPower: 0.4, glassLensDrift: 0 } },
];

export const TILE_WALL_LOOKS: EffectLook[] = [
  { name: 'Quartet', values: { tileWallGrid: 2, tileWallGap: 4, tileWallSpread: 0.8 } },
  { name: 'Contact Sheet', values: { tileWallGrid: 4, tileWallGap: 1, tileWallSpread: 0.3 } },
  { name: 'Windows', values: { tileWallGrid: 3, tileWallGap: 8, tileWallSpread: 1 } },
  { name: 'Full Wall', values: { tileWallGrid: 6, tileWallGap: 2, tileWallSpread: 0.5 } },
];

export const ROW_SLIDE_LOOKS: EffectLook[] = [
  { name: 'Shop Sign', values: { rowSlideCount: 6, rowSlideSpeed: 0.4, rowSlideStagger: 0.2 } },
  { name: 'Venetian', values: { rowSlideCount: 20, rowSlideSpeed: 0.3, rowSlideStagger: 0.6 } },
  { name: 'Conveyor', values: { rowSlideCount: 10, rowSlideSpeed: 1.2, rowSlideStagger: 0 } },
  { name: 'Shuffle Deck', values: { rowSlideCount: 14, rowSlideSpeed: 0.8, rowSlideStagger: 1 } },
];

export const LAYER_LOOKS: EffectLook[] = [
  { name: 'Light Over', values: { layerStyle: 1, layerOpacity: 0.6 } },
  { name: 'Dark Fans', values: { layerStyle: 2, layerOpacity: 0.8 } },
  { name: 'Starry', values: { layerStyle: 3, layerOpacity: 0.5 } },
  { name: 'Flower Glow', values: { layerStyle: 5, layerOpacity: 0.7 } },
];

export const LAYER_SPLIT_LOOKS: EffectLook[] = [
  { name: 'Venetian', values: { splitStyle: 1, splitSize: 0.3, splitOpacity: 0.9 } },
  { name: 'Wide Sweep', values: { splitStyle: 6, splitSize: 0.7, splitOpacity: 0.8 } },
  { name: 'Thin Bars', values: { splitStyle: 4, splitSize: 0.12, splitOpacity: 1 } },
  { name: 'Half Light', values: { splitStyle: 2, splitSize: 0.5, splitOpacity: 0.9 } },
];

export const BACKDROP_LOOKS: EffectLook[] = [
  { name: 'Glass', values: { backdropTheme: 1, backdropAmount: 0.6 } },
  { name: 'Dawn', values: { backdropTheme: 2, backdropAmount: 0.6 } },
  { name: 'Dusk', values: { backdropTheme: 3, backdropAmount: 0.6 } },
  { name: 'Aurora', values: { backdropTheme: 4, backdropAmount: 0.6 } },
  { name: 'Grove', values: { backdropTheme: 5, backdropAmount: 0.6 } },
  { name: 'Ember', values: { backdropTheme: 6, backdropAmount: 0.6 } },
];

export const FROST_LOOKS: EffectLook[] = [
  { name: 'Light Frost', values: { frostBlur: 0.25, frostAmount: 0.7 } },
  { name: 'Deep Frost', values: { frostBlur: 0.8, frostAmount: 0.9 } },
  { name: 'Fogged Window', values: { frostBlur: 0.55, frostAmount: 1 } },
  { name: 'Slight Haze', values: { frostBlur: 0.4, frostAmount: 0.45 } },
];

export const PEDAL_LOOKS: EffectLook[] = [
  { name: 'Clean Boost', values: { pedalBias: 0, pedalGain: 0.6, pedalFeedback: 0.1 } },
  { name: 'Tape Warmth', values: { pedalBias: 0.5, pedalGain: 0.35, pedalFeedback: 0.3 } },
  { name: 'Tunnel Vision', values: { pedalBias: 0.15, pedalGain: 0.5, pedalFeedback: 0.9 } },
  { name: 'Blown Out', values: { pedalBias: 0.3, pedalGain: 1, pedalFeedback: 0.6 } },
];

export const SIGNAL_LOSS_LOOKS: EffectLook[] = [
  { name: 'Worn Tape', values: { lossSlip: 0.3, lossStatic: 0.2 } },
  { name: 'Bad Reception', values: { lossSlip: 0.7, lossStatic: 0.7 } },
  { name: 'Slight Tracking', values: { lossSlip: 0.15, lossStatic: 0.05 } },
  { name: 'Dead Channel', values: { lossSlip: 1, lossStatic: 1 } },
];

export const SCREEN_LOOKS: EffectLook[] = [
  { name: 'Phone Off Tube', values: { screenBar: 0.6, screenPump: 0.4, screenVignette: 0.5 } },
  { name: 'Slow Roll', values: { screenBar: 0.8, screenPump: 0.1, screenVignette: 0.3 } },
  { name: 'Hunting Exposure', values: { screenBar: 0.2, screenPump: 0.9, screenVignette: 0.4 } },
  { name: 'Dim Room', values: { screenBar: 0.3, screenPump: 0.3, screenVignette: 0.9 } },
];

export const HUNT_LOOKS: EffectLook[] = [
  { name: 'Lazy Lens', values: { huntBlur: 0.4, huntPace: 0.2 } },
  { name: 'Cheap Phone', values: { huntBlur: 0.8, huntPace: 0.6 } },
  { name: 'Barely Soft', values: { huntBlur: 0.15, huntPace: 0.4 } },
  { name: 'Lost Focus', values: { huntBlur: 1, huntPace: 0.3 } },
];

export const PIXEL_SORT_LOOKS: EffectLook[] = [
  { name: 'Fine Grass', values: { pixelSortReach: 0.8, pixelSortLength: 0.15, pixelSortDrift: 0.15 } },
  { name: 'Long Drips', values: { pixelSortReach: 0.7, pixelSortLength: 0.85, pixelSortDrift: 0.2 } },
  { name: 'Just the Edges', values: { pixelSortReach: 0.3, pixelSortLength: 0.4, pixelSortDrift: 0.3 } },
  { name: 'Full Melt', values: { pixelSortReach: 1, pixelSortLength: 1, pixelSortDrift: 0.4 } },
];

export const RAIN_LOOKS: EffectLook[] = [
  { name: 'After the Rain', values: { rainAmount: 0.5, rainFog: 0.3, rainSpeed: 0.15 } },
  { name: 'Night Drive', values: { rainAmount: 0.7, rainFog: 0.6, rainSpeed: 0.6 } },
  { name: 'Steamed Up', values: { rainAmount: 0.45, rainFog: 0.95, rainSpeed: 0.2 } },
  { name: 'Cloudburst', values: { rainAmount: 1, rainFog: 0.45, rainSpeed: 1 } },
];
