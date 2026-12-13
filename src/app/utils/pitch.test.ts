import { describe, it, expect } from 'vitest';
import { detectPitch, hzToMidi, noteName } from './pitchDetect';
import { advancePitch, easeHue, hueForMidi, sizeForMidi, NEUTRAL_PITCH, PITCH_HOLD_MS, setPitchMode, getPitchMode } from './audioPitch';

const SR = 48000;
const wave = (hz: number, n = 2048, harmonics = [1]) => {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let h = 0; h < harmonics.length; h++) b[i] += (0.4 / (h + 1)) * Math.sin(2 * Math.PI * hz * (h + 1) * i / SR);
  return b;
};
describe('pitch detection', () => {
  it.each([110, 196, 220, 261.63, 440, 880])('finds %d Hz to within a few cents', (hz) => {
    const r = detectPitch(wave(hz), SR)!;
    expect(r).not.toBeNull();
    expect(Math.abs(1200 * Math.log2(r.hz / hz))).toBeLessThan(15);
    expect(r.clarity).toBeGreaterThan(0.9);
  });
  it('finds the note, not an overtone, for a voice-like tone', () => {
    const r = detectPitch(wave(165, 2048, [1, 2, 3, 4]), SR)!;
    expect(Math.abs(1200 * Math.log2(r.hz / 165))).toBeLessThan(15);
  });
  it('hears nothing in silence, and no clear note in noise', () => {
    expect(detectPitch(new Float32Array(2048), SR)).toBeNull();
    const noise = new Float32Array(2048); let s = 1;
    for (let i = 0; i < noise.length; i++) { s = (s * 16807) % 2147483647; noise[i] = (s / 2147483647 - 0.5) * 0.6; }
    const r = detectPitch(noise, SR);
    expect(r === null || r.clarity < 0.8).toBe(true);
  });
  it('names notes', () => {
    expect(noteName(hzToMidi(440))).toBe('A4');
    expect(noteName(hzToMidi(261.63))).toBe('C4');
    expect(noteName(hzToMidi(233.08))).toBe('A♯3');
  });
});
describe('following the note', () => {
  it('gives the same colour to the same note in any octave', () => {
    expect(hueForMidi(60)).toBe(hueForMidi(72));
    expect(hueForMidi(60)).toBe(0);
    expect(hueForMidi(69)).toBe(270);
  });
  it('makes low notes bigger than high ones, within bounds', () => {
    expect(sizeForMidi(45)).toBeGreaterThan(sizeForMidi(81));
    expect(sizeForMidi(20)).toBeCloseTo(sizeForMidi(45), 6);
    expect(sizeForMidi(120)).toBeCloseTo(sizeForMidi(81), 6);
  });
  it('turns hue the short way round', () => {
    expect(easeHue(350, 10, 1)).toBeCloseTo(10, 6);
    expect(easeHue(10, 350, 1)).toBeCloseTo(350, 6);
  });
  it('moves toward a clear note, holds through a gap, then lets go', () => {
    let v = { ...NEUTRAL_PITCH }; let last = 0;
    for (let i = 0; i < 30; i++) { const r = advancePitch(v, { hz: 440, clarity: 0.95 }, last, 100 + i * 50); v = r.view; last = r.lastClearAt; }
    expect(v.active).toBe(true); expect(v.note).toBe('A4');
    expect(v.hue).toBeCloseTo(270, 0);
    const held = advancePitch(v, null, last, last + 100).view;
    expect(held.active).toBe(true);
    const gone = advancePitch(v, null, last, last + PITCH_HOLD_MS + 50).view;
    expect(gone.active).toBe(false); expect(gone.hue).toBe(v.hue);
  });
  it('ignores unclear readings', () => {
    const r = advancePitch({ ...NEUTRAL_PITCH }, { hz: 300, clarity: 0.4 }, 0, 10);
    expect(r.view.active).toBe(false);
  });
  it('is off by default and remembers a choice', () => {
    expect(getPitchMode()).toBe('off');
    setPitchMode('both'); expect(getPitchMode()).toBe('both'); setPitchMode('off');
  });
});
