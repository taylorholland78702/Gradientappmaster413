import { describe, expect, it } from 'vitest';
import { EFFECT_IDS } from './effectRegistry';
import { EFFECT_GROUPS, groupOfEffect, PICTURE_ORDER } from './effectGroups';

describe('effect groups', () => {
  it('put every effect in exactly one group', () => {
    expect(EFFECT_GROUPS.flatMap(g => g.effects).sort()).toEqual([...EFFECT_IDS].sort());
    expect(groupOfEffect('halftone')).toBe('print');
  });

  it('are an even number of groups, each with an even number of effects', () => {
    expect(EFFECT_GROUPS.length % 2).toBe(0);
    for (const g of EFFECT_GROUPS) expect(g.effects.length % 2, g.label).toBe(0);
  });

  it('have a picture for every effect but the two that need something of yours', () => {
    expect([...PICTURE_ORDER].sort()).toEqual(EFFECT_IDS.filter(id => id !== 'caption' && id !== 'photo').sort());
  });
});
