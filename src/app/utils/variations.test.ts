import { describe, it, expect } from 'vitest';
import { makeVariations, relevantParams } from './variations';
import type { Snapshot } from '../hooks/snapshotTypes';

const base = {
  gradientType: 'glassblob', activeEffects: [], fieldScale: 1, fieldSpeed: 1,
  gradientColors: [{ r: 10, g: 20, b: 60 }, { r: 120, g: 160, b: 240 }, { r: 240, g: 240, b: 255 }],
  targetColors: [{ r: 10, g: 20, b: 60 }, { r: 120, g: 160, b: 240 }, { r: 240, g: 240, b: 255 }],
} as unknown as Snapshot;
const seeded = () => { let s = 11; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

describe('variations', () => {
  it('makes eight named neighbours and leaves the current look alone', () => {
    const copy = JSON.stringify(base);
    const v = makeVariations(base, 0.5, seeded());
    expect(v.length).toBe(8);
    expect(new Set(v.map(x => x.label)).size).toBe(8);
    expect(JSON.stringify(base)).toBe(copy);
  });

  it('cooler and warmer turn the hue in opposite directions, darker lowers lightness', () => {
    const v = Object.fromEntries(makeVariations(base, 0.5, seeded()).map(x => [x.label, x.snapshot]));
    expect(v.cooler.gradientColors![1]).not.toEqual(v.warmer.gradientColors![1]);
    const lum = (c: { r: number; g: number; b: number }) => c.r + c.g + c.b;
    expect(lum(v.darker.gradientColors![1])).toBeLessThan(lum(base.gradientColors![1]));
    expect(lum(v.lighter.gradientColors![1])).toBeGreaterThan(lum(base.gradientColors![1]));
  });

  it('keeps every slider inside its range and a larger strength moves things further', () => {
    const range = relevantParams(base);
    expect(range.length).toBeGreaterThan(0);
    for (const x of makeVariations(base, 1, seeded())) for (const { key, min, max } of range) {
      const val = x.snapshot[key] as number;
      expect(val).toBeGreaterThanOrEqual(min); expect(val).toBeLessThanOrEqual(max);
    }
    const dist = (st: number) => { const t = Object.fromEntries(makeVariations(base, st, seeded()).map(x => [x.label, x.snapshot])).busier; return Math.abs((t.fieldScale as number) - 1); };
    expect(dist(1)).toBeGreaterThan(dist(0.2));
  });

  it('adds an effect that is not already on', () => {
    const withEffect = makeVariations({ ...base, activeEffects: ['bloom', 'vignette', 'grain', 'chromatic', 'gloss'] } as Snapshot, 0.5, seeded());
    const added = withEffect.find(x => x.label.startsWith('+ '))!;
    expect(added.snapshot.activeEffects).toContain('thin-film');
  });

  it('makes as many neighbours as asked for, each with its own label', () => {
    for (const n of [3, 8, 14, 24]) {
      const v = makeVariations(base, 0.5, seeded(), n);
      expect(v.length).toBe(n);
      expect(new Set(v.map(x => x.label)).size).toBe(n);
    }
  });
});
