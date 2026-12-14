import { describe, it, expect } from 'vitest';
import { tearBands } from './photoLooks';

describe('photo looks', () => {
  it('keeps torn bands in place within a slice of time and moves them in the next', () => {
    expect(tearBands(1.01, 0.5)).toEqual(tearBands(1.1, 0.5));
    expect(tearBands(1.01, 0.5)).not.toEqual(tearBands(1.2, 0.5));
  });
  it('tears more bands the higher the amount, all inside the picture', () => {
    expect(tearBands(2, 1).length).toBeGreaterThan(tearBands(2, 0).length);
    for (const b of tearBands(3.3, 1)) { expect(b.top).toBeGreaterThanOrEqual(0); expect(b.top).toBeLessThan(1); expect(Math.abs(b.push)).toBeLessThanOrEqual(0.3); }
  });
});

import { edgePixels, PHOTO_LOOKS } from './photoLooks';

describe('edge looks', () => {
  // A picture that is dark on the left and bright on the right, so there is one vertical edge down the middle.
  const w = 8; const h = 4;
  const grey = new Float32Array(w * h).map((_, i) => ((i % w) >= 4 ? 1 : 0));
  it('Contour draws the edge bright and leaves flat areas dark', () => {
    const out = new Uint8ClampedArray(w * h * 4);
    edgePixels(grey, w, h, 'contour', 0.6, out);
    expect(out[(1 * w + 4) * 4 + 1]).toBeGreaterThan(150);
    expect(out[(1 * w + 1) * 4 + 1]).toBeLessThan(40);
    expect(out[(1 * w + 6) * 4 + 1]).toBeLessThan(40);
  });
  it('Relief stays mid-grey on flat areas and lights an edge', () => {
    const out = new Uint8ClampedArray(w * h * 4);
    edgePixels(grey, w, h, 'relief', 0.6, out);
    expect(Math.abs(out[(1 * w + 1) * 4 + 1] - 128)).toBeLessThan(10);
    expect(out[(1 * w + 4) * 4 + 1]).not.toBe(out[(1 * w + 1) * 4 + 1]);
  });
  it('lists an even number of looks', () => { expect(PHOTO_LOOKS.length % 2).toBe(0); });
});

import { goopDrip, PHOTO_LOOKS as LOOKS } from './photoLooks';
describe('Goop and Jelly', () => {
  it('are listed, keeping the look count even', () => {
    expect(LOOKS.map(l => l.id)).toEqual(expect.arrayContaining(['goop', 'jelly']));
    expect(LOOKS.length % 2).toBe(0);
  });
  it('drip stays between 0 and 1 and differs between columns', () => {
    const v = Array.from({ length: 40 }, (_, i) => goopDrip(i, 3.3));
    expect(v.every(x => x >= 0 && x <= 1)).toBe(true);
    expect(new Set(v.map(x => x.toFixed(3))).size).toBeGreaterThan(20);
  });
});

import { echoIndex } from './photoLooks';
describe('echo wall frame choice', () => {
  const times = [0, 0.1, 0.2, 0.3, 0.4];
  it('takes the newest frame for no delay and older ones for longer delays', () => {
    expect(echoIndex(times, 0.4, 0)).toBe(4);
    expect(echoIndex(times, 0.4, 0.2)).toBe(2);
    expect(echoIndex(times, 0.4, 0.31)).toBe(0);
  });
  it('falls back to the oldest frame when the history is too short', () => { expect(echoIndex(times, 0.4, 5)).toBe(0); expect(echoIndex([], 1, 0)).toBe(0); });
});

import { mosaicDeal } from './photoLooks';
describe('mosaic deal', () => {
  it('gives every cell a different look and hands them along each round', () => {
    for (const n of [2, 3]) {
      const a = mosaicDeal(n, 0);
      expect(new Set(a).size).toBe(n * n);
      expect(mosaicDeal(n, 1)).not.toEqual(a);
    }
  });
});
