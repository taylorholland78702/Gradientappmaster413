import { describe, expect, it } from 'vitest';
import { createColorMemory, spreadColors } from './colorDials';

const look = [{ r: 20, g: 24, b: 60 }, { r: 190, g: 60, b: 120 }, { r: 250, g: 170, b: 80 }];
const far = (c: typeof look) => Math.max(...c.map(x => x.r)) - Math.min(...c.map(x => x.r));
describe('Color and Range', () => {
  it('spread colors apart and together, within what a screen can show', () => {
    expect(spreadColors(look, 50)).toBe(look);
    expect(far(spreadColors(look, 0))).toBeCloseTo(230 * 0.3);
    for (const at of [0, 30, 70, 100]) for (const c of spreadColors(look, at)) for (const v of [c.r, c.g, c.b]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(255); }
  });
  it('keep every hue when adding contrast', () => {
    // Where each channel sits between the lowest and the highest: the same numbers are the same hue.
    const hue = (c: typeof look[0]) => { const v = [c.r, c.g, c.b], lo = Math.min(...v), hi = Math.max(...v); return v.map(x => (x - lo) / (hi - lo)); };
    spreadColors(look, 100).forEach((c, i) => hue(c).forEach((h, k) => expect(h).toBeCloseTo(hue(look[i])[k])));
  });
  it('leave bright colors most of their strength', () => {
    const strength = (c: typeof look[0]) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
    spreadColors(look, 100).forEach((c, i) => expect(strength(c)).toBeGreaterThan(strength(look[i]) * 0.85));
  });
  it('add contrast going up, and come back exactly', () => {
    const m = createColorMemory();
    const up = m.move('range', 90, look); expect(up[0].r).toBeLessThan(look[0].r); expect(m.at('range', up)).toBe(90);
    const down = m.move('range', 10, up, true); expect(far(down)).toBeLessThan(far(look));
    expect(m.move('range', 50, down, true)).toEqual(look);
  });
  it('keep each other’s place, and go back a step with undo', () => {
    const m = createColorMemory();
    const turned = m.move('color', 75, look), both = m.move('range', 20, turned);
    expect([m.at('color', both), m.at('range', both)]).toEqual([75, 20]);
    expect([m.at('color', turned), m.at('range', turned)]).toEqual([75, 50]);
    expect([m.at('color', look), m.at('range', look)]).toEqual([50, 50]);
  });
  it('start again when the colors become something else, and follow them while held', () => {
    // On the beat the colors that are showing change places, here with the slider at 20.
    const m = createColorMemory(), put = m.move('range', 20, look), other = [put[1], put[2], put[0]];
    expect(m.at('range', other, true)).toBe(20);
    m.move('range', 50, other, true).forEach((c, i) => expect(c.r).toBeCloseTo([look[1], look[2], look[0]][i].r));
    const fresh = createColorMemory(); fresh.move('range', 90, look);
    expect(fresh.at('range', look.map(c => ({ r: c.b, g: 255 - c.r, b: c.g })))).toBe(50);
  });
  it('stay put while the colors wander by themselves, and find their way back', () => {
    const m = createColorMemory();
    let now = m.move('range', 90, look);
    for (let i = 0; i < 3; i++) { now = now.map((c, k) => (k === 1 ? { r: c.r - 10, g: c.g + 5, b: c.b + 10 } : { r: c.r, g: c.g + 5, b: c.b })); expect(m.at('range', now)).toBe(90); }
    expect(m.move('range', 50, now)[1]).toEqual({ r: 160, g: 75, b: 150 });
    expect(m.at('range', now)).toBe(90); // undo
  });
  it('take the look as it is for the middle, keeping the other', () => {
    const m = createColorMemory(), both = m.move('range', 80, m.move('color', 60, look));
    m.settle('range', both); expect(m.at('color', both)).toBe(60); expect(m.at('range', both)).toBe(50);
    m.move('range', 50, both).forEach((c, i) => expect(Math.abs(c.r - both[i].r)).toBeLessThan(2));
  });
});
