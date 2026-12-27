import type { GradientType } from '../constants/gradientEffects';
import { MULTI_FX_COST_BUDGET, costOf, totalCost } from '../constants/effectCost';
import type { EffectType } from '../constants/effectRegistry';

export interface GradientSetters {
  setGradientType: (t: GradientType) => void;
  setFieldSwirl: (v: number) => void;
  setShapesMode: (v: 'polar-grid') => void;
  setWindmillMode: (v: 'blades') => void;
  setWindmillRotations: (v: number) => void;
  setWindmillTightness: (v: number) => void;
  setWindmillThickness: (v: number) => void;
}

/** Choosing a gradient starts it from its own best-looking setup, whatever the last one left behind. */
export function chooseGradient(t: GradientType, p: GradientSetters): void {
  p.setGradientType(t);
  if (t === 'waves') p.setFieldSwirl(0);
  else if (t === 'shapes') p.setShapesMode('polar-grid');
  else if (t === 'windmill') { p.setWindmillMode('blades'); p.setWindmillRotations(1); p.setWindmillTightness(1); p.setWindmillThickness(40); }
}

/** With Multi on, an effect that would make the stack too heavy to draw smoothly can't be added. */
export const isOverBudget = (id: EffectType, active: EffectType[], isMulti: boolean): boolean =>
  isMulti && !active.includes(id) && totalCost(active) + costOf(id) > MULTI_FX_COST_BUDGET;

/** What is on after an effect is pressed. With Multi on it joins or leaves the stack. Otherwise the only effect on turns off, and any
 *  other replaces what is on. */
export function afterEffectPress(id: EffectType, active: EffectType[], isMulti: boolean): EffectType[] {
  const isOn = active.includes(id);
  if (isMulti) return isOn ? active.filter(e => e !== id) : [...active, id];
  return isOn && active.length === 1 ? [] : [id];
}
