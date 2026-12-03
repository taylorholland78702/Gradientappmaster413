import { describe, it, expect } from 'vitest';
import { EFFECT_FAMILIES } from './effectFamilies';
import { EFFECTS_UI_LIST, EFFECT_LABELS } from './effectRegistry';

describe('effect families', () => {
  const all = EFFECT_FAMILIES.flatMap(f => f.members.map(x => x.type as string));
  it('puts every effect in exactly one family', () => {
    expect([...all].sort()).toEqual([...(EFFECTS_UI_LIST as string[])].sort());
  });
  it('labels each mode the way the registry does', () => {
    for (const f of EFFECT_FAMILIES) for (const x of f.members) expect(x.label, x.type).toBe(EFFECT_LABELS[x.type]);
  });
  it('has an even number of families, and an even number of modes in each', () => {
    expect(EFFECT_FAMILIES.length % 2).toBe(0);
    for (const f of EFFECT_FAMILIES) expect(f.members.length % 2, f.label).toBe(0);
  });
  it('is alphabetical, families and the modes inside each', () => {
    const sorted = (xs: string[]) => [...xs].sort((a, b) => a.localeCompare(b));
    expect(EFFECT_FAMILIES.map(f => f.label)).toEqual(sorted(EFFECT_FAMILIES.map(f => f.label)));
    for (const f of EFFECT_FAMILIES) expect(f.members.map(x => x.label), f.label).toEqual(sorted(f.members.map(x => x.label)));
  });
});
