import { describe, expect, it } from 'vitest';
import { AREA_CHOICES, PAINT_H, PAINT_W, areaFromScores, cleanAreas, mixAreas, packPaint, scorePixels, strokePaint, unpackPaint, type EffectAreas } from './effectAreas';
import { sanitizeSnapshot } from './sanitizeSnapshot';
import { compactLook } from './shareLink';
import { blendLooks } from './blendLooks';

const row = (n: number) => new Uint8ClampedArray(Array.from({ length: n }, (_, i) => { const v = (i / (n - 1)) * 255; return [v, v, v, 255]; }).flat());
const alphas = (on: 'lights' | 'darks', reach: number) => { const out = new Uint8ClampedArray(100); areaFromScores(scorePixels(row(100), on), reach, 0.1, out); return [...out]; };

describe('where an effect lands', () => {
  it('has an even number of choices', () => expect(AREA_CHOICES.length % 2).toBe(0));

  it('takes about the asked share of the picture, from the asked end', () => {
    const lights = alphas('lights', 0.3), darks = alphas('darks', 0.3);
    expect(lights.filter(a => a > 250).length).toBeGreaterThan(25);
    expect(lights.filter(a => a > 250).length).toBeLessThan(35);
    expect([lights[99], lights[0], darks[0], darks[99]]).toEqual([255, 0, 255, 0]);
    expect(alphas('lights', 1).every(a => a === 255)).toBe(true);
  });

  it('takes a flat picture whole instead of disappearing', () => {
    const out = new Uint8ClampedArray(10);
    areaFromScores(new Float32Array(10).fill(0.4), 0.2, 0.1, out);
    expect([...out]).toEqual(Array(10).fill(255));
  });

  it('finds the parts closest to a color, shaded ones included', () => {
    const px = new Uint8ClampedArray([220, 40, 40, 255, 120, 20, 20, 255, 40, 60, 220, 255]);
    const [red, darkRed, blue] = scorePixels(px, 'color', { r: 230, g: 40, b: 40 });
    expect(red).toBeGreaterThan(darkRed);
    expect(darkRed).toBeGreaterThan(blue);
  });

  it('packs a painting and gets it back', () => {
    const cells = new Uint8Array(PAINT_W * PAINT_H);
    strokePaint(cells, { x: 0.2, y: 0.5 }, { x: 0.8, y: 0.5 }, 0.1, 1.6, true);
    const at = (x: number, y: number) => cells[Math.floor(y * PAINT_H) * PAINT_W + Math.floor(x * PAINT_W)];
    expect([at(0.5, 0.5), at(0.5, 0.1), at(0.21, 0.5)]).toEqual([1, 0, 1]);
    expect(unpackPaint(packPaint(cells))).toEqual(cells);
    strokePaint(cells, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, 2, 1.6, false);
    expect(cells.some(Boolean)).toBe(false);
  });

  it('survives a share link and drops anything unusable', () => {
    const paint = packPaint(new Uint8Array(PAINT_W * PAINT_H).fill(1));
    const effectAreas: EffectAreas = { mirror: { on: 'painted', reach: 0.4, paint }, bloom: { on: 'color', reach: 0.3, color: 2 } };
    const small = compactLook({ gradientType: 'smoke', activeEffects: ['mirror', 'bloom'], effectAreas });
    expect(sanitizeSnapshot(small)).toMatchObject({ effectAreas });
    expect(compactLook({ gradientType: 'smoke', activeEffects: [], effectAreas: {} })).not.toHaveProperty('effectAreas');
    const known = (id: string) => id !== 'nope';
    expect(cleanAreas({ nope: { on: 'lights', reach: 1 }, a: { on: 'moon' }, b: { on: 'painted', paint: '<x>' }, c: { on: 'lights', reach: 9 }, d: null }, known)).toEqual({ c: { on: 'lights', reach: 1 } });
    expect(cleanAreas('x', known)).toEqual({});
  });

  it('keeps each look\'s areas in a mix', () => {
    const lights = { on: 'lights' as const, reach: 0.5 }, darks = { on: 'darks' as const, reach: 0.5 };
    const near = { activeEffects: ['mirror', 'bloom'], effectAreas: { mirror: lights } }, far = { activeEffects: ['bloom', 'grain'], effectAreas: { bloom: darks, grain: darks } };
    expect(mixAreas(near, far)).toEqual({ mirror: lights, grain: darks });
    const a = { gradientType: 'smoke', activeEffects: ['mirror'], effectAreas: { mirror: lights } }, b = { gradientType: 'smoke', activeEffects: [] };
    expect(blendLooks(a, b, 1, {}).effectAreas).toEqual({});
    expect(blendLooks(a, b, 0, {}).effectAreas).toEqual({ mirror: lights });
  });
});
