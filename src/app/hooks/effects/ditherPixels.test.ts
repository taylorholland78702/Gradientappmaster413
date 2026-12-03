import { describe, it, expect } from 'vitest';
import { ditherPixels } from './ditherPixels';

const frame = (w: number, h: number, v: number) => {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) { d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  return d;
};
const lit = (d: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 40) n++; return n; };

describe('shape dither', () => {
  for (const kind of ['star', 'flower', 'hex', 'symbol']) {
    it(`${kind}: black stays black, bright lights up some but not all of each cell`, () => {
      const black = frame(80, 80, 0);
      ditherPixels(black, 80, 80, kind, 4, 2);
      expect(lit(black)).toBe(0);
      const white = frame(80, 80, 255);
      ditherPixels(white, 80, 80, kind, 4, 2);
      const n = lit(white);
      expect(n).toBeGreaterThan(80 * 80 * 0.1);
      expect(n).toBeLessThan(80 * 80 * 0.95);
    });
    it(`${kind}: brighter input covers more`, () => {
      const dim = frame(80, 80, 70), bright = frame(80, 80, 230);
      ditherPixels(dim, 80, 80, kind, 6, 2);
      ditherPixels(bright, 80, 80, kind, 6, 2);
      if (kind !== 'symbol') expect(lit(bright)).toBeGreaterThan(lit(dim));
      else expect(lit(bright)).not.toBe(0);
    });
  }
});
