import { afterEach, describe, expect, it } from 'vitest';
import { BLEND_BARS, BLEND_SECONDS, blendLive, forgetLookBlend, getLookBlend, liveAmount, liveWeight, setLookBlend, swing, turnsAt } from './lookBlend';
import { blendLooks, blendWeights, type BlendGradient } from './blendLooks';

const side = (id: string) => ({ id, name: id, data: {} });
describe('a blend that moves by itself', () => {
  afterEach(() => forgetLookBlend());
  it('goes there and back, starting from where the slider is', () => {
    expect([0, 0.25, 0.5, 1].map(t => +swing(t).toFixed(3))).toEqual([0, 0.5, 1, 0]);
    for (const a of [0, 0.3, 0.8, 1]) expect(swing(turnsAt(a))).toBeCloseTo(a);
    expect([BLEND_SECONDS.length % 2, BLEND_BARS.length % 2]).toEqual([0, 0]);
  });
  it('draws the fade between two updates, whichever look is in front', () => {
    const a = { gradientType: 'smoke', activeEffects: ['bloom'] }, b = { gradientType: 'voronoi', activeEffects: ['grain'] };
    const early = blendLooks(a, b, 0.4, {}).blendGradient as BlendGradient, late = blendLooks(a, b, 0.6, {}).blendGradient as BlendGradient;
    setLookBlend({ from: side('a'), to: side('b'), moving: true });
    Object.assign(blendLive, { on: true, t: 0.55, weights: blendWeights(a, b, 0.55) });
    expect(liveAmount(early)).toBeCloseTo(0.55);  // still showing the look from before the middle: more than half of the one behind
    expect(liveAmount(late)).toBeCloseTo(0.45);
    expect(liveWeight({}, 'grain')).toBeCloseTo(0.55);
    setLookBlend({ moving: false });
    expect([liveAmount(early), liveWeight({ grain: 0.4 }, 'grain')]).toEqual([0.4, 0.4]);
  });
  it('stops when another look takes over, and remembers the pace', () => {
    setLookBlend({ from: side('a'), to: side('b'), moving: true, pace: 'bars', bars: 8 });
    blendLive.on = true;
    forgetLookBlend();
    expect(blendLive.on).toBe(false);
    expect(getLookBlend()).toMatchObject({ from: null, moving: false, pace: 'bars', bars: 8 });
  });
});
