import { describe, it, expect } from 'vitest';
import { frameSize, planSend, FRAME_MAX_WIDTH, type SendState } from './displayPhoto';

const s = (over: Partial<SendState> = {}): SendState => ({ lastSend: 0, sentVersion: -1, sentClear: false, ...over });
const base = { watched: true, hasSource: true, isLive: false, ready: true, now: 1000, version: 1 };

describe('display photo', () => {
  it('shrinks a big picture to the cap and never enlarges a small one', () => {
    expect(frameSize(1920, 1080)).toEqual({ w: FRAME_MAX_WIDTH, h: 540 });
    expect(frameSize(400, 300)).toEqual({ w: 400, h: 300 });
    expect(frameSize(0, 0)).toEqual({ w: 1, h: 1 });
  });
  it('sends nothing until an output window is listening', () => {
    expect(planSend({ ...base, watched: false, s: s() })).toBeNull();
    expect(planSend({ ...base, watched: false, hasSource: false, s: s() })).toBeNull();
  });
  it('sends a still once per version, and again for a new one', () => {
    expect(planSend({ ...base, s: s() })).toBe('frame');
    expect(planSend({ ...base, s: s({ sentVersion: 1 }) })).toBeNull();
    expect(planSend({ ...base, version: 2, s: s({ sentVersion: 1 }) })).toBe('frame');
  });
  it('sends a clip or camera about 15 times a second, and waits until it has a picture', () => {
    const live = { ...base, isLive: true, sentVersion: 1 };
    expect(planSend({ ...live, now: 1000, s: s({ lastSend: 950 }) })).toBeNull();
    expect(planSend({ ...live, now: 1000, s: s({ lastSend: 930 }) })).toBe('frame');
    expect(planSend({ ...live, ready: false, s: s() })).toBeNull();
  });
  it('tells the output once when the picture goes away', () => {
    expect(planSend({ ...base, hasSource: false, s: s() })).toBe('clear');
    expect(planSend({ ...base, hasSource: false, s: s({ sentClear: true }) })).toBeNull();
  });
});
