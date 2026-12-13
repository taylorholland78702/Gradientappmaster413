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
