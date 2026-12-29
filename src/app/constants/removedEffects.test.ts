import { expect, it } from 'vitest';
import { migrateIds } from './gradientEffects';
import { sanitizeSnapshot } from '../utils/sanitizeSnapshot';

it('a look saved with a removed effect opens without it', () => {
  expect(migrateIds(['annotate', 'bloom', 'track'])).toEqual(['bloom']);
  expect(sanitizeSnapshot({ gradientType: 'angle', activeEffects: ['track', 'grain'], trackCount: 6 }).activeEffects).toEqual(['grain']);
});
