import { describe, expect, it } from 'vitest';
import { createDoubleTap, noteRestingValues, restingValue } from './restingValues';

describe('where a slider starts', () => {
  it('is the first value seen, whatever comes later', () => {
    expect(restingValue('halftoneSize')).toBeUndefined();
    noteRestingValues({ halftoneSize: 10, zoom: 'x' });
    noteRestingValues({ halftoneSize: 80 });
    expect(restingValue('halftoneSize')).toBe(10);
    expect(restingValue('zoom')).toBeUndefined();
    expect(restingValue(null)).toBeUndefined();
  });
});
describe('a double tap', () => {
  it('is two quick taps in one place, and a third starts again', () => {
    const tap = createDoubleTap();
    expect([tap(10, 10, 0), tap(12, 10, 200), tap(12, 10, 300)]).toEqual([false, true, false]);
    const far = createDoubleTap();
    expect([far(10, 10, 0), far(60, 10, 200)]).toEqual([false, false]);
    const slow = createDoubleTap();
    expect([slow(10, 10, 0), slow(10, 10, 900)]).toEqual([false, false]);
  });
});
