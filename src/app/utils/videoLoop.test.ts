import { describe, it, expect } from 'vitest';
import { loopFrameSize, loopStep, LOOP_SETTLE_SEC, nearestHeld, videoLoopBlend, loopFilter } from './videoLoop';
import { VIDEO_LOOP_LENGTHS } from '../hooks/useGifLoop';

describe('a looping video', () => {
  it('offers an even number of lengths, off first, and fades over at most a third', () => {
    expect(VIDEO_LOOP_LENGTHS.length % 2).toBe(0);
    expect(VIDEO_LOOP_LENGTHS[0]).toBe(0);
    for (const n of VIDEO_LOOP_LENGTHS.slice(1)) for (const phone of [true, false]) expect(videoLoopBlend(n, phone)).toBeLessThanOrEqual(n / 3);
    expect(videoLoopBlend(5, true)).toBe(0.5);
  });
  it('ends on the frame that came just before its first one, at uneven frame times too', () => {
    const len = 5, blend = 1, held: { t: number }[] = [], out: { at: number; mix: number; over?: number; t: number }[] = [];
    let base: number | null = null, ended = false;
    for (let i = 0, t = 0; i < 1000 && !ended; i++, t += i % 3 ? 0.033 : 0.041) {
      const s = loopStep(t, base, len, blend);
      if (s.do === 'hold') held.push({ t });
      if (s.do === 'end') ended = true;
      if (s.do === 'encode') { base ??= t; out.push({ at: s.at, mix: s.mix, over: nearestHeld(held, s.heldAt)?.t, t }); }
    }
    expect(ended).toBe(true);
    expect(held[0].t).toBeGreaterThanOrEqual(LOOP_SETTLE_SEC);
    expect(out[0]).toMatchObject({ at: 0, mix: 0 });
    const last = out[out.length - 1];
    expect(last.at).toBeLessThan(len);
    expect(last.at).toBeGreaterThan(len - 0.05);
    expect(last.mix).toBeGreaterThan(0.95);
    expect(out[0].t - last.over!).toBeLessThan(0.09);
    expect(out.every((o, i) => i === 0 || o.at > out[i - 1].at)).toBe(true);
    expect(out.filter(o => o.mix > 0).every(o => o.at >= len - blend)).toBe(true);
  });
  it('keeps the shape of the screen, with even sides', () => {
    expect(loopFrameSize(1920, 1080)).toEqual({ w: 1920, h: 1080 });
    const p = loopFrameSize(390, 664);
    expect(p.h).toBe(1920);
    expect(p.w % 2).toBe(0);
    expect(p.w / p.h).toBeCloseTo(390 / 664, 2);
  });
  it('joins in ffmpeg on whole frames', () => {
    expect(loopFilter(5, 0.5, 30)).toContain('offset=4.5');
  });
});
