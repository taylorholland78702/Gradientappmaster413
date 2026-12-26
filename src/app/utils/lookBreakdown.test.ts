import { afterEach, describe, expect, it } from 'vitest';
import { BREAKDOWN_SECONDS, breakdownAt, breakdownLive, breakdownWeight, easeToStep } from './lookBreakdown';
import { VIDEO_LOOP_LENGTHS } from '../hooks/useGifLoop';

afterEach(() => { breakdownLive.on = false; breakdownLive.weights = {}; });

describe('step by step', () => {
  it('starts with the gradient alone and adds one effect per step', () => {
    // 3 effects: 5 equal parts, the finished look taking the last two.
    expect(breakdownAt(0, 3)).toMatchObject({ step: 0, weights: [0, 0, 0] });
    expect(breakdownAt(1.6 / 5, 3)).toMatchObject({ step: 1, weights: [1, 0, 0] });
    expect(breakdownAt(2.6 / 5, 3)).toMatchObject({ step: 2, weights: [1, 1, 0] });
    expect(breakdownAt(3.6 / 5, 3)).toMatchObject({ step: 3, weights: [1, 1, 1] });
    expect(breakdownAt(4.5 / 5, 3)).toMatchObject({ step: 3, weights: [1, 1, 1] });
  });

  it('never jumps, not even where the end meets the start', () => {
    let last = breakdownAt(0, 4);
    for (let i = 1; i <= 2000; i++) {
      const now = breakdownAt(i / 2000, 4);
      now.weights.forEach((w, k) => expect(Math.abs(w - last.weights[k])).toBeLessThan(0.03));
      expect(Math.abs(now.labelAlpha - last.labelAlpha)).toBeLessThan(0.06);
      last = now;
    }
  });

  it('eases to a step chosen by hand', () => {
    let w = [1, 1, 1];
    for (let i = 0; i < 60; i++) w = easeToStep(w, 1, 3, 1 / 60);
    expect(w).toEqual([1, 0, 0]);
    expect(easeToStep([], 2, 2, 10)).toEqual([1, 1]);
  });

  it('leaves the look alone when it is off, and only offers lengths a looping video has', () => {
    breakdownLive.weights = { mirror: 0 };
    expect(breakdownWeight('mirror')).toBe(1);
    breakdownLive.on = true;
    expect([breakdownWeight('mirror'), breakdownWeight('bloom')]).toEqual([0, 1]);
    for (const s of BREAKDOWN_SECONDS) expect(VIDEO_LOOP_LENGTHS).toContain(s);
    expect(BREAKDOWN_SECONDS.length % 2).toBe(0);
  });
});
