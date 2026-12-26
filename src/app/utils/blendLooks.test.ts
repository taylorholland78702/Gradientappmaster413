import { describe, it, expect } from 'vitest';
import { blendLooks, type BlendGradient } from './blendLooks';
import { sanitizeSnapshot } from './sanitizeSnapshot';
import { compactLook } from './shareLink';
import { SHARE_DEFAULTS_V1 } from '../constants/shareDefaults';

const c = (r: number, g: number, b: number) => ({ r, g, b });
const look = (over: object): Record<string, unknown> => ({ ...SHARE_DEFAULTS_V1, fieldShapes: {}, paletteStops: [], gradientAngle: 0, targetAngle: 0, resolutionMultiplier: 1, ...over });
const colors = (...list: ReturnType<typeof c>[]) => ({ gradientColors: list, targetColors: list });
const a = look({ gradientType: 'smoke', activeEffects: ['bloom', 'mirror'], bloomRadius: 10, fieldScale: 1, targetAngle: 350, gradientAngle: 350, structuralSeed: 5, fieldShapes: { smoke: [1, 2] }, ...colors(c(0, 0, 0), c(100, 0, 0)) });
const b = look({ gradientType: 'voronoi', activeEffects: ['grain', 'bloom'], bloomRadius: 30, voronoiCellCount: 40, targetAngle: 10, gradientAngle: 10, structuralSeed: 9, ...colors(c(200, 0, 0), c(0, 0, 0), c(0, 0, 200)) });
const at = (t: number, x = a, y = b) => blendLooks(x, y, t, {});

describe('blending two looks', () => {
  it('is exactly one look at each end', () => {
    for (const [t, l] of [[0, a], [1, b]] as const) {
      const m = at(t);
      for (const k of ['gradientType', 'activeEffects', 'bloomRadius', 'gradientColors', 'fieldShapes', 'targetAngle', 'structuralSeed']) expect(m[k], k).toEqual(l[k]);
      expect(m.blendGradient).toBeNull();
      expect(m.blendEffects).toEqual({});
    }
  });
  it('moves shared settings and colors, and fades what only one look has', () => {
    const m = at(0.25);
    expect(m.gradientType).toBe('smoke');
    expect(m.blendGradient).toMatchObject({ over: 'smoke', type: 'voronoi', amount: 0.25, params: { structuralSeed: 9 } });
    expect(m).toMatchObject({ bloomRadius: 15, voronoiCellCount: 40, targetAngle: 355, structuralSeed: 5 });
    expect(m.activeEffects).toEqual(['grain', 'bloom', 'mirror']);
    expect(m.blendEffects).toEqual({ grain: 0.25, mirror: 0.75 });
    expect(m.gradientColors).toHaveLength(3);
    expect((m.gradientColors as { r: number }[])[0].r).toBe(50);
  });
  it('is the same picture on both sides of the middle', () => {
    const l = at(0.4999), r = at(0.5001);
    expect([(l.blendGradient as BlendGradient).type, r.gradientType]).toEqual(['voronoi', 'voronoi']);
    expect((l.blendGradient as BlendGradient).amount + (r.blendGradient as BlendGradient).amount).toBeCloseTo(1, 2);
    // Whichever gradient is in front, each is drawn with its own arrangement and shape.
    expect([(l.blendGradient as BlendGradient).params.structuralSeed, r.structuralSeed]).toEqual([9, 9]);
    expect((r.blendGradient as BlendGradient).params).toMatchObject({ structuralSeed: 5, fieldShapeA: 1, fieldShapeB: 2 });
    expect(l.activeEffects).toEqual(r.activeEffects);
  });
  it('fades a different arrangement of the same shader gradient, and nothing extra when they match', () => {
    const twin = { ...a, structuralSeed: 77 };
    expect(at(0.3, a, twin).blendGradient).toMatchObject({ over: 'smoke', type: 'smoke', params: { structuralSeed: 77 } });
    expect(at(0.3, a, { ...a, fieldScale: 2 })).toMatchObject({ blendGradient: null, fieldScale: 1.3 });
  });
  it('leaves clocks and listening as they are', () => {
    expect(blendLooks({ ...a, noiseAnimTime: 1, isAudioEnabled: true }, b, 0.5, { noiseAnimTime: 42, isAudioEnabled: false })).toMatchObject({ noiseAnimTime: 42, isAudioEnabled: false });
  });
  it('survives a link, which carries the second gradient’s settings', () => {
    const m = at(0.25);
    const small = compactLook(m);
    expect(small).toMatchObject({ blendGradient: { type: 'voronoi' }, blendEffects: { grain: 0.25, mirror: 0.75 }, voronoiCellCount: 40 });
    expect(sanitizeSnapshot(small)).toMatchObject({ blendGradient: small.blendGradient, blendEffects: small.blendEffects });
    expect('blendGradient' in compactLook(a)).toBe(false);
  });
  it('drops anything unexpected from outside', () => {
    const bad = sanitizeSnapshot({ gradientType: 'smoke', blendGradient: { over: 'smoke', type: 'voronoi', amount: 9, params: { ctx: 'x', structuralSeed: 'no', activeEffects: 'x', fieldShapeA: 2 } }, blendEffects: { bloom: -4, nope: 0.5, grain: 'x' } });
    expect(bad).toMatchObject({ blendGradient: { over: 'smoke', type: 'voronoi', amount: 1, params: { fieldShapeA: 2 } }, blendEffects: { bloom: 0 } });
    expect(sanitizeSnapshot({ blendGradient: { type: 'zzz', over: 'smoke', amount: 0.5 } }).blendGradient).toBeNull();
  });
});
