import { describe, expect, it } from 'vitest';
import { LOOK_PICTURE_ORDER, READY_LOOKS, readyLookOnScreen } from './readyLooks';

describe('ready-made looks', () => {
  const looks = READY_LOOKS.flatMap(g => g.looks);

  it('have a picture each', () => {
    expect([...LOOK_PICTURE_ORDER].sort()).toEqual(looks.map(l => l.id).sort());
  });

  it('come in an even number of groups, each with an even number of looks', () => {
    expect(READY_LOOKS.length % 2).toBe(0);
    for (const g of READY_LOOKS) expect(g.looks.length % 2, g.label).toBe(0);
  });

  it('are each recognised when on screen, sliders aside', () => {
    for (const l of looks) expect(readyLookOnScreen({ ...l.data, grainIntensity: 0.123 })).toBe(l.id);
  });

  it('are not claimed once the gradient, effects or colours are something else', () => {
    const { data } = looks[0];
    expect(readyLookOnScreen({ ...data, activeEffects: ['mirror'] })).toBeUndefined();
    expect(readyLookOnScreen({ ...data, gradientType: 'angle' })).toBeUndefined();
    expect(readyLookOnScreen({ ...data, targetColors: [{ r: 1, g: 2, b: 3 }] })).toBeUndefined();
    expect(readyLookOnScreen(null)).toBeUndefined();
  });
});
