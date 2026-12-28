import { afterEach, describe, expect, it } from 'vitest';
import { shapeOwner, thirdShapeRange } from '../../constants/styleShapeControls';
import { amountToPercent, percentToAmount } from '../../utils/modSources';
import { curveValues } from '../../utils/songTimeline';
import { modelFit, turnAt } from './scenes3dModels';
import { PLAIN_MODEL } from '../../utils/layers';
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

describe('3D Model', () => {
  const up = (m: number[], v: number[]) => [0, 1, 2].map(r => m[r] * v[0] + m[r + 3] * v[1] + m[r + 6] * v[2]);
  it('stands a model that lies on its back up with Tip, however far it has spun', () => {
    for (const t of [0, 7, 31]) expect(up(turnAt(t, { ...PLAIN_MODEL, tip: -90 }), [0, 0, 1])[1]).toBeGreaterThan(0.95);
  });
  it('keeps the front in view when it sways, and shows the back when it spins', () => {
    const front = (motion: 'spin' | 'sway') => Math.min(...Array.from({ length: 60 }, (_, t) => up(turnAt(t, { ...PLAIN_MODEL, motion }), [0, 0, 1])[2]));
    expect(front('sway')).toBeGreaterThan(0.7);
    expect(front('spin')).toBeLessThan(-0.8);
  });
  it('fits a ball of 1 in a wide picture and a tall one', () => {
    for (const [w, h] of [[1920, 1080], [1000, 1000], [390, 844]]) {
      const reach = 2 / Math.sqrt(3.7 ** 2 - 1) / modelFit(w, h); // as a share of half the height
      expect(reach).toBeLessThanOrEqual(1); expect(reach).toBeLessThan((w / h) * 1.05);
    }
  });
});
