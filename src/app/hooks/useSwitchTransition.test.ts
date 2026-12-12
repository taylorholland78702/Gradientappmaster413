import { describe, it, expect } from 'vitest';
import { pushEase, pushOffsets, setSwitchTransition, getSwitchTransition, shouldWaitForKick, SNAP_MAX_WAIT_MS } from './useSwitchTransition';

describe('push transition geometry', () => {
  it('eases from 0 to 1 and is symmetric', () => {
    expect(pushEase(0)).toBe(0);
    expect(pushEase(1)).toBe(1);
    expect(pushEase(0.5)).toBeCloseTo(0.5, 6);
    expect(pushEase(-1)).toBe(0);
    expect(pushEase(2)).toBe(1);
  });
  it('starts on the old picture and ends on the new one', () => {
    for (let d = 0; d < 4; d++) {
      const a = pushOffsets(0, d, 800, 600);
      expect(a.old[0] + 0).toBeCloseTo(0, 6);
      expect(a.old[1] + 0).toBeCloseTo(0, 6);
      expect(Math.abs(a.next[0]) + Math.abs(a.next[1])).toBeGreaterThan(0);
      const b = pushOffsets(1, d, 800, 600);
      expect(b.next[0] + 0).toBeCloseTo(0, 6);
      expect(b.next[1] + 0).toBeCloseTo(0, 6);
    }
  });
  it('keeps the two pictures edge to edge (no gap, no overlap) all the way', () => {
    for (let d = 0; d < 4; d++) for (const p of [0.1, 0.4, 0.5, 0.8]) {
      const { old, next } = pushOffsets(p, d, 800, 600);
      expect(Math.abs(old[0] - next[0])).toBeCloseTo(old[1] === 0 && next[1] === 0 ? 800 : 0, 6);
      expect(Math.abs(old[1] - next[1])).toBeCloseTo(old[0] === 0 && next[0] === 0 ? 600 : 0, 6);
    }
  });
  it('cycles through four directions and wraps', () => {
    const seen = new Set([0, 1, 2, 3, 4].map(d => pushOffsets(0.5, d, 100, 100).old.join(',')));
    expect(seen.size).toBe(4);
  });
  it('keeps the chosen style and ignores junk', () => {
    expect(getSwitchTransition()).toBe('fade');
    setSwitchTransition('push');
    expect(getSwitchTransition()).toBe('push');
    setSwitchTransition('wobble' as never);
    expect(getSwitchTransition()).toBe('push');
    setSwitchTransition('fade');
  });
  it('accepts snap and only holds a shuffle for the kick when there is sound', () => {
    setSwitchTransition('snap');
    expect(getSwitchTransition()).toBe('snap');
    setSwitchTransition('fade');
    expect(shouldWaitForKick('snap', true)).toBe(true);
    expect(shouldWaitForKick('snap', false)).toBe(false);
    expect(shouldWaitForKick('fade', true)).toBe(false);
    expect(shouldWaitForKick('push', true)).toBe(false);
    expect(SNAP_MAX_WAIT_MS).toBeGreaterThan(0);
  });
});

import { growRadius } from './useSwitchTransition';
describe('grow transition geometry', () => {
  it('starts as a point, ends past the corners, and never shrinks', () => {
    expect(growRadius(0, 800, 600)).toBe(0);
    expect(growRadius(1, 800, 600)).toBeGreaterThan(500);
    let prev = -1;
    for (let p = 0; p <= 1; p += 0.05) { const r = growRadius(p, 800, 600); expect(r).toBeGreaterThanOrEqual(prev); prev = r; }
  });
  it('is remembered like the other styles', () => {
    setSwitchTransition('grow');
    expect(getSwitchTransition()).toBe('grow');
    setSwitchTransition('fade');
  });
});
