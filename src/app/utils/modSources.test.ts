import { describe, it, expect } from 'vitest';
import { lfoBand, parseLfo, lfoValue, modLevel, isAudioBand, hasSoundlessSource, roundHz, LFO_MIN_HZ, LFO_MAX_HZ } from './modSources';
import { applyAudioBindings } from '../hooks/useCanvasDraw';

const silent = { sub: 0, mids: 0, treble: 0, energy: 0 };
describe('LFO sources', () => {
  it('writes shape and rate into the band and reads them back', () => {
    expect(lfoBand('tri', 0.25)).toBe('lfo:tri:0.25');
    expect(parseLfo('lfo:tri:0.25')).toEqual({ shape: 'tri', hz: 0.25 });
    expect(parseLfo('mids')).toBeNull();
    expect(parseLfo('lfo:wobble:1')).toBeNull();
  });
  it('keeps rate inside its range', () => {
    expect(parseLfo('lfo:sine:99')!.hz).toBe(LFO_MAX_HZ);
    expect(parseLfo('lfo:sine:0')!.hz).toBe(LFO_MIN_HZ);
    expect(parseLfo('lfo:sine:abc')!.hz).toBe(0.25);
    expect(roundHz(0.333)).toBe(0.33); expect(roundHz(1.234)).toBe(1.25); expect(roundHz(3.456)).toBe(3.5);
  });
  it('swings between 0 and 1 in the shape asked for', () => {
    const at = (shape: 'sine' | 'tri' | 'saw' | 'square' | 'steps', t: number) => lfoValue({ shape, hz: 1 }, t);
    expect(at('sine', 0)).toBeCloseTo(0, 6); expect(at('sine', 0.5)).toBeCloseTo(1, 6);
    expect(at('tri', 0.25)).toBeCloseTo(0.5, 6); expect(at('tri', 0.5)).toBeCloseTo(1, 6);
    expect(at('saw', 0.75)).toBeCloseTo(0.75, 6);
    expect(at('square', 0.2)).toBe(1); expect(at('square', 0.7)).toBe(0);
    expect(at('steps', 0.1)).toBe(at('steps', 0.9)); // same step, same level
    for (let t = 0; t < 5; t += 0.07) for (const s of ['sine', 'tri', 'saw', 'square', 'steps'] as const) { const v = at(s, t); expect(v >= 0 && v <= 1).toBe(true); }
  });
  it('is read as a level next to the audio bands', () => {
    expect(isAudioBand('sub')).toBe(true); expect(isAudioBand('lfo:sine:1')).toBe(false);
    expect(modLevel('mids', { ...silent, mids: 0.4 }, 0)).toBe(0.4);
    expect(modLevel('lfo:sine:1', silent, 0.5)).toBeCloseTo(1, 6);
    expect(hasSoundlessSource([{ band: 'mids' }])).toBe(false);
    expect(hasSoundlessSource([{ band: 'mids' }, { band: 'lfo:saw:1' }])).toBe(true);
  });
  it('drives a control with no sound at all', () => {
    const ctx: Record<string, number> = { fieldScale: 1 };
    applyAudioBindings(ctx, [{ param: 'fieldScale', band: 'lfo:saw:1', amount: 2 }], silent, 0.5);
    expect(ctx.fieldScale).toBeCloseTo(2, 6);
    const ctx2: Record<string, number> = { fieldScale: 1 };
    applyAudioBindings(ctx2, [{ param: 'fieldScale', band: 'lfo:saw:1', amount: 2 }], silent, 0);
    expect(ctx2.fieldScale).toBeCloseTo(1, 6);
  });
});

import { lfoSyncBand, LFO_SYNC_RATES, lfoValue as lfoV, barPosition } from './modSources';
import { audioMotion as am, NEUTRAL_MOTION } from './audioMotion';

describe('tempo-synced LFO', () => {
  it('round-trips through the band string', () => {
    for (const r of LFO_SYNC_RATES) { const l = parseLfo(lfoSyncBand('tri', r.cycles))!; expect(l.sync).toBe(r.cycles); expect(l.shape).toBe('tri'); }
    expect(parseLfo('lfo:sine:b3')).toBeNull();
    expect(parseLfo('lfo:sine:0.5')!.sync).toBeUndefined();
  });
  it('makes the set number of cycles per bar', () => {
    const l = parseLfo(lfoSyncBand('saw', 4))!;
    expect(lfoV(l, 0, 0)).toBeCloseTo(0); expect(lfoV(l, 0, 0.125)).toBeCloseTo(0.5); expect(lfoV(l, 0, 0.25)).toBeCloseTo(0);
    expect(lfoV(parseLfo(lfoSyncBand('saw', 0.5))!, 0, 1)).toBeCloseTo(0.5);
  });
  it('follows the beat grid when locked and the clock otherwise', () => {
    Object.assign(am, NEUTRAL_MOTION, { locked: true, bpm: 120, barPhase: 0.25 });
    const a = barPosition(10);
    am.barPhase = 0.9; expect(barPosition(10.1)).toBeCloseTo(a + 0.65);
    am.barPhase = 0.05; expect(barPosition(10.2)).toBeCloseTo(1.05);
    Object.assign(am, NEUTRAL_MOTION);
    const before = barPosition(20); const after = barPosition(22);
    expect(after - before).toBeCloseTo(1, 1);
  });
});
