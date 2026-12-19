import { describe, it, expect, beforeEach } from 'vitest';
import { gateLevel, getNoiseFloor, setNoiseFloor, NOISE_FLOOR_MAX_CUT } from './useNoiseFloor';

describe('noise floor', () => {
  beforeEach(() => setNoiseFloor(0));
  it('leaves levels alone when off', () => {
    for (const v of [0, 0.1, 0.5, 1]) expect(gateLevel(v, 0)).toBe(v);
  });
  it('drops steady low-level noise to nothing and keeps full scale at 1', () => {
    expect(gateLevel(0.1, 1)).toBe(0);
    expect(gateLevel(NOISE_FLOOR_MAX_CUT, 1)).toBe(0);
    expect(gateLevel(1, 1)).toBeCloseTo(1);
    expect(gateLevel(0.65, 1)).toBeGreaterThan(0.4);
  });
  it('rises with the setting and never goes negative', () => {
    expect(gateLevel(0.2, 0.5)).toBeGreaterThan(gateLevel(0.2, 1));
    for (const s of [0, 0.3, 1, 5, -2]) expect(gateLevel(0, s)).toBe(0);
  });
  it('is remembered on this device and clamped', () => {
    setNoiseFloor(0.456);
    expect(getNoiseFloor()).toBe(0.46);
    expect(localStorage.getItem('wavNoiseFloor')).toBe('0.46');
    setNoiseFloor(9);
    expect(getNoiseFloor()).toBe(1);
  });
});
