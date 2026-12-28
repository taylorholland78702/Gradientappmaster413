import { expect, it } from 'vitest';
import { fitBeside } from './useFitBesidePanel';

it('puts the middle of the picture in the middle of the free space', () => {
  const side = fitBeside(1280, 860, { left: 0, top: 0, right: 380, bottom: 860 }, false);
  expect(side?.x).toBe(190);
  expect(side?.y).toBe(0);
  expect((side?.scale ?? 9) * 1280).toBeLessThanOrEqual(900);
  const above = fitBeside(390, 844, { left: 0, top: 330, right: 390, bottom: 844 }, true);
  expect(above?.y).toBe(330 / 2 - 422);
  expect((above?.scale ?? 9) * 844).toBeLessThanOrEqual(330);
});
it('does nothing when there is no room left', () => {
  expect(fitBeside(390, 844, { left: 0, top: 40, right: 390, bottom: 844 }, true)).toBeNull();
});
