import { expect, it } from 'vitest';
import { FEATURES } from './features';
it('names each feature once', () => {
  const all = FEATURES.flatMap(g => g.items.map(f => f.label));
  expect(new Set(all).size).toBe(all.length);
});
