import { describe, it, expect } from 'vitest';
import effectsTabSource from './EffectsTab.tsx?raw';
import * as looks from '../constants/effectLooks';

// Every row of tabs and every row of one-click looks in the Effects tab has an even number of buttons, so they sit in tidy
// rows of two, a 2x2 or two rows of three.
describe('effects tabs', () => {
  it('every list of looks has an even number of looks', () => {
    for (const [name, list] of Object.entries(looks)) {
      if (!Array.isArray(list)) continue;
      expect(list.length % 2, `${name} has ${list.length}`).toBe(0);
    }
  });

  it('every literal row of tabs in EffectsTab has an even number of options', () => {
    const src = effectsTabSource;
    const rows = [...src.matchAll(/<TabGrid ariaLabel="(\w+)"[^\n]*?options=\{\[(.*?)\]\} \/>/g)];
    expect(rows.length).toBeGreaterThan(15);
    for (const [, name, opts] of rows) {
      const n = (opts.match(/\{ id: /g) ?? []).length;
      expect(n % 2, `${name} has ${n}`).toBe(0);
    }
  });

  it('no hand-built tab rows are left in EffectsTab (they all use TabGrid)', () => {
    const src = effectsTabSource;
    const stray = [...src.matchAll(/aria-pressed=\{([^}]*)\}/g)].map(m => m[1]).filter(e => !/isMultiFxMode|activeEffects|isActive/.test(e));
    expect(stray).toEqual([]);
  });
});
