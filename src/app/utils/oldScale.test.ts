import { describe, expect, it } from 'vitest';
import { FORMS } from '../constants/forms';
import { FULL_SCALE_GRADIENTS, STYLE_FIELD_GRADIENT_TYPES } from '../constants/gradientEffects';
import { dialControls, moved } from './dials';
import { keepOldScale } from './oldScale';
import { sanitizeSnapshot } from './sanitizeSnapshot';
import { compactLook, expandLook } from './shareLink';

describe('Scale on every gradient', () => {
  it('has something to move', () => {
    expect(FORMS.flatMap(f => f.items).filter(g => !moved(dialControls(g, []).scale).length)).toEqual([]);
  });
  it('is always the shared Scale, wherever a gradient has one', () => {
    const dead = STYLE_FIELD_GRADIENT_TYPES.filter(g => { const c = dialControls(g, []); return !Object.values(c).flat().some(x => x.key === 'fieldScale'); });
    expect(dead).toEqual([]);
  });
  it('leaves looks saved before it worked as they were', () => {
    expect(sanitizeSnapshot({ gradientType: 'frost', fieldScale: 1.7 }).fieldScale).toBe(1);
    expect(sanitizeSnapshot({ gradientType: 'smoke', fieldScale: 1.7 }).fieldScale).toBe(1.7);
    expect(keepOldScale({ gradientType: 'colorblocks', fieldScale: 0.5, fieldShapes: { colorblocks: [0.8, 1.2] } })).toMatchObject({ fieldScale: 1, fieldShapes: { colorblocks: [0.4, 1.2] } });
    expect(keepOldScale({ gradientType: 'smoke', fieldScale: 1.7, blendGradient: { type: 'angle', params: {} } })).toMatchObject({ fieldScale: 1.7, blendGradient: { params: { fieldScale: 1 } } });
    expect(keepOldScale({ gradientType: 'smoke', layers: { scene: { type: 'frost', scale: 0.6 } } })).toMatchObject({ layers: { scene: { scale: 1 } } });
  });
  it('keeps the size of looks saved since, and in links to them', () => {
    for (const gradientType of FULL_SCALE_GRADIENTS) {
      const saved = { gradientType, activeEffects: [], fieldScale: 1.7, hasFullScale: true };
      expect(sanitizeSnapshot(saved).fieldScale, gradientType).toBe(1.7);
      expect(sanitizeSnapshot(expandLook(compactLook(saved))).fieldScale, gradientType).toBe(1.7);
    }
  });
});
