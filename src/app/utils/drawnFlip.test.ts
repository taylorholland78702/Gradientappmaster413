import { expect, it } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { chainFlips, isDrawnFlipped, padY, setDrawnFlipped, useDrawnFlipped } from './drawnFlip';

it('is upside down for an even number of drawing steps', () => {
  expect(chainFlips(2)).toBe(true); // Angle and its overlay
  expect(chainFlips(3)).toBe(false); // with Liquid, Wave or Mirror
  expect(chainFlips(4)).toBe(true); // with two of them
});

it('puts the pad dot where the center is drawn, and saves the same value back', () => {
  expect(padY(20, true)).toBe(80);
  expect(padY(20, false)).toBe(20);
  for (const flip of [true, false]) expect(padY(padY(37, flip), flip)).toBe(37);
});

it('tells the pad only when it changes', () => {
  setDrawnFlipped(false);
  const hook = renderHook(useDrawnFlipped, undefined as never);
  setDrawnFlipped(true); expect(isDrawnFlipped()).toBe(true);
  hook.unmount();
  setDrawnFlipped(false); expect(isDrawnFlipped()).toBe(false);
});
