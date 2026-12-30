import { describe, expect, it } from 'vitest';
import { FORMS } from '../../constants/forms';
import { dialControls } from '../dials';
import { canGlide, createEvolver, createFades } from './evolve';
import type { Heard } from './hear';

const heard = (over: Partial<Heard> = {}): Heard => ({ kind: 'music', name: 'Music', character: { hard: 0, warm: 0, dark: 0, electric: 0 }, level: 0.5, bright: 0.45, busy: 0.4, drive: 0.42, part: 0, song: 0, heard: 10, ...over });
const seeded = (n = 7) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const DT = 1 / 60;
const setup = (gradient = 'waves', effects: string[] = ['bloom']) => {
  const controls = dialControls(gradient, effects), all = Object.values(controls).flat();
  return { controls, all, base: Object.fromEntries(all.map(c => [c.key, c.min > 0 && c.max / c.min >= 6 ? Math.sqrt(c.min * c.max) : (c.min + c.max) / 2])) as Record<string, number> };
};

describe('Listen moves the sliders', () => {
  it('glides: no slider ever jumps, even when a new part begins', () => {
    const { controls, all, base } = setup(), e = createEvolver(seeded());
    let before: Record<string, number> = {}, most = 0;
    for (let i = 0; i < 60 * 60; i++) {
      const { values } = e.step(DT, 'waves', controls, base, heard({ part: Math.floor(i / 900), level: i % 1800 < 900 ? 0.2 : 0.95, drive: i % 1800 < 900 ? 0.2 : 0.9 }), 1, new Set());
      for (const c of all) if (c.step < 1 && c.key in values && c.key in before) most = Math.max(most, Math.abs(values[c.key] - before[c.key]) / (c.max - c.min));
      before = values;
    }
    expect(most).toBeLessThan(0.012);
  });
  it('keeps going somewhere while the music stays the same, and stays inside each slider', () => {
    const { controls, all, base } = setup(), e = createEvolver(seeded()), seen: Record<string, number[]> = {};
    for (let i = 0; i < 60 * 90; i++) { const { values } = e.step(DT, 'waves', controls, base, heard(), 0.5, new Set()); if (i % 600 === 0) for (const k in values) (seen[k] ??= []).push(values[k]); }
    const travelled = all.filter(c => seen[c.key] && Math.max(...seen[c.key]) - Math.min(...seen[c.key]) > (c.max - c.min) * 0.05);
    expect(travelled.length).toBeGreaterThanOrEqual(3);
    for (const c of all) for (const v of seen[c.key] ?? []) { expect(v).toBeGreaterThanOrEqual(c.min - 1e-6); expect(v).toBeLessThanOrEqual(c.max + 1e-6); }
  });
  it('goes faster when the music is stronger', () => {
    const run = (drive: number, level: number) => { const { controls, base } = setup(), e = createEvolver(seeded()); let v = 0; for (let i = 0; i < 60 * 30; i++) v = e.step(DT, 'waves', controls, base, heard({ drive, level }), 0.5, new Set()).values.vcrPlaybackSpeed; return v; };
    expect(run(0.85, 0.9)).toBeGreaterThan(run(0.15, 0.2) * 1.3);
  });
  it('leaves a slider to the hand that moved it, and takes a whole new look as it comes', () => {
    const { controls, base } = setup(), e = createEvolver(seeded()), held = new Set<string>();
    for (let i = 0; i < 300; i++) e.step(DT, 'waves', controls, base, heard(), 0.5, held);
    expect('fieldScale' in e.step(DT, 'waves', controls, { ...base, fieldScale: base.fieldScale * 1.2 }, heard(), 0.5, held).values).toBe(false);
    expect([...held]).toEqual(['fieldScale']);
    const other = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v * 1.1])), next = e.step(DT, 'waves', controls, other, heard(), 0.5, held).values;
    expect(next.vcrPlaybackSpeed).toBeCloseTo(other.vcrPlaybackSpeed, 1);
    e.step(DT, 'smoke', dialControls('smoke', []), base, heard(), 0.5, held);
    expect(held.size).toBe(0);
  });
  it('holds still when nobody is playing, and where it is asked to', () => {
    const { controls, base } = setup(), e = createEvolver(seeded());
    for (let i = 0; i < 1200; i++) e.step(DT, 'waves', controls, base, heard({ level: 0.9 }), 0.5, new Set());
    const a = e.step(DT, 'waves', controls, base, heard({ level: 0.1 }), 0.5, new Set(), () => true).values;
    for (let i = 0; i < 600; i++) e.step(DT, 'waves', controls, base, heard({ level: 0.1 }), 0.5, new Set(), () => true);
    expect(e.step(DT, 'waves', controls, base, heard({ level: 0.1 }), 0.5, new Set(), () => true).values).toEqual(a);
    let b: Record<string, number> = {}, c = b;
    for (let i = 0; i < 1800; i++) { c = b; b = e.step(DT, 'waves', controls, base, heard({ kind: 'talk' }), 0.5, new Set()).values; }
    expect(b.vcrPlaybackSpeed).toBeCloseTo(c.vcrPlaybackSpeed, 4);
  });
  it('has something to slide on every gradient', () => {
    const still = FORMS.flatMap(f => f.items).filter(g => Object.values(dialControls(g, [])).flat().filter(canGlide).length < 2);
    expect(still).toEqual([]);
  });
});

describe('Listen fades effects', () => {
  it('brings one in from nothing and lets another go, with no flash at either end', () => {
    const f = createFades(1);
    f.in('bloom'); f.out('film');
    let last = f.step(0, ['film', 'bloom']).weights;
    expect(last).toEqual({ bloom: 0, film: 1 });
    let gone: string[] = [];
    for (let i = 0; i < 61; i++) { const s = f.step(DT, ['film', 'bloom']); expect(Math.abs((s.weights.film ?? 0) - last.film)).toBeLessThan(0.05); last = { film: 0, ...s.weights }; gone = s.gone; }
    expect(gone).toEqual(['film']);
    expect(f.step(DT, ['film', 'bloom']).weights).toEqual({ film: 0 }); // still drawn at nothing until it is off
    expect(f.step(DT, ['bloom']).weights).toEqual({});
    expect(f.busy).toBe(false);
  });
});
