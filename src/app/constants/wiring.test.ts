import { describe, it, expect } from 'vitest';
import { ALL_EFFECTS, RETIRED_EFFECTS, AUDIO_EFFECTS, EFFECT_IDS } from './effectRegistry';
import { FULL_GRADIENT_TYPES, FEELING_LUCKY_GRADIENT_TYPES, AUDIO_GRADIENTS, GRADIENT_DISPLAY_NAMES } from './gradientEffects';
import { GRADIENT_LOOKS } from './gradientLooks';
import { SHARE_DEFAULTS_V1 } from './shareDefaults';
import { SNAPSHOT_LIMITS } from './snapshotLimits';
import { MODULATABLE_PARAMS } from './modulatableParams';
import { gradientKind } from './shuffleTaste';
import { GRADIENT_MOD_CATEGORY } from './gradientModCategories';
import lookNames from '../../../api/_lookNames.json';

// Everything added to the app for Shuffle, saved presets and share links, checked in one place so a new effect or
// gradient cannot quietly miss one of them.
const NEW_EFFECT_PARAMS: Record<string, string[]> = {
  stipple: ['stippleSize', 'stippleDensity'],
  'focushunt': ['huntBlur', 'huntPace'],
  'screenshot': ['screenBar', 'screenPump', 'screenVignette'],
  'pixelsort': ['pixelSortReach', 'pixelSortLength', 'pixelSortDrift'],
  'rainwindow': ['rainAmount', 'rainFog', 'rainSpeed'],
  'signalloss': ['lossSlip', 'lossStatic'],
  'pedal': ['pedalBias', 'pedalGain', 'pedalFeedback'],
  'frostglass': ['frostBlur', 'frostAmount'],
  'backdrop': ['backdropTheme', 'backdropAmount'],
  'layersplit': ['splitStyle', 'splitSize', 'splitOpacity'],
  'layer': ['layerStyle', 'layerOpacity'],
  'row-slide': ['rowSlideCount', 'rowSlideSpeed', 'rowSlideStagger'],
  'tile-wall': ['tileWallGrid', 'tileWallGap', 'tileWallSpread'],
  'glass-lens': ['glassLensSize', 'glassLensPower', 'glassLensDrift'],
  'track': ['trackThreshold', 'trackCount', 'trackSize'],
  'shatter': ['shatterCells', 'shatterScatter', 'shatterPace'],
  'droste': ['drosteShrink', 'drosteTwist', 'drosteSpeed'],
  'checker-warp': ['checkerSize', 'checkerWarp'],
  'point-bloom': ['pointBloomSize', 'pointBloomGlow'],
  'slats': ['slatsCount', 'slatsShift'],
  'vanish': ['vanishDepth', 'vanishScroll'],
  'floor': ['floorHorizon', 'floorFade'],
  'thin-film': ['thinFilmStrength', 'thinFilmScale'],
  'heat-halo': ['heatHaloSize', 'heatHaloGlow'],
  annotate: ['annotateCount', 'annotateSize'],
  beads: ['beadsSize', 'beadsGloss'],
  'quad-mosaic': ['quadSize', 'quadDetail'],
  smear: ['smearLength', 'smearDistance', 'smearAngle'],
  engrave: ['engraveSpacing', 'engraveAngle', 'engraveFloor'],
};
const NEW_GRADIENTS = ['model3d', 'pointcloud', 'metalblobs', 'metalsea', 'fractalbulb', 'fractalhalls', 'smokecolumn', 'smokeburst', 'crystalcluster', 'crystalcave', 'cloudsunrise', 'cloudstorm', 'shells', 'linefield', 'globedots', 'globewire', 'globecheck', 'orb', 'automata', 'growth', 'growthink', 'discs', 'planet', 'wires', 'isoblocks', 'colony', 'sprouts', 'globemirror', 'meshweave', 'glassdrops', 'prismfold', 'curtainrain', 'dotrings', 'orbits', 'urchin', 'flowlines', 'globecraters', 'globecontour', 'pearlblob', 'squircles', 'softcells', 'lozenges', 'scales', 'paperwires', 'pastelmaze', 'metasplit', 'strata', 'ripples', 'shards', 'lenses', 'bubbles', 'discoballs', 'chains', 'gradstripes', 'specbars', 'specscope', 'specring', 'rosecurves', 'dotmandala', 'slice', 'beams', 'particlering', 'inkplume', 'inkblots', 'satin', 'cloth', 'glassblob', 'bubblering', 'crumple', 'beadcorridor', 'skyline', 'blinds', 'terrace', 'frost', 'glassbricks', 'gyro', 'hextunnel', 'bokehhex', 'bokehring', 'bokehclear', 'ptsphere', 'pttorus', 'orbitgrid', 'arccells', 'glyphfield', 'glyphtiles', 'ptvase', 'dotdissolve', 'fibsphere', 'armillary', 'washes', 'colorblocks', 'starfield', 'constellation', 'warpgrid', 'petaltiles', 'tullecurtain', 'crossstitch', 'splitrings', 'halfmoons', 'overlaprosette', 'sawswirl', 'breathingorb', 'orbfield', 'echostack', 'overlapdots', 'shearquad', 'fanfold', 'brushbloom', 'beadspokes', 'linemaze', 'isogrid', 'softbarrel', 'gzhelbrush', 'capsulestack', 'litcaps', 'epicycle', 'phyllo', 'wirereveal', 'facetdrift', 'lightrails', 'prismspokes', 'contentcorridor', 'contentdrum', 'oilcells', 'liquidlight', 'wake', 'dandelion', 'parasite', 'anemone'];

describe('wiring of newer effects', () => {
  for (const [id, params] of Object.entries(NEW_EFFECT_PARAMS)) {
    it(`${id} is in Shuffle's pool, share links, limits and audio binding`, () => {
      expect((ALL_EFFECTS as string[]).includes(id)).toBe(!(RETIRED_EFFECTS as string[]).includes(id));
      expect((lookNames as unknown as { effects: Record<string, string> }).effects[id], `look name for ${id}`).toBeTruthy();
      for (const key of params) {
        expect(key in SHARE_DEFAULTS_V1, `${key} default`).toBe(true);
        expect(SNAPSHOT_LIMITS[key], `${key} limit`).toBeTruthy();
        expect(MODULATABLE_PARAMS.some(p => p.key === key), `${key} modulatable`).toBe(true);
      }
    });
  }
});

describe('wiring of the Impasto Bevel mode', () => {
  it('its settings are in share links, limits and audio binding', () => {
    expect('impastoMode' in SHARE_DEFAULTS_V1).toBe(true);
    expect('impastoFringe' in SHARE_DEFAULTS_V1).toBe(true);
    expect(SNAPSHOT_LIMITS.impastoFringe).toBeTruthy();
    expect(MODULATABLE_PARAMS.some(p => p.key === 'impastoFringe')).toBe(true);
  });
});

describe('wiring of Caption', () => {
  it('is an effect Shuffle never picks, and its settings are saved and shared', () => {
    expect(EFFECT_IDS as string[]).toContain('caption');
    expect(ALL_EFFECTS as string[]).not.toContain('caption');
    expect(AUDIO_EFFECTS as string[]).not.toContain('caption');
    for (const key of ['captionText', 'captionSize', 'captionPosition', 'captionSpacing', 'captionOpacity']) expect(key in SHARE_DEFAULTS_V1, `${key} default`).toBe(true);
    for (const key of ['captionSize', 'captionSpacing', 'captionOpacity']) {
      expect(SNAPSHOT_LIMITS[key], `${key} limit`).toBeTruthy();
      expect(MODULATABLE_PARAMS.some(p => p.key === key), `${key} modulatable`).toBe(true);
    }
  });
});

describe('wiring of the Bloom Streak mode', () => {
  it('its settings are in share links, limits and audio binding, and the old Streak id is not an effect', () => {
    expect(ALL_EFFECTS as string[]).not.toContain('streak');
    expect('bloomMode' in SHARE_DEFAULTS_V1).toBe(true);
    for (const key of ['streakAmount', 'streakLength', 'streakThreshold', 'streakTint', 'streakAngle']) {
      expect(key in SHARE_DEFAULTS_V1, `${key} default`).toBe(true);
      expect(SNAPSHOT_LIMITS[key], `${key} limit`).toBeTruthy();
      expect(MODULATABLE_PARAMS.some(p => p.key === key), `${key} modulatable`).toBe(true);
    }
  });
});

describe('wiring of the Glitch Tear mode', () => {
  it('its settings are in share links, limits and audio binding, and the old Scan Tear id is not an effect', () => {
    expect(ALL_EFFECTS as string[]).not.toContain('scan-tear');
    for (const key of ['scanTearPeriod', 'scanTearAmount', 'scanTearBand']) {
      expect(key in SHARE_DEFAULTS_V1, `${key} default`).toBe(true);
      expect(SNAPSHOT_LIMITS[key], `${key} limit`).toBeTruthy();
      expect(MODULATABLE_PARAMS.some(p => p.key === key), `${key} modulatable`).toBe(true);
    }
  });
});

describe('wiring of newer gradients', () => {
  for (const id of NEW_GRADIENTS) {
    it(`${id} is pickable, named, shuffled, has looks and a kind`, () => {
      expect(FULL_GRADIENT_TYPES as string[]).toContain(id);
      expect(FEELING_LUCKY_GRADIENT_TYPES as string[]).toContain(id);
      expect(GRADIENT_DISPLAY_NAMES[id as keyof typeof GRADIENT_DISPLAY_NAMES]).toBeTruthy();
      expect((GRADIENT_LOOKS[id as keyof typeof GRADIENT_LOOKS] ?? []).length, `looks for ${id}`).toBeGreaterThanOrEqual(3);
      expect(['dark-ground', 'smooth', 'pattern', 'particles']).toContain(gradientKind(id));
    });
  }
  it('full-frame gradients are not filed as dark-ground', () => {
    for (const id of ['discs', 'growthink', 'colony', 'meshweave', 'glassdrops', 'prismfold', 'pearlblob', 'squircles', 'softcells', 'lozenges', 'scales', 'paperwires', 'pastelmaze', 'strata', 'shards', 'lenses', 'chains', 'gradstripes']) expect(gradientKind(id)).toBe('smooth');
    for (const id of ['automata', 'isoblocks', 'sprouts', 'flowlines']) expect(gradientKind(id)).toBe('pattern');
    // The gradients added from the motion reels, posters and pottery patterns: flat hard-edged shapes are patterns, a lone glowing orb
    // is a shape on a dark ground, and the sheer net curtain is a soft field. They must not fall through to the default by accident.
    for (const id of ['warpgrid', 'petaltiles', 'crossstitch', 'splitrings', 'halfmoons', 'overlaprosette', 'sawswirl', 'orbfield', 'echostack', 'overlapdots', 'shearquad', 'fanfold', 'brushbloom', 'beadspokes', 'linemaze', 'isogrid']) expect(gradientKind(id)).toBe('pattern');
    expect(gradientKind('breathingorb')).toBe('dark-ground');
    for (const id of ['lightrails', 'prismspokes']) expect(gradientKind(id)).toBe('dark-ground');
    for (const id of ['epicycle', 'phyllo']) expect(gradientKind(id)).toBe('dark-ground');
    expect(gradientKind('tullecurtain')).toBe('smooth');
    for (const id of ['softbarrel']) expect(gradientKind(id)).toBe('smooth');
  });
  it('every gradient added from the reels, posters and patterns is in Shuffle, the audio pool and the modulation map', () => {
    for (const id of ['warpgrid', 'petaltiles', 'tullecurtain', 'crossstitch', 'splitrings', 'halfmoons', 'overlaprosette', 'sawswirl', 'breathingorb', 'orbfield', 'echostack', 'overlapdots', 'shearquad', 'fanfold', 'brushbloom', 'beadspokes', 'linemaze', 'isogrid', 'gzhelbrush', 'softbarrel', 'capsulestack', 'litcaps', 'epicycle', 'phyllo', 'wirereveal', 'facetdrift', 'lightrails', 'prismspokes', 'contentcorridor', 'contentdrum']) {
      expect(FULL_GRADIENT_TYPES).toContain(id);
      expect(FEELING_LUCKY_GRADIENT_TYPES).toContain(id);
      expect(AUDIO_GRADIENTS).toContain(id);
      expect(GRADIENT_MOD_CATEGORY[id]?.length).toBeGreaterThan(0);
      expect(MODULATABLE_PARAMS.some(p => p.category === GRADIENT_MOD_CATEGORY[id][0])).toBe(true);
    }
  });
});

describe('wiring of the Caption reveal row', () => {
  it('is saved, shared and defaults to Static', () => {
    expect(SHARE_DEFAULTS_V1.captionReveal).toBe('static');
  });
});

describe('wiring of the Stipple Sparks mode', () => {
  it('defaults to Dust so existing links are unchanged', () => {
    expect(SHARE_DEFAULTS_V1.stippleMode).toBe('dust');
  });
});
