import { describe, expect, it } from 'vitest';
import { HostTape, wavHeader } from './hostTape';

// 1000 samples a second makes one sample a millisecond.
const RATE = 1000;
const batch = (n: number, v = 0.5) => Float32Array.from({ length: n * 2 }, (_, i) => (i % 2 ? -v : v));
const framesOf = (b: Blob | null) => (b ? (b.size - 44) / 4 : 0);

describe('HostTape', () => {
  it('keeps the sound of the take and nothing from before it', () => {
    const t = new HostTape();
    for (let at = 0; at <= 3000; at += 20) t.push(batch(20), RATE, at);
    t.start(0);
    for (let at = 3020; at <= 5000; at += 20) t.push(batch(20), RATE, at);
    expect(framesOf(t.stop())).toBe(2000);
  });
  it('reaches back by the Sync delay', () => {
    const t = new HostTape();
    for (let at = 0; at <= 3000; at += 20) t.push(batch(20), RATE, at);
    t.start(300);
    for (let at = 3020; at <= 4000; at += 20) t.push(batch(20), RATE, at);
    expect(framesOf(t.stop())).toBe(1300);
  });
  it('turns a pause into silence of the same length', () => {
    const t = new HostTape();
    t.push(batch(20), RATE, 0); t.start(0);
    for (let at = 20; at <= 1000; at += 20) t.push(batch(20), RATE, at);
    for (let at = 1020; at <= 2000; at += 20) t.push(batch(0), RATE, at);
    for (let at = 2020; at <= 3000; at += 20) t.push(batch(20), RATE, at);
    expect(framesOf(t.stop())).toBe(3000);
  });
  it('leaves uneven helpings alone', () => {
    const t = new HostTape();
    t.push(batch(20), RATE, 0); t.start(0);
    for (let at = 20; at <= 2000; at += 20) t.push(batch(at % 200 ? 0 : 200), RATE, at);
    expect(framesOf(t.stop())).toBe(2000);
  });
  it('does not grow when a song is rendered faster than it plays', () => {
    const t = new HostTape();
    t.push(batch(20), RATE, 0); t.start(0);
    for (let at = 20; at <= 1000; at += 20) t.push(batch(400), RATE, at);
    expect(framesOf(t.stop())).toBeLessThanOrEqual(2000);
  });
  it('gives nothing for a silent take, or without one', () => {
    const t = new HostTape();
    expect(t.stop()).toBeNull();
    t.push(batch(20, 0), RATE, 0); t.start(0); t.push(batch(20, 0), RATE, 20);
    expect(t.stop()).toBeNull();
  });
  it('writes a 16-bit stereo header', () => {
    const h = new DataView(wavHeader(400, 44100));
    expect([h.getUint32(4, true), h.getUint16(22, true), h.getUint32(24, true), h.getUint32(28, true), h.getUint32(40, true)]).toEqual([436, 2, 44100, 176400, 400]);
  });
});
