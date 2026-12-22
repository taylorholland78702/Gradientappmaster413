import { describe, expect, it } from 'vitest';
import { nextSheetSize, settleSheet, sheetHeights } from './sheet';

describe('sheetHeights', () => {
  it('goes from a few sliders to nearly the whole screen', () => {
    expect(sheetHeights(664)).toEqual({ peek: 196, half: 365, full: 560 });
  });
  it('stays in order and leaves room for the artwork, the bar and the notch on every phone', () => {
    for (const [vh, top, bottom] of [[342, 0, 21], [553, 0, 0], [844, 59, 34], [932, 59, 34]]) {
      const s = sheetHeights(vh, top, bottom);
      expect(s.peek).toBeLessThanOrEqual(s.half);
      expect(s.half).toBeLessThanOrEqual(s.full);
      expect(s.full + 52 + top + bottom).toBeLessThanOrEqual(vh - 52);
    }
  });
});

describe('settleSheet', () => {
  const s = sheetHeights(664);
  it('rests at the nearest size', () => {
    expect([210, 330, 500].map(h => settleSheet(h, 0, s))).toEqual(['peek', 'half', 'full']);
  });
  it('a flick goes one size its way, however short it was', () => {
    expect(settleSheet(s.half + 40, 0.6, s)).toBe('full');
    expect(settleSheet(s.full - 40, -0.6, s)).toBe('half');
    expect(settleSheet(s.half - 40, -0.6, s)).toBe('peek');
    expect(settleSheet(s.peek - 40, -0.6, s)).toBe('closed');
    expect(settleSheet(s.full, 0.6, s)).toBe('full');
  });
  it('closes when pulled well below the smallest', () => {
    expect(settleSheet(90, 0, s)).toBe('closed');
    expect(settleSheet(150, 0, s)).toBe('peek');
  });
});

it('tapping the handle always changes the size', () => {
  expect((['peek', 'half', 'full'] as const).map(nextSheetSize)).toEqual(['half', 'full', 'half']);
});
