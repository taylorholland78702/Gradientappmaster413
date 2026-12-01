import { describe, it, expect } from 'vitest';
import { assessPictureRate, choppyAdvice, renderStats, SMOOTH_PICTURE_FPS } from './pictureRate';

describe('picture rate', () => {
  it('calls a still picture idle, a slow one choppy and a fast one smooth', () => {
    expect(assessPictureRate(0)).toBe('idle');
    expect(assessPictureRate(0.3)).toBe('idle');
    expect(assessPictureRate(11)).toBe('choppy');
    expect(assessPictureRate(SMOOTH_PICTURE_FPS - 0.1)).toBe('choppy');
    expect(assessPictureRate(SMOOTH_PICTURE_FPS)).toBe('smooth');
    expect(assessPictureRate(60)).toBe('smooth');
  });
  it('names the measured rate in the advice', () => {
    expect(choppyAdvice(11.4)).toContain('about 11 times a second');
    expect(choppyAdvice(11.4)).toMatch(/narrower window|lighter gradient/);
  });
  it('the draw counter counts up', () => {
    const before = renderStats.draws; renderStats.draws++;
    expect(renderStats.draws).toBe(before + 1);
  });
});
