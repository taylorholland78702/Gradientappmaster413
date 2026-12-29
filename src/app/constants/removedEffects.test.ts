import { expect, it } from 'vitest';
import { migrateIds } from './gradientEffects';
import { sanitizeSnapshot } from '../utils/sanitizeSnapshot';

it('a look saved with a removed effect opens without it', () => {
  expect(migrateIds(['annotate', 'bloom', 'track', 'rainwindow'])).toEqual(['bloom']);
  expect(sanitizeSnapshot({ gradientType: 'angle', activeEffects: ['track', 'grain', 'rainwindow'], trackCount: 6, effectAreas: { grain: { on: 'lights', reach: 0.4 } } }).activeEffects).toEqual(['grain']);
});
