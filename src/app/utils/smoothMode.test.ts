import { afterEach, describe, expect, it } from 'vitest';
import { createSmoothController, holdFullDetail, setSmoothMode, smoothNeedsDraw, smoothScale, smoothTick, type SmoothController } from './smoothMode';
import { exportSizing } from './exportSizing';

/** Runs `ms` of drawing on a device that needs `fixed` + `pixels` x detail² per frame, never faster than the screen's 16.7. */
const run = (c: SmoothController, ms: number, fixed: number, pixels: number, screen = 16.7) => {
  const seen: number[] = [];
  for (let t = 0; t < ms;) { const gap = Math.max(screen, fixed + pixels * c.scale ** 2); c.sample(gap); t += gap; if (seen.at(-1) !== c.scale) seen.push(c.scale); }
  return seen;
};
describe('smooth mode decisions', () => {
  it('leaves a look alone that draws well, on a phone saving power too', () => {
    expect(run(createSmoothController(), 20000, 5, 10)).toEqual([1]);
    expect(run(createSmoothController(), 20000, 5, 10, 33.4)).toEqual([1]);
  });
  it('lowers the detail until it moves well', () => {
    const c = createSmoothController();
    run(c, 6000, 5, 50);
    expect(c.scale).toBe(0.8);
    const slower = createSmoothController();
    run(slower, 8000, 10, 100);
    expect(slower.scale).toBe(0.5);
  });
  it('gives the detail back when less of it does not help', () => {
    const c = createSmoothController();
    expect(run(c, 30000, 60, 2)).toEqual([1, 0.8, 1]);
  });
  it('goes back up when there is room, and tries less often each time it fails', () => {
    const c = createSmoothController();
    run(c, 4000, 5, 50);
    run(c, 30000, 5, 10);
    expect(c.scale).toBe(1);
    const d = createSmoothController();
    run(d, 4000, 5, 50);
    const early = run(d, 60000, 5, 50).length, late = run(d, 60000, 5, 50).length;
    expect(late).toBeLessThan(early);
  });
  it('ignores stalls', () => {
    const c = createSmoothController();
    for (let i = 0; i < 50; i++) c.sample(5000);
    expect(c.scale).toBe(1);
  });
});
describe('smooth mode', () => {
  afterEach(() => { exportSizing.multiplier = 0; setSmoothMode(true); });
  const slow = (look: string, frames = 60) => { let t = 1; for (let i = 0; i < frames; i++) { smoothScale(look); smoothTick(t += 90 * smoothScale(look) ** 2, true); } };
  it('remembers each look, and can be turned off', () => {
    slow('a');
    expect(smoothScale('a')).toBeLessThan(1);
    expect(smoothScale('b')).toBe(1);
    expect(smoothScale('a')).toBeLessThan(1);
    setSmoothMode(false);
    expect(smoothNeedsDraw()).toBe(true);
    expect(smoothScale('a')).toBe(1);
  });
  it('draws in full while a GIF is made, and learns nothing from an export', () => {
    slow('c');
    const low = smoothScale('c'), release = holdFullDetail();
    expect(smoothNeedsDraw()).toBe(true);
    expect(smoothScale('c')).toBe(1);
    release(); release();
    expect(smoothScale('c')).toBe(low);
    exportSizing.multiplier = 4;
    slow('d');
    exportSizing.multiplier = 0;
    expect(smoothScale('d')).toBe(1);
  });
});
