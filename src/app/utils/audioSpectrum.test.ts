import { describe, it, expect } from 'vitest';
import { bandEdges, summarizeSpectrum, summarizeWave, SPEC_BANDS, WAVE_POINTS } from './audioSpectrum';

describe('audioSpectrum', () => {
  it('bandEdges are increasing and cover the requested count', () => {
    const e = bandEdges(1024, 48000, SPEC_BANDS);
    expect(e.length).toBe(SPEC_BANDS + 1);
    for (let i = 1; i < e.length; i++) expect(e[i]).toBeGreaterThanOrEqual(e[i - 1]);
  });

  it('summarizeSpectrum puts energy in the right band and stays within 0..1', () => {
    const bins = 1024;
    const e = bandEdges(bins, 48000, SPEC_BANDS);
    const freq = new Uint8Array(bins);
    for (let i = 0; i < 12; i++) freq[i] = 255; // low end only
    const out = new Float32Array(SPEC_BANDS);
    const state = { peak: 0 };
    for (let k = 0; k < 20; k++) summarizeSpectrum(freq, e, out, state, 1 / 60);
    expect(out[0]).toBeGreaterThan(out[SPEC_BANDS - 1]);
    for (const v of out) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });

  it('summarizeWave resamples to WAVE_POINTS values in -1..1', () => {
    const td = new Uint8Array(2048).map((_, i) => 128 + Math.round(100 * Math.sin(i / 20)));
    const out = new Float32Array(WAVE_POINTS);
    summarizeWave(td, out);
    for (const v of out) { expect(v).toBeGreaterThanOrEqual(-1); expect(v).toBeLessThanOrEqual(1); }
    expect(Math.max(...out)).toBeGreaterThan(0.3);
  });
});
