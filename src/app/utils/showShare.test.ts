import { describe, it, expect } from 'vitest';
import { showToParam, showToFile, showFromParam, showFromFile, showFromPayload, MAX_SHOW_LINK_CHARS } from './showShare';
import type { Show } from '../hooks/useShows';

const show: Show = {
  id: 'x', name: 'Opening', order: 'shuffle', timing: 'bars',
  steps: [
    { id: 'a', name: 'Calm', hold: 8, bars: 4, data: { gradientType: 'noise', gradientAngle: 45, gradientColors: [{ r: 255, g: 0, b: 128 }, { r: 0, g: 0, b: 255 }] } },
    { id: 'b', name: 'Loud', hold: 30, bars: 16, builtin: true, data: { gradientType: 'rays', activeEffects: ['grain'] } },
  ],
};

describe('show sharing', () => {
  it('round-trips through a link', () => {
    const back = showFromParam(showToParam(show));
    expect(back).toMatchObject({ name: 'Opening', order: 'shuffle', timing: 'bars' });
    expect(back.steps.map(s => [s.name, s.hold, s.bars, s.builtin])).toEqual([['Calm', 8, 4, false], ['Loud', 30, 16, true]]);
    const d = back.steps[0].data as Record<string, unknown>;
    expect(d.gradientType).toBe('noise');
    expect(d.gradientColors).toEqual([{ r: 255, g: 0, b: 128 }, { r: 0, g: 0, b: 255 }]);
  });
  it('round-trips through a file', () => {
    expect(showFromFile(showToFile(show)).steps).toHaveLength(2);
  });
  it('a short show fits in a link', () => { expect(showToParam(show).length).toBeLessThan(MAX_SHOW_LINK_CHARS / 4); });
  it('refuses anything that is not a show', () => {
    expect(() => showFromFile('{"a":1}')).toThrow();
    expect(() => showFromFile('not json')).toThrow();
    expect(() => showFromParam('')).toThrow();
    expect(() => showFromParam('AAAA')).toThrow();
    expect(() => showFromPayload({ wavShow: 1, s: 'x' })).toThrow();
  });
});
