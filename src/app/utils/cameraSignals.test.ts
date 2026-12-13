import { describe, it, expect } from 'vitest';
import { analyzeFrames, getCameraValue, isCameraBand, CAMERA_BANDS } from './cameraSignals';
import { modLevel } from './modSources';

const grey = (v: number, w = 32, h = 24) => new Uint8Array(w * h).fill(v);

describe('camera signals', () => {
  it('reads no motion from a still picture and from noise', () => {
    expect(analyzeFrames(grey(100), grey(100)).motion).toBe(0);
    expect(analyzeFrames(grey(100), grey(108)).motion).toBe(0);
  });
  it('reads motion, and where it is, when a patch changes', () => {
    const a = grey(20); const b = grey(20);
    for (let y = 2; y < 8; y++) for (let x = 24; x < 30; x++) b[y * 32 + x] = 220;
    const s = analyzeFrames(a, b);
    expect(s.motion).toBeGreaterThan(0.2);
    expect(s.cx).toBeGreaterThan(0.7);
    expect(s.cy).toBeLessThan(0.4);
    expect(s.moved).toBe(true);
  });
  it('reads how light the picture is', () => {
    expect(analyzeFrames(null, grey(255)).light).toBeCloseTo(1);
    expect(analyzeFrames(null, grey(0)).light).toBe(0);
  });
  it('has no signal without a camera, and modLevel reads the same values', () => {
    for (const b of CAMERA_BANDS) { expect(isCameraBand(b)).toBe(true); expect(modLevel(b, { sub: 0, mids: 0, treble: 0, energy: 0 }, 0)).toBe(getCameraValue(b)); }
    expect(isCameraBand('sub')).toBe(false);
  });
  it('has an even number of signals', () => { expect(CAMERA_BANDS.length % 2).toBe(0); });
});
