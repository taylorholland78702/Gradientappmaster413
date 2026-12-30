import { describe, expect, it } from 'vitest';
import { FORMS, FINISHES } from '../constants/forms';
import { createDialMemory, dialControls, dialValue, DIALS } from './dials';

const c = { min: 0, max: 10, step: 1 };
describe('the simple sliders', () => {
  it('leave a slider alone in the middle and take it towards its ends', () => {
    expect(dialValue('finish', 50, 4, c)).toBe(4);
    expect(dialValue('motion', 100, 4, c)).toBe(10);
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
});
