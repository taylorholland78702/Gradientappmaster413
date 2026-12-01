import { describe, it, expect } from 'vitest';
import { motionFromEngine, motionGain, MOTION_LEVELS, NEUTRAL_MOTION, audioMotion, LOCK_CONFIDENCE, motionSettings } from './audioMotion';
import { liveSpeed } from '../constants/liveSpeeds';
import type { AudioEngineState } from './audioEngine';

const eng = (o: Partial<AudioEngineState> = {}): AudioEngineState => ({ energy: 0, hit: 0, bpm: 0, confidence: 0, beatPhase: 0, barPhase: 0, beat: 0, presence: 0, ...o });
const normal = { level: 'normal' as const, tempoLock: true };

describe('audio motion', () => {
  it('is at rest for silence: zoom 1, speed 1, no turn', () => {
    const m = motionFromEngine(eng(), normal, false);
    expect(m.zoom).toBeGreaterThan(0.99); expect(m.speed).toBeCloseTo(1); expect(m.turn).toBeCloseTo(0);
  });
  it('always moves a little while sound is playing, however quiet, and stops moving when it is not', () => {
    const quietButPlaying = motionFromEngine(eng({ energy: 0, presence: 1 }), normal, false);
    expect(quietButPlaying.speed).toBeGreaterThan(1.3);
    expect(quietButPlaying.turn).toBeGreaterThan(2);
    const none = motionFromEngine(eng({ energy: 0, presence: 0 }), normal, false);
    expect(none.speed).toBeCloseTo(1); expect(none.turn).toBeCloseTo(0);
  });
  it('a locked beat does not keep moving the picture once the sound has stopped', () => {
    const stopped = motionFromEngine(eng({ bpm: 120, confidence: 0.9, energy: 0, presence: 0, beatPhase: 0, barPhase: 0 }), normal, false);
    expect(stopped.zoom).toBeGreaterThan(0.995); expect(stopped.turn).toBeLessThan(0.5); expect(stopped.speed).toBeLessThan(1.05);
  });
  it('swells on a hit (zoom drops below 1) and speeds up with energy', () => {
    const quiet = motionFromEngine(eng({ energy: 0.1 }), normal, false);
    const loud = motionFromEngine(eng({ energy: 0.9, hit: 1 }), normal, false);
    expect(loud.zoom).toBeLessThan(quiet.zoom - 0.1);
    expect(loud.speed).toBeGreaterThan(quiet.speed + 1);
  });
  it('Off does nothing, and the levels scale each other', () => {
    const e = eng({ energy: 0.8, hit: 1 });
    const off = motionFromEngine(e, { level: 'off', tempoLock: true }, false);
    expect(off.zoom).toBeCloseTo(1); expect(off.speed).toBeCloseTo(1);
    const g = motionFromEngine(e, { level: 'gentle', tempoLock: true }, false);
    const n = motionFromEngine(e, normal, false);
    const s = motionFromEngine(e, { level: 'strong', tempoLock: true }, false);
    expect(1 - g.zoom).toBeLessThan(1 - n.zoom); expect(1 - n.zoom).toBeLessThan(1 - s.zoom);
    expect(motionGain('normal')).toBe(1); expect(MOTION_LEVELS.map(l => l.id)).toEqual(['off', 'gentle', 'normal', 'strong']);
  });
  it('Reduce flashing keeps the sharp part small but still moves', () => {
    const e = eng({ energy: 0.8, hit: 1 });
    const calm = motionFromEngine(e, normal, true), full = motionFromEngine(e, normal, false);
    expect(1 - calm.zoom).toBeLessThan((1 - full.zoom) * 0.6);
    expect(calm.speed).toBeGreaterThan(1.5);
  });
  it('with a tempo lock the pop lands on the beat even with no hit, and fades across it', () => {
    const base = { bpm: 120, confidence: 0.9, energy: 0.7, hit: 0, presence: 1 };
    const onBeat = motionFromEngine(eng({ ...base, beatPhase: 0.02 }), normal, false);
    const mid = motionFromEngine(eng({ ...base, beatPhase: 0.6 }), normal, false);
    expect(1 - onBeat.zoom).toBeGreaterThan(1 - mid.zoom + 0.05);
    expect(onBeat.locked).toBe(true);
  });
  it('without enough confidence, or with Tempo lock off, only real hits pop', () => {
    const e = eng({ bpm: 120, confidence: LOCK_CONFIDENCE - 0.1, energy: 0.7, hit: 0, beatPhase: 0, presence: 1 });
    expect(motionFromEngine(e, normal, false).locked).toBe(false);
    const confident = eng({ bpm: 120, confidence: 0.9, energy: 0.7, hit: 0, beatPhase: 0, presence: 1 });
    const off = motionFromEngine(confident, { level: 'normal', tempoLock: false }, false);
    expect(off.locked).toBe(false);
    expect(motionFromEngine(confident, normal, false).zoom).toBeLessThan(off.zoom);
  });
  it('turns the angle in a step each bar when locked', () => {
    const base = { bpm: 120, confidence: 0.9, energy: 0.5, presence: 1 };
    const start = motionFromEngine(eng({ ...base, barPhase: 0.01 }), normal, false);
    const late = motionFromEngine(eng({ ...base, barPhase: 0.8 }), normal, false);
    expect(start.turn).toBeGreaterThan(late.turn + 20);
  });
  it('every animation clock speeds up with the motion through liveSpeed', () => {
    const before = audioMotion.speed;
    audioMotion.speed = 2.5;
    expect(liveSpeed({ noiseSpeed: 1.2 }, 'noiseSpeed', 1)).toBeCloseTo(3);
    expect(liveSpeed(undefined, 'metaballSpeed', 0.8)).toBeCloseTo(2);
    audioMotion.speed = before;
    expect(NEUTRAL_MOTION.speed).toBe(1);
  });
});

describe('motion defaults', () => {
  it('starts on Strong with Tempo lock on (until the person saves a choice)', () => {
    expect(motionSettings.level).toBe('strong');
    expect(motionSettings.tempoLock).toBe(true);
  });
});
