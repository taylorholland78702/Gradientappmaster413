import { describe, it, expect } from 'vitest';
import effectsTabSource from './EffectsTab.tsx?raw';
import * as lookLists from '../constants/effectLooks';

// A look is a set of slider values. EffectsTab applies one by finding each value's setter in a table, and a value with no entry
// does nothing, so a look button for it silently does nothing. Every value in every look has to have a setter.
describe('effect looks', () => {
  it('every value in every look has a setter that applies it', () => {
    const table = effectsTabSource.match(/const setters: Record<string, \(v: number\) => void> = \{([\s\S]*?)\n    \};/);
    expect(table, 'the setters table in applyLook').toBeTruthy();
    const have = new Set([...(table![1].matchAll(/(\w+): set\w+/g))].map(m => m[1]));
    const missing: string[] = [];
    for (const [list, looks] of Object.entries(lookLists)) {
      if (!Array.isArray(looks)) continue;
      for (const look of looks as { name: string; values: Record<string, number> }[]) {
        for (const key of Object.keys(look.values)) if (!have.has(key)) missing.push(`${list} / ${look.name}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
