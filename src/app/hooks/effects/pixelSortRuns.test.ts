import { describe, expect, it } from 'vitest';
import { sortPixels, type SortSettings } from './pixelSortRuns';

const W = 64, H = 40;
const grey = (v: number) => (0xff000000 | (v << 16) | (v << 8) | v) >>> 0;
const noise = Uint32Array.from({ length: W * H }, (_, i) => grey((i * 7919) % 256));
const base: SortSettings = { axis: 'across', tones: 'lights', reach: 1, length: 1, shift: 0 };
const run = (s: Partial<SortSettings>) => { const out = new Uint32Array(W * H); sortPixels(noise, out, W, H, { ...base, ...s }); return out; };
const row = (a: Uint32Array, y: number) => [...a.slice(y * W, y * W + W)].map(p => p & 255);
const column = (a: Uint32Array, x: number) => Array.from({ length: H }, (_, y) => a[y * W + x] & 255);
const falls = (v: number[]) => v.filter((x, i) => i > 0 && x < v[i - 1]).length;
const same = (a: number[], b: number[]) => expect([...a].sort((p, q) => p - q)).toEqual([...b].sort((p, q) => p - q));

describe('pixel sort', () => {
  it('only moves pixels along their own line, dark to light', () => {
    const across = run({}), down = run({ axis: 'down' });
    for (let y = 0; y < H; y++) { same(row(across, y), row(noise, y)); expect(falls(row(across, y))).toBeLessThan(8); }
    for (let x = 0; x < W; x++) { same(column(down, x), column(noise, x)); expect(falls(column(down, x))).toBeLessThan(8); }
  });
  it('leaves the other tones where they are', () => {
    const out = run({ reach: 0.3 });
    noise.forEach((p, i) => { if ((p & 255) < 150) expect(out[i]).toBe(p); });
    expect(out).not.toEqual(noise);
    run({ tones: 'darks', reach: 0.3 }).forEach((p, i) => { if ((noise[i] & 255) > 110) expect(p).toBe(noise[i]); });
  });
  it('does nothing at no reach, and breaks more often when streaks are short', () => {
    expect(run({ reach: 0 })).toEqual(noise);
    const breaks = (length: number) => { const out = run({ length }); let n = 0; for (let y = 0; y < H; y++) n += falls(row(out, y)); return n; };
    expect(breaks(0)).toBeGreaterThan(breaks(1) * 2);
  });
});
