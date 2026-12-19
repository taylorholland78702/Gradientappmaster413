import { describe, it, expect } from 'vitest';
import { VIDEO_TARGETS, videoTargetById, targetMultiplier, estimateTakeMegabytes, INSTAGRAM_VIDEO, TAKE_LENGTHS, centerCrop } from './exportOptions';
import { instagramEncoderCandidates, fadeLevel } from '../utils/videoEncoding';

describe('Instagram video outputs', () => {
  it('offers the screen shape, a 1080 square and a 1080 x 1350 portrait, with even sizes', () => {
    expect(VIDEO_TARGETS.map(t => t.id)).toEqual(['screen', 'ig-square', 'ig-portrait', 'reel']);
    expect(videoTargetById('ig-square')).toMatchObject({ w: 1080, h: 1080 });
    expect(videoTargetById('ig-portrait')).toMatchObject({ w: 1080, h: 1350 });
    for (const t of VIDEO_TARGETS) { expect(t.w % 2).toBe(0); expect(t.h % 2).toBe(0); }
    expect(videoTargetById('nonsense').id).toBe('screen');
  });

  it('9:16 is really 9:16 and fits H.264 level 4.2', () => {
    const t = videoTargetById('reel');
    expect(t).toMatchObject({ w: 1080, h: 1920 });
    expect(t.w / t.h).toBeCloseTo(9 / 16, 6);
    expect((t.w / 16) * (t.h / 16)).toBeLessThanOrEqual(8192);
    expect(VIDEO_TARGETS.length % 2).toBe(0);
  });

  it('fades rise from black, hold, then fall to black', () => {
    expect(fadeLevel(0, 2, 2, 20)).toBe(0);
    expect(fadeLevel(1, 2, 2, 20)).toBeCloseTo(0.5);
    expect(fadeLevel(10, 2, 2, 20)).toBe(1);
    expect(fadeLevel(19, 2, 2, 20)).toBeCloseTo(0.5);
    expect(fadeLevel(20, 2, 2, 20)).toBe(0);
    expect(fadeLevel(0, 0, 0, 20)).toBe(1);
    expect(fadeLevel(20, 0, 0, 20)).toBe(1);
  });

  it('4:5 is really 4:5', () => {
    const t = videoTargetById('ig-portrait');
    expect(t.w / t.h).toBeCloseTo(4 / 5, 6);
  });

  it('renders the canvas big enough that the crop is never scaled up', () => {
    for (const [w, h] of [[1920, 1080], [1280, 720], [800, 1200], [390, 844], [1000, 1000]]) {
      for (const id of ['ig-square', 'ig-portrait', 'reel'] as const) {
        const t = videoTargetById(id);
        const mult = targetMultiplier(w, h, t.w, t.h);
        const crop = centerCrop(w * mult, h * mult, t.w / t.h);
        expect(crop.w, `${w}x${h} ${id} width`).toBeGreaterThanOrEqual(t.w - 0.01);
        expect(crop.h, `${w}x${h} ${id} height`).toBeGreaterThanOrEqual(t.h - 0.01);
      }
    }
  });

  it('encodes H.264 at the exact size and the Instagram rate, High profile first', () => {
    const list = instagramEncoderCandidates(1080, 1350);
    expect(list.length).toBeGreaterThan(2);
    expect(list[0]).toMatchObject({ codec: 'avc1.64002a', width: 1080, height: 1350, framerate: 30, bitrate: INSTAGRAM_VIDEO.videoBitrate });
    for (const c of list) { expect(c.codec).toMatch(/^avc1\./); expect(c.width).toBe(1080); expect(c.height).toBe(1350); }
  });

  it('estimates file size from the bitrate', () => {
    expect(estimateTakeMegabytes(30)).toBe(46);
    expect(estimateTakeMegabytes(30, false)).toBe(45);
    expect(estimateTakeMegabytes(90)).toBeLessThan(150);
  });

  it('auto-stop lengths start at manual and ascend', () => {
    expect(TAKE_LENGTHS[0]).toBe(0);
    expect([...TAKE_LENGTHS].slice(1)).toEqual([...TAKE_LENGTHS].slice(1).sort((a, b) => a - b));
  });
});

import { audioShiftPlan, AUDIO_OFFSETS_MS } from '../utils/videoEncoding';
describe('audio sync offset', () => {
  it('delaying adds leading silence, advancing drops leading frames, zero leaves it alone', () => {
    expect(audioShiftPlan(48000, 48000, 0)).toEqual({ pad: 0, skip: 0, outFrames: 48000 });
    expect(audioShiftPlan(48000, 48000, 100)).toEqual({ pad: 4800, skip: 0, outFrames: 52800 });
    expect(audioShiftPlan(48000, 48000, -100)).toEqual({ pad: 0, skip: 4800, outFrames: 43200 });
  });
  it('never drops more than there is', () => {
    expect(audioShiftPlan(1000, 48000, -300).outFrames).toBe(0);
  });
  it('offers zero and a few steps each way', () => {
    expect(AUDIO_OFFSETS_MS).toContain(0);
    expect(AUDIO_OFFSETS_MS.some(n => n < 0)).toBe(true);
    expect(AUDIO_OFFSETS_MS.some(n => n > 0)).toBe(true);
  });
});
