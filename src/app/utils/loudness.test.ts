import { describe, expect, it } from 'vitest';
import { describeStereo, LoudnessMeter, toDb } from './loudness';

const RATE = 48000;
const tone = (sec: number, db: number, hz = 997, rate = RATE, shift = 0) =>
  Float32Array.from({ length: sec * rate }, (_, i) => 10 ** (db / 20) * Math.sin((2 * Math.PI * hz * i) / rate + shift));
/** Fed in uneven pieces, as frames deliver it. */
const play = (m: LoudnessMeter, l: Float32Array, r: Float32Array, rate = RATE) => { for (let i = 0, n = 700; i < l.length; i += n, n = n === 700 ? 933 : 700) m.push(l.subarray(i, i + n), r.subarray(i, i + n), rate); };

describe('LoudnessMeter', () => {
  it('reads the standard test tones: -23 dBFS on both sides is -23 LUFS, full scale on one is -3', () => {
    for (const rate of [44100, 48000]) {
      const m = new LoudnessMeter(), t = tone(5, -23, 997, rate);
      play(m, t, t, rate);
      expect(m.reading.momentary).toBeCloseTo(-23, 1);
      expect(m.reading.shortTerm).toBeCloseTo(-23, 1);
      expect(m.reading.integrated).toBeCloseTo(-23, 1);
    }
    const one = new LoudnessMeter(), t = tone(1, 0);
    play(one, t, new Float32Array(t.length));
    expect(one.reading.momentary).toBeCloseTo(-3, 1);
  });
  it('leaves quiet parts out of the song (EBU Tech 3341, case 3)', () => {
    const m = new LoudnessMeter();
    for (const [sec, db] of [[10, -36], [60, -23], [10, -36]]) { const t = tone(sec, db); play(m, t, t); }
    expect(m.reading.integrated).toBeCloseTo(-23, 1);
    expect(m.reading.shortTerm).toBeCloseTo(-36, 1);
  });
  it('waits for 3 seconds before it gives a short-term loudness', () => {
    const m = new LoudnessMeter(), t = tone(2, -20);
    play(m, t, t);
    expect(m.reading.shortTerm).toBe(-Infinity);
    expect(m.reading.momentary).toBeCloseTo(-20, 1);
  });
  it('holds the highest level until Reset, and shows overs the samples cannot', () => {
    const m = new LoudnessMeter(), loud = tone(0.1, -6), quiet = tone(2, -40);
    play(m, loud, quiet.subarray(0, loud.length)); play(m, quiet, quiet);
    expect(toDb(m.reading.peak[0])).toBeCloseTo(-6, 1);
    expect(toDb(m.reading.level[0])).toBeCloseTo(-40, 0);
    m.push(quiet, quiet, RATE, [1.4, 0.5]);
    expect(m.reading.peak[0]).toBe(1.4);
    m.reset();
    expect(m.reading.peak).toEqual([0, 0]);
    expect(m.reading.integrated).toBe(-Infinity);
  });
  it('tells mono, unrelated and opposite sides apart', () => {
    const read = (r: Float32Array) => { const m = new LoudnessMeter(); play(m, tone(2, -12), r); return m.reading; };
    const same = read(tone(2, -12)), apart = read(tone(2, -12, 997, RATE, Math.PI / 2)), opposite = read(tone(2, -12, 997, RATE, Math.PI));
    expect([same.correlation, same.width]).toEqual([expect.closeTo(1, 3), expect.closeTo(0, 2)]);
    expect([apart.correlation, apart.width]).toEqual([expect.closeTo(0, 1), expect.closeTo(0.5, 1)]);
    expect([opposite.correlation, opposite.width]).toEqual([expect.closeTo(-1, 3), expect.closeTo(1, 2)]);
  });
  it('says so in words', () => {
    const say = (r: Float32Array) => { const m = new LoudnessMeter(); play(m, tone(1, -12), r); return describeStereo(m.reading); };
    expect(say(tone(1, -12))).toBe('Mono');
    expect(say(tone(1, -20))).toBe('Mono, leans left');
    expect(say(tone(1, -4))).toBe('Mono, leans right');
    expect(say(tone(1, -12, 997, RATE, 1))).toBe('Wide');
    expect(say(tone(1, -12, 997, RATE, Math.PI))).toBe('Partly cancels out in mono');
    expect(describeStereo(new LoudnessMeter().reading)).toBe('Waiting for sound');
  });
  it('drops to nothing when the sound stops arriving, and keeps the song so far', () => {
    const m = new LoudnessMeter(), t = tone(4, -20);
    play(m, t, t); m.stop();
    expect(m.reading).toMatchObject({ active: false, level: [0, 0], momentary: -Infinity });
    expect(m.reading.integrated).toBeCloseTo(-20, 1);
  });
});
