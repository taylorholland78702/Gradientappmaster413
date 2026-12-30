import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { beatNow, isPicturePaused, pauseReceive, pauseSend, pictureNow, setPicturePaused } from './pictureClock';
import { lfoBand, modLevel } from './modSources';
import { moveClock } from './sliderMoves';

let now = 1000;
beforeEach(() => { now = 1000; vi.spyOn(performance, 'now').mockImplementation(() => now); pauseReceive({ at: null, lost: 0 }); });
afterEach(() => { setPicturePaused(false); vi.restoreAllMocks(); });
const levels = { sub: 0, mids: 0, treble: 0, energy: 0 };

describe('the picture clock', () => {
  it('stands still while paused and carries on without a jump', () => {
    setPicturePaused(true);
    now = 6000;
    expect([isPicturePaused(), pictureNow(), beatNow()]).toEqual([true, 1000, 1000]);
    setPicturePaused(false);
    expect([isPicturePaused(), pictureNow(), beatNow()]).toEqual([false, 1000, 6000]);
    now = 6100;
    expect(pictureNow()).toBe(1100);
  });
  it('holds LFOs and recorded slider moves, which then carry on from the same place', () => {
    const lfo = () => modLevel(lfoBand('saw', 0.25), levels, beatNow() / 1000);
    const before = [lfo(), moveClock()];
    setPicturePaused(true);
    now = 2500;
    expect([lfo(), moveClock()]).toEqual(before);
    setPicturePaused(false);
    expect(lfo()).toBeCloseTo(before[0], 9);
    expect(moveClock()).toBeCloseTo(before[1], 3);
  });
  it('gives another window the same moment', () => {
    setPicturePaused(true);
    now = 3000;
    const sent = pauseSend();
    setPicturePaused(false);
    now = 9000;
    pauseReceive(sent);
    expect([isPicturePaused(), pictureNow()]).toEqual([true, 1000]);
    pauseReceive({ at: null, lost: 2000 });
    expect([isPicturePaused(), pictureNow()]).toEqual([false, 7000]);
  });
});

// A clock read straight from the browser inside an effect would keep running while the picture is paused.
describe('effects read the picture clock', () => {
  const files = import.meta.glob(['../hooks/effects/*.ts', '../hooks/layers/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  it('none keeps its own time', () => {
    const own = Object.entries(files).filter(([f, s]) => !/\.test\.ts$|workerAutoEffect/.test(f) && /performance\.now\(|Date\.now\(/.test(s)).map(([f]) => f);
    expect(own).toEqual([]);
  });
  it('none steps on by itself each time it is drawn, which a slider moved while paused would show', () => {
    const steps = Object.entries(files).flatMap(([f, t]) => t.split('\n').filter(l => /^\s*(\w+Time|\w+Ref\.current) \+= /.test(l)).map(l => `${f}: ${l.trim()}`));
    expect(steps).toEqual([]);
  });
});
