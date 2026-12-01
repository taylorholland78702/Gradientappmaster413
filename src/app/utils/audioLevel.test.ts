import { describe, it, expect } from 'vitest';
import { rms, peak, levelToMeter, audioStatus, SILENT_AFTER_MS } from './audioLevel';

describe('audio level', () => {
  it('measures rms and peak', () => {
    expect(rms([1, -1, 1, -1])).toBeCloseTo(1);
    expect(rms([])).toBe(0);
    expect(peak([0.2, -0.7, 0.4])).toBeCloseTo(0.7);
  });
  it('maps -60 dB to empty and 0 dB to full', () => {
    expect(levelToMeter(0)).toBe(0);
    expect(levelToMeter(1)).toBeCloseTo(1);
    expect(levelToMeter(0.001)).toBeCloseTo(0);
    expect(levelToMeter(0.1)).toBeCloseTo(2 / 3, 1);
  });
  it('reports no source, silence after a while, peaking, and ok', () => {
    expect(audioStatus(false, 0.9, 0, 0.5)).toBe('no-source');
    expect(audioStatus(true, 0, SILENT_AFTER_MS - 1, 0)).toBe('ok');
    expect(audioStatus(true, 0, SILENT_AFTER_MS, 0)).toBe('silent');
    expect(audioStatus(true, 0.6, 0, 0.995)).toBe('hot');
    expect(audioStatus(true, 0.6, 0, 0.5)).toBe('ok');
  });
});
