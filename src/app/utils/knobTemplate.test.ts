import { describe, it, expect } from 'vitest';
import { PEDAL_KNOBS, toggleKnobTemplate, hasKnobTemplate } from './knobTemplate';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';

describe('three-knob Pedal template', () => {
  it('binds Bias, Gain and Feedback to CC 21, 22 and 23', () => {
    const b = toggleKnobTemplate([], PEDAL_KNOBS, 1);
    expect(b.map(x => [x.param, x.band])).toEqual([['pedalBias', 'midi:cc:21'], ['pedalGain', 'midi:cc:22'], ['pedalFeedback', 'midi:cc:23']]);
    expect(hasKnobTemplate(b, PEDAL_KNOBS)).toBe(true);
  });
  it('removes itself on a second press and keeps other bindings', () => {
    const other = { id: 'x', param: 'pedalBias', band: 'sub', amount: 1 };
    const on = toggleKnobTemplate([other], PEDAL_KNOBS, 2);
    expect(on).toContainEqual(other);
    const off = toggleKnobTemplate(on, PEDAL_KNOBS, 3);
    expect(off).toEqual([other]);
  });
  it('only uses parameters that can be modulated', () => {
    const keys = new Set(MODULATABLE_PARAMS.map(p => p.key));
    for (const k of PEDAL_KNOBS) expect(keys.has(k.param)).toBe(true);
  });
});
