import { describe, expect, it } from 'vitest';
import { appAddress, base64Pieces, decodeSamples, editedPart, IS_PLUGIN, splitSides, tempoAt } from './pluginHost';
import { HostAnalyser } from './hostAnalyser';

const tone = (hz: number, n: number, rate = 48000, amp = 0.5) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / rate));

describe('pluginHost', () => {
  it('does nothing on the web', () => {
    expect(IS_PLUGIN).toBe(false);
    expect(appAddress()).toBe(window.location.origin + window.location.pathname);
  });
  it('reads 16-bit little-endian samples', () => {
    expect([...decodeSamples(btoa(String.fromCharCode(0, 0, 0, 0x40, 0, 0x80, 0xff, 0x7f)))]).toEqual([0, 0.5, -1, 32767 / 32768]);
  });
  it('takes the two sides apart', () => {
    expect(splitSides(new Float32Array([1, 0, 0.5, -0.5])).map(s => [...s])).toEqual([[1, 0.5], [0, -0.5], [0.5, 0]]);
  });
  it('carries the song position forward, and gives none when it is stopped or no longer reported', () => {
    const t = { bpm: 120, playing: true, ppq: 9, bar: 8, perBar: 4, at: 1000 };
    expect(tempoAt(t, 1000)).toEqual({ bpm: 120, beatPhase: 0, barPhase: 0.25 });
    expect(tempoAt(t, 1250)).toEqual({ bpm: 120, beatPhase: 0.5, barPhase: 0.375 });
    expect(tempoAt({ ...t, bar: 9, perBar: 3 }, 1000)?.barPhase).toBe(0);
    expect(tempoAt({ ...t, playing: false }, 1000)).toBeNull();
    expect(tempoAt({ ...t, bpm: 0 }, 1000)).toBeNull();
    expect(tempoAt(t, 1600)).toBeNull();
  });
  it('tells an edit from a look that is only moving', () => {
    const a = { gradientAngle: 1, noiseAnimTime: 2, zoom: 1, bloomRadius: 4 };
    expect(editedPart({ ...a, gradientAngle: 9, noiseAnimTime: 8, zoom: 2 })).toBe(editedPart(a));
    expect(editedPart({ ...a, bloomRadius: 5 })).not.toBe(editedPart(a));
  });
  it('hands a file over in pieces that decode one by one', async () => {
    const bytes = Uint8Array.from({ length: 1000 }, (_, i) => i % 256);
    // jsdom's Blob cannot be read as bytes, so this stands in for one
    const blob = { size: bytes.length, slice: (a: number, b: number) => ({ arrayBuffer: async () => bytes.slice(a, b).buffer }) } as unknown as Blob;
    let back = '', pieces = 0;
    for await (const p of base64Pieces(blob, 300)) { back += atob(p); pieces++; }
    expect(pieces).toBe(4);
    expect(Uint8Array.from(back, c => c.charCodeAt(0))).toEqual(bytes);
  });
});

describe('HostAnalyser', () => {
  const make = (delay = 0) => { let now = 0; const a = new HostAnalyser(() => now, () => delay); return { a, at: (t: number) => { now = t; } }; };
  it('finds a tone where it is, as loud as a Web Audio analyser says', () => {
    const { a } = make();
    // Exactly on bin 32, at half volume: the window's 0.42 and the split into two halves give 20 log10(0.5 * 0.42 / 2) dB
    const hz = (32 * 48000) / 2048;
    for (let i = 0; i < 5; i++) a.write(tone(hz, 4096).subarray(i * 800, i * 800 + 800), 48000, 0);
    const db = new Float32Array(a.frequencyBinCount), bytes = new Uint8Array(a.frequencyBinCount);
    a.getFloatFrequencyData(db); a.getByteFrequencyData(bytes);
    expect(db.indexOf(Math.max(...db))).toBe(32);
    expect(db[32]).toBeCloseTo(20 * Math.log10(0.105), 1);
    expect(bytes[32]).toBe(255);
    expect(bytes[500]).toBe(0);
  });
  it('gives the newest sound, or the sound from before the Sync delay', () => {
    const wave = new Float32Array(2048);
    const now = make().a; now.write(new Float32Array(4800).fill(0.25), 48000, 0); now.write(new Float32Array(2048).fill(0.5), 48000, 0);
    now.getFloatTimeDomainData(wave); expect([wave[0], wave[2047]]).toEqual([0.5, 0.5]);
    const late = make(50).a; late.write(new Float32Array(4800).fill(0.25), 48000, 0); late.write(new Float32Array(2048).fill(0.5), 48000, 0);
    late.getFloatTimeDomainData(wave); expect(wave[2047]).toBe(0.25);
  });
  it('goes quiet when the music program stops sending', () => {
    const { a, at } = make();
    a.write(tone(440, 2048), 48000, 0);
    const bytes = new Uint8Array(1024);
    a.getByteFrequencyData(bytes); expect(Math.max(...bytes)).toBeGreaterThan(100);
    at(500); a.getByteFrequencyData(bytes); expect(Math.max(...bytes)).toBe(0);
    a.getByteTimeDomainData(bytes); expect(bytes[0]).toBe(128);
  });
});
