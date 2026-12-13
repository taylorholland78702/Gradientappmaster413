import { describe, it, expect } from 'vitest';
import { blendInto, loopBlendSeconds, GIF_LOOP_LENGTHS } from './useGifLoop';

describe('gif loop', () => {
  it('blends from the tail toward the head', () => {
    const tail = new Uint8ClampedArray([0, 100, 200, 255]);
    blendInto(tail, new Uint8ClampedArray([100, 100, 0, 255]), 0.5);
    expect(Array.from(tail)).toEqual([50, 100, 100, 255]);
  });
  it('keeps the blend within a third of the clip, at most a second', () => {
    expect(loopBlendSeconds(3)).toBe(1);
    expect(loopBlendSeconds(0.9)).toBeCloseTo(0.3);
  });
  it('offers an even number of lengths', () => { expect(GIF_LOOP_LENGTHS.length % 2).toBe(0); });
});
