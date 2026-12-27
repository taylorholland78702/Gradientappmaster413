import { describe, expect, it } from 'vitest';
import { EQ_COLUMNS, EQ_MAX_HZ, EQ_MIN_HZ, EQ_SPOTS, columnsOf, createReactor, eqBand, eqLabel, eqReceive, eqValue, fitWindow, hzToPlace, parseEq, placeToHz, spotOf, stepReactor, type EqReaction } from './eqReact';
import { amountToPercent, hasSoundlessSource, moveSetting, percentToAmount } from './modSources';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { compactLook } from './shareLink';
import { sanitizeSnapshot } from './sanitizeSnapshot';

const FRAME = 1000 / 60;
const column = (hz: number) => Math.floor(hzToPlace(hz) * EQ_COLUMNS);
/** Plays `seconds` of sound at 60 frames a second. `loud(hz, t)` is how loud each part is, 0 to 1. Returns what the slider did. */
function play(reaction: EqReaction, seconds: number, loud: (hz: number, ms: number) => number) {
  const r = createReactor(reaction), out: number[] = [], rows: Float32Array[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    rows.push(Float32Array.from({ length: EQ_COLUMNS }, (_, c) => loud(placeToHz((c + 0.5) / EQ_COLUMNS), i * FRAME)));
    stepReactor(r, rows[i], rows[Math.max(0, i - 3)], FRAME);
    out.push(r.out);
  }
  return out;
}
const kicks = (hz: number, ms: number) => (hz > 40 && hz < 130 ? 0.9 * Math.exp(-(ms % 500) / 90) : 0.05);
const jumps = (out: number[]) => out.filter((v, i) => i > 0 && v > 0.5 && out[i - 1] <= 0.5).length;
const kick: EqReaction = { lo: 45, hi: 130, follow: 'hit', attack: 5, release: 350 };

describe('a slider that follows part of the sound', () => {
  it('jumps on each kick when its window is on the kick, and stays put when it is elsewhere', () => {
    expect(jumps(play(kick, 4, kicks))).toBeGreaterThanOrEqual(7);
    expect(jumps(play(kick, 4, kicks))).toBeLessThanOrEqual(8);
    expect(Math.max(...play({ ...kick, lo: 5000, hi: 12000 }, 4, kicks))).toBeLessThan(0.05);
  });

  it('ignores a steady tone on hits, and follows it on level', () => {
    const drone = () => 0.6;
    expect(jumps(play(kick, 4, drone).slice(30))).toBe(0);
    expect(play({ ...kick, follow: 'level' }, 4, drone).at(-1)).toBeGreaterThan(0.8);
  });

  it('is slower with a longer attack and stays longer with a longer release', () => {
    const after = (r: Partial<EqReaction>, ms: number) => play({ ...kick, ...r }, 0.6 + 0.5, (hz, t) => (t < 500 ? 0.02 : kicks(hz, t)))[Math.round((500 + ms) / FRAME)];
    expect(after({ attack: 300 }, 80)).toBeLessThan(after({ attack: 5 }, 80));
    expect(after({ release: 1500 }, 400)).toBeGreaterThan(after({ release: 100 }, 400) + 0.2);
  });

  it('settles to nothing in silence', () => {
    for (const follow of ['hit', 'level'] as const) expect(play({ ...kick, follow }, 4, (hz, t) => (t < 1500 ? kicks(hz, t) : 0)).at(-1)).toBeLessThan(0.01);
  });

  it('hears a frequency where the spectrum shows it', () => {
    for (const hz of [60, 440, 3000, 12000]) {
      const bytes = new Uint8Array(1024); bytes[Math.round(hz / (44100 / 2) * 1024)] = 255;
      const cols = columnsOf(bytes, 44100), top = cols.indexOf(Math.max(...cols));
      expect(Math.abs(top - column(hz)), String(hz)).toBeLessThanOrEqual(2);
    }
  });
});

describe('the window', () => {
  it('stays inside the spectrum and never closes', () => {
    for (const [lo, hi] of [[1, 5], [100, 100], [9000, 200], [19999, 30000], [NaN, 50]]) for (const edge of ['lo', 'hi'] as const) {
      const w = fitWindow(lo, hi, edge);
      expect(w.lo).toBeGreaterThanOrEqual(EQ_MIN_HZ); expect(w.hi).toBeLessThanOrEqual(EQ_MAX_HZ); expect(w.hi / w.lo).toBeGreaterThan(1.2);
    }
    // The edge that is not being dragged stays where it is.
    expect(fitWindow(900, 500, 'lo').hi).toBe(500);
    expect(fitWindow(900, 500, 'hi').lo).toBe(900);
  });

  it('is written into a band and read back, and bad ones are left alone', () => {
    for (const s of EQ_SPOTS) { const r = { ...kick, lo: s.lo, hi: s.hi }; expect(parseEq(eqBand(r))).toEqual(r); expect(spotOf(r)).toBe(s.id); expect(eqLabel(r)).toBe(s.label); }
    expect(EQ_SPOTS.length % 2).toBe(0);
    for (const bad of ['eq:', 'eq:0:10:hit:5:5', 'eq:500:100:hit:5:300', 'eq:a:b', 'sub']) expect(parseEq(bad)).toBeNull();
    expect(parseEq('eq:45:130:hit:-9:999999')).toMatchObject({ attack: 0, release: 2000 });
  });

  it('works without the Audio Reactive switch and travels in a share link', () => {
    const audioBindings = [{ id: 'a', param: 'halftoneSize', band: eqBand(kick), amount: 1 }];
    expect(hasSoundlessSource(audioBindings)).toBe(true);
    expect(sanitizeSnapshot(compactLook({ gradientType: 'radial', activeEffects: ['halftone'], audioBindings }))).toMatchObject({ audioBindings });
  });
});

describe('the output window', () => {
  it('moves with what the main window sends it', () => {
    const band = eqBand(kick);
    expect(eqValue(band)).toBe(0);
    eqReceive({ [band]: 0.7 });
    expect(eqValue(band)).toBeCloseTo(0.7);
    expect(eqValue(eqBand({ ...kick, lo: 60 }))).toBe(0);
  });
});

describe('the amount', () => {
  it('is a share of every slider', () => {
    for (const p of MODULATABLE_PARAMS) for (const pct of [-100, -35, 40, 100]) expect(amountToPercent(p.key, percentToAmount(p.key, pct)), p.key).toBe(pct);
  });
  it('keeps a slider that swings both ways between its ends', () => {
    const p = MODULATABLE_PARAMS.find(x => x.key === 'halftoneSize')!, quiet = { sub: 0, mids: 0, treble: 0, energy: 0 };
    const at = Array.from({ length: 50 }, (_, i) => moveSetting({ param: p.key, band: 'lfo:sine:1:both', amount: percentToAmount(p.key, 100) }, p.key, 10, 10, quiet, i / 50));
    expect(Math.min(...at)).toBeGreaterThanOrEqual(p.min); expect(Math.max(...at)).toBeLessThanOrEqual(p.max);
    expect(Math.max(...at)).toBeGreaterThan(10);
  });
});
