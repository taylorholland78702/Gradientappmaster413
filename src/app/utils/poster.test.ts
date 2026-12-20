import { describe, it, expect } from 'vitest';
import { wrapLines, POSTER_SHAPES, POSTER_LAYOUTS, POSTER_TYPES } from './poster';
import { sanitizePoster } from '../hooks/usePoster';

const measure = (s: string) => s.length * 10;
describe('poster mode', () => {
  it('wraps at spaces and keeps a long word whole', () => {
    expect(wrapLines('one two three four', 90, measure)).toEqual(['one two', 'three', 'four']);
    expect(wrapLines('extraordinarily', 50, measure)).toEqual(['extraordinarily']);
    expect(wrapLines('a\nb', 500, measure)).toEqual(['a', 'b']);
  });
  it('offers even option lists at print sizes with even pixel dimensions', () => {
    for (const l of [POSTER_SHAPES, POSTER_LAYOUTS, POSTER_TYPES]) expect(l.length % 2).toBe(0);
    for (const s of POSTER_SHAPES) { expect(s.w % 2).toBe(0); expect(s.h % 2).toBe(0); expect(Math.min(s.w, s.h)).toBeGreaterThanOrEqual(2160); }
  });
  it('cleans stored settings', () => {
    expect(sanitizePoster(null).layout).toBe('bottom');
    expect(sanitizePoster({ layout: 'nope', type: 'serif', shape: 'wide', headline: 5 })).toMatchObject({ layout: 'bottom', type: 'serif', shape: 'wide', headline: 'WĀV' });
    expect(sanitizePoster({ headline: 'x'.repeat(500) }).headline).toHaveLength(80);
  });
});
