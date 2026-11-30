import { describe, it, expect } from 'vitest';
import { FULL_GRADIENT_TYPES, GRADIENT_FAMILIES } from './gradientEffects';

// The Gradients menu is two columns, so it must have an even number of entries: one per family plus one per gradient
// that is not in a family.
describe('gradients menu', () => {
  const inFamily = new Set(GRADIENT_FAMILIES.flatMap(f => f.members.map(m => m.type as string)));
  it('has an even number of entries', () => {
    const entries = GRADIENT_FAMILIES.length + FULL_GRADIENT_TYPES.filter(g => !inFamily.has(g)).length;
    expect(entries % 2).toBe(0);
  });
  it('only puts real gradients in families, each in one family at most', () => {
    const seen = new Set<string>();
    for (const f of GRADIENT_FAMILIES) for (const m of f.members) {
      expect(FULL_GRADIENT_TYPES as string[]).toContain(m.type);
      expect(seen.has(m.type), `${m.type} in two families`).toBe(false);
      seen.add(m.type);
    }
  });
});
