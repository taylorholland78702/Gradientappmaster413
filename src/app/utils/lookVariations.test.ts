import { describe, it, expect } from 'vitest';
import { lookVariations, VARIATION_COUNT, canVary } from './lookVariations';
import { partsOf, RECOLORING_EFFECTS, type LookPart } from './shuffleHolds';
import { SHARE_DEFAULTS_V1 } from '../constants/shareDefaults';
import { SNAPSHOT_LIMITS } from '../constants/snapshotLimits';

const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const look = (over: object = {}): Record<string, unknown> => ({
  ...SHARE_DEFAULTS_V1, gradientType: 'smoke', activeEffects: ['bloom', 'mirror'], fieldShapes: {}, gradientAngle: 10, targetAngle: 10,
  gradientColors: [{ r: 200, g: 30, b: 40 }, { r: 20, g: 60, b: 200 }], targetColors: [{ r: 200, g: 30, b: 40 }, { r: 20, g: 60, b: 200 }], ...over,
});
const changed = (a: Record<string, unknown>, b: Record<string, unknown>) => Object.keys(b).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));

describe('more like this', () => {
  it('makes six, each different from the look and from each other', () => {
    for (const base of [look(), look({ activeEffects: [], gradientType: 'angle' }), look({ gradientType: 'voronoi', activeEffects: ['grid-effect'] })]) {
      for (let seed = 1; seed < 30; seed++) {
        const list = lookVariations(base, new Set(), seeded(seed));
        expect(list).toHaveLength(VARIATION_COUNT);
        const all = [base, ...list].map(l => JSON.stringify(l));
        const repeats = all.flatMap((l, i) => (all.indexOf(l) === i ? [] : [`${base.gradientType} ${seed}: ${all.indexOf(l)} = ${i}, ${list[i - 1].activeEffects}`]));
        expect(repeats).toEqual([]);
        for (const v of list) {
          expect(v.gradientType).toBe(base.gradientType);
          for (const k of changed(base, v)) if (SNAPSHOT_LIMITS[k]) { expect(v[k]).toBeGreaterThanOrEqual(SNAPSHOT_LIMITS[k][0]); expect(v[k]).toBeLessThanOrEqual(SNAPSHOT_LIMITS[k][1]); }
        }
      }
    }
  });
  it('leaves kept parts alone', () => {
    for (const parts of [['colors'], ['gradient'], ['effects'], ['colors', 'gradient'], ['gradient', 'effects', 'speed']] as LookPart[][]) {
      const holds = new Set(parts);
      for (let seed = 1; seed < 20; seed++) for (const v of lookVariations(look(), holds, seeded(seed))) {
        const base = look();
        for (const k of changed(base, v)) expect(partsOf(k).some(p => holds.has(p)), `${parts}: ${k}`).toBe(false);
        if (holds.has('colors')) expect((v.activeEffects as string[]).some(e => RECOLORING_EFFECTS.includes(e))).toBe(false);
      }
    }
    expect(canVary(new Set(['colors', 'gradient', 'effects'] as LookPart[]))).toBe(false);
  });
});
