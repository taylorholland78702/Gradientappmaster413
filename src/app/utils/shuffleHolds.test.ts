import { describe, it, expect, afterEach } from 'vitest';
import { getHolds, holdsLabel, isSamePart, keepParts, LOOK_PARTS, onlyPart, partsOf, RECOLORING_EFFECTS, setHold, type LookPart } from './shuffleHolds';
import { EFFECT_IDS } from '../constants/effectRegistry';
import { SHARE_DEFAULTS_V1 } from '../constants/shareDefaults';

const hold = (...p: LookPart[]) => new Set(p);
const a = { gradientType: 'grid', gridRows: 5, targetAngle: 10, gradientColors: [1], paletteMode: 'a', activeEffects: ['bloom'], bloomRadius: 3, bassMin: 1, audioBindings: [{ param: 'bloomRadius' }, { param: 'smokeScale' }] };
const b = { gradientType: 'angle', gridRows: 9, targetAngle: 90, gradientColors: [2], paletteMode: 'b', activeEffects: ['duotone', 'mirror'], bloomRadius: 30, bassMin: 2, audioBindings: [{ param: 'mirrorTileCount' }, { param: 'fieldScale' }] };

describe('keep while shuffling', () => {
  afterEach(() => { for (const p of LOOK_PARTS) setHold(p.id, false); });
  it('offers an even number of parts and never keeps them all', () => {
    expect(LOOK_PARTS.length % 2).toBe(0);
    for (const p of LOOK_PARTS) setHold(p.id, true);
    expect(getHolds().size).toBe(LOOK_PARTS.length - 1);
    expect(holdsLabel(getHolds())).toBe('Colors, Gradient and Effects');
  });
  it('puts back only the kept part', () => {
    expect(keepParts(a, b, hold())).toBe(b);
    expect(keepParts(a, b, hold('gradient'))).toMatchObject({ gradientType: 'grid', gridRows: 5, targetAngle: 10, gradientColors: [2], activeEffects: ['duotone', 'mirror'], bassMin: 2 });
    expect(keepParts(a, b, hold('effects'))).toMatchObject({ gradientType: 'angle', targetAngle: 90, gradientColors: [2], activeEffects: ['bloom'], bloomRadius: 3 });
    expect(b.activeEffects).toEqual(['duotone', 'mirror']);
  });
  it('keeps colors true: effects that recolor are left out, unless the effects are kept too', () => {
    expect(keepParts(a, b, hold('colors'))).toMatchObject({ gradientColors: [1], paletteMode: 'a', activeEffects: ['mirror'], gradientType: 'angle' });
    expect(keepParts(b, a, hold('colors', 'effects')).activeEffects).toEqual(['duotone', 'mirror']);
    for (const e of RECOLORING_EFFECTS) expect(EFFECT_IDS).toContain(e);
  });
  it('keeps a sound reaction with the setting it drives', () => {
    expect(keepParts(a, b, hold('effects')).audioBindings.map(x => x.param)).toEqual(['bloomRadius', 'fieldScale']);
    expect(keepParts(a, b, hold('gradient')).audioBindings.map(x => x.param)).toEqual(['smokeScale', 'mirrorTileCount']);
  });
  it('shuffles one part and leaves the rest, sound included', () => {
    const sound = { bassMin: 1, audioBindings: a.audioBindings };
    // Palette mapping's controls are in the Gradient panel, but locked colors keep it.
    expect(onlyPart(a, b, 'gradient')).toEqual({ ...a, gradientType: 'angle', targetAngle: 90, gridRows: 9, paletteMode: 'b' });
    expect(onlyPart(a, b, 'gradient', hold('colors')).paletteMode).toBe('a');
    // gridRows is shared: it stays while the other part is using it.
    expect(onlyPart({ ...a, activeEffects: ['grid-effect'] }, b, 'gradient').gridRows).toBe(5);
    expect(onlyPart({ ...a, gradientType: 'angle' }, b, 'effects').gridRows).toBe(9);
    expect(onlyPart(a, b, 'effects')).toEqual({ ...a, activeEffects: ['duotone', 'mirror'], bloomRadius: 30 });
    expect(onlyPart(a, b, 'effects', hold('colors')).activeEffects).toEqual(['mirror']);
    expect(onlyPart(a, b, 'effects')).toMatchObject(sound);
    expect(onlyPart({ ...a, noiseAnimTime: 1 }, { ...b, noiseAnimTime: 2 }, 'gradient').noiseAnimTime).toBe(2);
  });
  it('sees a roll that changed nothing', () => {
    expect(isSamePart(a, { ...a, gridRows: 2 }, 'gradient')).toBe(true);
    expect(isSamePart(a, b, 'gradient')).toBe(false);
    expect(isSamePart({ activeEffects: ['x', 'y'] }, { activeEffects: ['y', 'x'] }, 'effects')).toBe(true);
    expect(isSamePart(a, { activeEffects: [] }, 'effects')).toBe(true);
    expect(isSamePart(a, b, 'effects')).toBe(false);
  });
  it('knows whose each setting is', () => {
    expect(partsOf('gridRows')).toEqual(['gradient', 'effects']);
    expect(partsOf('vignetteMode')).toEqual(['effects']);
    expect(partsOf('invertAmount')).toEqual(['effects']);
    expect(partsOf('fieldShapes')).toEqual(['gradient']);
    expect(partsOf('noiseAnimTime')).toEqual([]);
    // Nothing that belongs to an effect by name falls through to the gradient.
    const stray = Object.keys(SHARE_DEFAULTS_V1).filter(k => partsOf(k).includes('gradient') && EFFECT_IDS.some(e => e.length > 4 && k.toLowerCase().startsWith(e.replace(/-/g, ''))));
    expect(stray).toEqual([]);
  });
});
