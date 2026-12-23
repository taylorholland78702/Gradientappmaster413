import { describe, expect, it } from 'vitest';
import { FULL_GRADIENT_TYPES, familyOf } from './gradientEffects';
import { GRADIENT_GROUPS, GRADIENT_PICTURE_ORDER } from './gradientGroups';

describe('gradient groups', () => {
  const entries = [...new Set(FULL_GRADIENT_TYPES.map(t => familyOf(t)?.id ?? t))].sort();

  it('put every entry of the menu in exactly one group', () => {
    expect(GRADIENT_GROUPS.flatMap(g => g.items).sort()).toEqual(entries);
  });

  it('are an even number of groups, each with an even number of entries', () => {
    expect(GRADIENT_GROUPS.length % 2).toBe(0);
    for (const g of GRADIENT_GROUPS) expect(g.items.length % 2, g.label).toBe(0);
  });

  it('have a picture for every entry', () => {
    expect([...GRADIENT_PICTURE_ORDER].sort()).toEqual(entries);
  });
});
