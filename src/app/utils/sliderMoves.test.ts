import { describe, expect, it } from 'vitest';
import { endMoveTake, joinSec, moveBand, moveClock, moveRate, startMoveTake, movePlace, moveValue, parseMove, recordMove, type SliderMove } from './sliderMoves';
import { hasSoundlessSource, LFO_SHAPES, LFO_SYNC_RATES, lfoBand, lfoSyncBand, modLevel } from './modSources';
import { applyAudioBindings } from '../hooks/useCanvasDraw';
import { compactLook } from './shareLink';
import { sanitizeSnapshot } from './sanitizeSnapshot';

const drag = (seconds: number, f: (x: number) => number) => Array.from({ length: Math.round(seconds * 60) + 1 }, (_, i) => ({ t: i / 60, v: f(i / 60 / seconds) }));
const quiet = { sub: 0, mids: 0, treble: 0, energy: 0 };

describe('a recorded slider move', () => {
  const clock = 1_790_000_000.25;
  const m = recordMove(drag(4, x => 10 + 30 * Math.sin(x * Math.PI)), 4, false, clock)!;

  it('keeps the length, the range and the shape', () => {
    expect(m.seconds).toBeCloseTo(4, 1);
    expect([m.lo, m.hi]).toEqual([10, expect.closeTo(40, 1)]);
    expect(m.places[Math.floor(m.places.length / 2)]).toBeGreaterThan(0.97);
    expect(m.places.length).toBeLessThan(60);
  });

  it('goes on from where the slider was let go', () => {
    const up = recordMove(drag(3, x => x * 5), 3, false, clock)!;
    expect(moveValue(up, clock)).toBeGreaterThan(3.9);
    expect(moveValue(up, clock + joinSec(3) * 0.99)).toBeLessThan(0.2);
  });

  it('never jumps, whichever way it repeats', () => {
    const up = recordMove(drag(3, x => x), 3, false, 0)!;
    for (const end of ['loop', 'swing'] as const) {
      let last = movePlace({ ...up, end }, 0);
      for (let t = 0; t < 12; t += 1 / 120) { const v = movePlace({ ...up, end }, t); expect(Math.abs(v - last)).toBeLessThan(0.03); last = v; }
    }
  });

  it('is written into a band and read back', () => {
    const back = parseMove(moveBand(m))!;
    expect(back.seconds).toBe(m.seconds);
    for (const t of [0, 1.3, 2.9]) expect(moveValue(back, t)).toBeCloseTo(moveValue(m, t), 1);
    expect(moveBand(recordMove(drag(20, x => Math.sin(x * 40)), 30, false, 0)!).length).toBeLessThan(420);
    for (const bad of ['move:', 'move:3:loop:0:5:1:smooth:AAAA', 'move:3:loop:0:0:1:smooth:A!', 'move:x:loop:0:0:1:smooth:AAAA', 'lfo:sine:1']) expect(parseMove(bad)).toBeNull();
  });

  it('gives a whole-number slider whole numbers', () => {
    const w = recordMove(drag(2, x => Math.round(3 + x * 9)), 2, true, 0)!;
    for (let t = 0; t < 4; t += 0.07) expect(Number.isInteger(moveValue(w, t))).toBe(true);
  });

  it('ignores a tap and a slider that stayed put', () => {
    expect(recordMove([{ t: 0, v: 1 }, { t: 0.1, v: 2 }], 0.2, false, 0)).toBeNull();
    expect(recordMove(drag(2, () => 5), 2, false, 0)).toBeNull();
    expect(recordMove([{ t: 0, v: 1 }], 3, false, 0)).toBeNull();
  });

  it('sets the value itself, whatever the slider says, and sound adds to it', () => {
    const still: SliderMove = { seconds: 2, end: 'loop', offset: 0, lo: 20, hi: 20, whole: false, places: [0, 0, 0, 0] };
    const move = { param: 'halftoneSize', band: moveBand(still), amount: 1 };
    expect(hasSoundlessSource([move])).toBe(true);
    expect(modLevel(move.band, quiet, 0)).toBe(0);
    const at = (base: number, list: object[]) => { const t: Record<string, number> = { halftoneSize: base }; applyAudioBindings(t, list as never, { ...quiet, sub: 1 }, 0); return t.halftoneSize; };
    expect([at(5, [move]), at(12, [move])]).toEqual([20, 20]);
    expect(at(10, [{ ...move, amount: 0.5 }])).toBe(15);
    const sub = { param: 'halftoneSize', band: 'sub', amount: 1 };
    expect(at(5, [sub, move])).toBeCloseTo(at(5, [move, sub]));
    // A made-up link cannot push a setting past its range.
    expect(at(5, [{ ...move, band: moveBand({ ...still, lo: 1e9, hi: 1e9 }) }])).toBeLessThan(1000);
  });

  it('travels in a share link with nothing else turned on', () => {
    const audioBindings = [{ id: 'a', param: 'halftoneSize', band: moveBand(m), amount: 1 }];
    const small = compactLook({ gradientType: 'radial', activeEffects: ['halftone'], audioBindings, isAudioReactive: false });
    expect(sanitizeSnapshot(small)).toMatchObject({ audioBindings });
  });

  it('fits a whole number of repeats into a looping clip, with the least change of speed', () => {
    const base = recordMove(drag(3, x => x), 3, false, 0)!;
    for (const end of ['loop', 'swing'] as const) for (const seconds of [0.7, 1.9, 3.4, 4.9, 7, 9.5]) for (const sec of [3, 5, 8, 10, 15]) {
      const move = { ...base, seconds, end }, cycle = end === 'swing' ? seconds * 2 : seconds, rate = moveRate(move, sec);
      if (cycle > sec * 2) { expect(rate).toBe(1); continue; }
      expect(rate).toBeLessThanOrEqual(2); expect(rate).toBeGreaterThan(0.7);
      startMoveTake(sec);
      const from = moveClock();
      for (const t of [0.1, 0.9, 1.7]) expect(movePlace(move, from + t + sec)).toBeCloseTo(movePlace(move, from + t), 3);
      endMoveTake();
    }
  });

  it('follows the frames of a GIF, then goes back to the clock', () => {
    let at = 0;
    startMoveTake(5, () => at);
    const from = moveClock(); at = 2;
    expect(moveClock()).toBeCloseTo(from + 2);
    endMoveTake();
    expect(Math.abs(moveClock() - (performance.timeOrigin + performance.now()) / 1000)).toBeLessThan(0.1);
  });

  it('brings every LFO back to where it began in a looping clip', () => {
    for (const { id: shape } of LFO_SHAPES) for (const sec of [3, 5, 8, 10, 15]) {
      const bands = [0.07, 0.25, 0.3, 0.9, 1.35, 7.7].map(hz => ({ band: lfoBand(shape, hz), perSec: hz }))
        // 120 beats a minute, half a bar a second, until a tempo is heard.
        .concat(LFO_SYNC_RATES.map(r => ({ band: lfoSyncBand(shape, r.cycles), perSec: r.cycles / 2 })));
      for (const { band, perSec } of bands) {
        if (sec * perSec < (shape === 'steps' ? 1 : 0.5)) continue;
        let at = 0; const t0 = 1234.56;
        const read = (t: number) => { at = t; return modLevel(band, quiet, t0 + t); };
        startMoveTake(sec, () => at);
        const early = [0, 0.13, 0.41, 0.77].map(read), late = [0, 0.13, 0.41, 0.77].map(t => read(t + sec));
        const all = Array.from({ length: 400 }, (_, i) => read(i / 400 * sec));
        endMoveTake();
        // Square and Steps jump; a moment that lands right on a jump may fall on either side of it.
        const off = late.filter((v, i) => Math.abs(v - early[i]) > 1e-3).length;
        expect(off, `${band} in ${sec} s`).toBe(0);
        expect(Math.max(...all) - Math.min(...all), `${band} in ${sec} s moves`).toBeGreaterThan(0.01);
      }
    }
  });

  it('starts a clip without a jump and leaves a very slow LFO alone', () => {
    let at = 0;
    const band = lfoBand('sine', 0.3), before = modLevel(band, quiet, 100);
    startMoveTake(5, () => at);
    expect(modLevel(band, quiet, 100)).toBeCloseTo(before);
    const slow = lfoBand('sine', 0.02);
    const during = modLevel(slow, quiet, 104);
    endMoveTake();
    expect(during).toBeCloseTo(modLevel(slow, quiet, 104));
  });
});
