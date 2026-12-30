import { describe, expect, it } from 'vitest';
import { FORMS, FINISHES } from '../constants/forms';
import { createDialMemory, dialControls, moved, dialValue, DIALS } from './dials';

const c = { min: 0, max: 10, step: 1 };
describe('the simple sliders', () => {
  it('leave a slider alone in the middle and take it towards its ends', () => {
    expect(dialValue('finish', 50, 4, c)).toBe(4);
    expect(dialValue('motion', 100, 4, c)).toBe(9);
    expect(dialValue('motion', 0, 4, c)).toBe(0);
    for (const at of [0, 20, 80, 100]) { const v = dialValue('scale', at, 4, c); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(10); }
  });
  it('do not bring back into range a value that was past the end', () => { expect(dialValue('motion', 100, 14, c)).toBe(14); });
  it('come back exactly to where they started', () => {
    const m = createDialMemory(), at = [{ key: 'a', label: 'Size', category: '', owner: '', ...c }];
    let now = { a: 3 };
    now = m.move('scale', 80, at, now) as typeof now; expect(now.a).toBeGreaterThan(3); expect(m.at('scale', now)).toBe(80);
    now = m.move('scale', 10, at, now) as typeof now; expect(now.a).toBeLessThan(3);
    now = m.move('scale', 50, at, now) as typeof now; expect(now.a).toBe(3); expect(m.at('scale', now)).toBe(50);
  });
  it('creep along by nudges too small to move the real slider, and are back in the middle after undo', () => {
    const m = createDialMemory(), at = [{ key: 'a', label: 'Size', category: '', owner: '', ...c }];
    let now = m.move('scale', 51, at, { a: 4 }); expect(now.a).toBe(4); expect(m.at('scale', now)).toBe(51);
    now = m.move('scale', 80, at, now); expect(now.a).toBeGreaterThan(4); expect(m.at('scale', { a: 4 })).toBe(50);
  });
  it('let go when something else changes the settings', () => {
    const m = createDialMemory(), at = [{ key: 'a', label: 'Size', category: '', owner: '', ...c }];
    m.move('scale', 80, at, { a: 3 });
    expect(m.at('scale', { a: 1 })).toBe(50);
    expect(m.move('scale', 50, at, { a: 1 })).toEqual({ a: 1 });
  });
  it('reach something for every gradient, and Finish for every effect with sliders', () => {
    const bare = FORMS.flatMap(f => f.items).filter(g => { const d = dialControls(g, []); return DIALS.every(x => d[x.id].length === 0); });
    expect(bare).toEqual([]);
    const none = FINISHES.flatMap(f => f.items).filter(e => dialControls('mesh', [e]).finish.length === 0);
    expect(none.length, none.join(' ')).toBeLessThan(6);
  });

  it('make things bigger and add contrast on the way up, whichever way the real slider runs', () => {
    const up = (g: string, id: 'scale' | 'range' | 'detail', key: string) => { const x = dialControls(g, [])[id].find(k => k.key === key)!; return dialValue(id, 100, 1, x) > 1; };
    expect(up('waves', 'scale', 'fieldScale')).toBe(false); expect(up('mesh', 'scale', 'fieldScale')).toBe(true);
    expect(up('globe', 'scale', 'fieldShapeB')).toBe(true); expect(up('globe', 'detail', 'fieldScale')).toBe(true);
    expect(up('smoke', 'range', 'fieldContrast')).toBe(false);
  });
  it('show but never move what is not more or less of anything', () => {
    const swirl = dialControls('waves', []).detail.find(k => k.key === 'fieldSwirl')!;
    expect(swirl.turn).toBe(0); expect(dialValue('detail', 100, 0.3, swirl)).toBe(0.3);
    expect(moved(dialControls('none', ['invert']).finish).map(k => k.key)).toEqual(['invertAmount']);
  });
  it('show the sliders of the mode that is on', () => {
    const keys = (shapesMode: string) => Object.values(dialControls('shapes', [], { shapesMode })).flat().map(k => k.key);
    expect(keys('polar-grid')).toContain('concentricRingCount'); expect(keys('polar-grid')).not.toContain('shapesSides');
    expect(keys('polygon')).toContain('shapesSides'); expect(keys('polygon')).not.toContain('concentricRingCount');
  });
  it('move wide sliders in doublings', () => {
    const px = { min: 5, max: 200, step: 1 };
    expect(dialValue('finish', 60, 10, px)).toBeLessThan(18); expect(dialValue('finish', 100, 10, px)).toBeGreaterThan(100);
  });
  it('leave parts of an effect that are off, off', () => {
    const film = dialControls('none', ['film']).finish, now = Object.fromEntries(moved(film).map(k => [k.key, k.key === 'filmStockGrain' ? 0.4 : 0]));
    const put = createDialMemory().move('finish', 90, film, now);
    expect(put.filmStockGrain).toBeGreaterThan(0.4); expect(put.filmBurnDust).toBe(0);
  });
  it('name only gradients and sliders that exist', async () => {
    const { gradientPlace } = await import('../constants/dialTuning');
    const all = FORMS.flatMap(f => f.items);
    for (const g of all) for (const id of ['scale', 'detail'] as const) for (const k of dialControls(g, [])[id]) expect(gradientPlace(g, k.key, k.label) ?? '').not.toBe('none');
    const src = (await import('../constants/dialTuning?raw')).default as string;
    const own = src.slice(src.indexOf('const OWN'), src.indexOf('export function gradientPlace'));
    for (const [, g, body] of own.matchAll(/([\w-]+): \{ ([^}]+) \}/g)) {
      const labels = Object.values(dialControls(g, [])).flat().map(k => k.label);
      for (const [, a, b] of body.matchAll(/(?:'([^']+)'|(\w+)): '/g)) expect(labels, `${g} ${a ?? b}`).toContain(a ?? b);
    }
  });
});
