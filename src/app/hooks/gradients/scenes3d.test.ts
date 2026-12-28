import { afterEach, describe, expect, it } from 'vitest';
import { shapeOwner, thirdShapeRange } from '../../constants/styleShapeControls';
import { amountToPercent, percentToAmount } from '../../utils/modSources';
import { curveValues } from '../../utils/songTimeline';
import { SCENE_BODIES, VOLUME_PIXEL_BUDGET, VOLUME_SCENES, budgetScale } from './scenes3d';

afterEach(() => { shapeOwner.type = ''; });

describe('the third slider of the 3D scenes', () => {
  it('has the range of the gradient on screen', () => {
    expect(thirdShapeRange('fieldShapeC', 'cloudstorm')).toEqual({ min: 0, max: 2 });
    expect(thirdShapeRange('fieldShapeC', 'fractalbulb')).toEqual({ min: 0, max: 1 });
    expect(thirdShapeRange('fieldShapeC', 'smoke')).toBeNull();
    expect(thirdShapeRange('fieldShapeA', 'cloudstorm')).toBeNull();
  });
  it('follows a song curve from one end of that range to the other', () => {
    const at = (type: string, v: number) => { shapeOwner.type = type; return curveValues([{ id: 'a', param: 'fieldShapeC', points: [[0, v]] }], 1).fieldShapeC; };
    expect([at('cloudstorm', 0), at('cloudstorm', 1)]).toEqual([0, 2]);
    expect([at('fractalbulb', 0), at('fractalbulb', 1)]).toEqual([0, 1]);
  });
  it('moves with sound by a share of that range', () => {
    shapeOwner.type = 'cloudstorm';
    const half = percentToAmount('fieldShapeC', 50), whole = percentToAmount('fieldShapeC', 100);
    expect(amountToPercent('fieldShapeC', half)).toBe(50);
    shapeOwner.type = 'fractalbulb';
    expect(percentToAmount('fieldShapeC', 100) / whole).toBeCloseTo(0.5);
  });
});

describe('drawing the cloud scenes', () => {
  it('makes a big picture smaller to fit the budget and leaves a small one alone', () => {
    const k = budgetScale(3840, 2160, VOLUME_PIXEL_BUDGET);
    expect(3840 * k * 2160 * k).toBeCloseTo(VOLUME_PIXEL_BUDGET, -1);
    expect(budgetScale(400, 300, VOLUME_PIXEL_BUDGET)).toBe(1);
  });
  it('only treats real scenes as volumes', () => { for (const id of VOLUME_SCENES) expect(Object.keys(SCENE_BODIES)).toContain(id); });
});
