import { describe, it, expect, beforeEach } from 'vitest';
import { handleMidiMessage, getMidiValue, parseMidi, midiBand, midiLabel, resetMidiValues, armMidiLearn, getMidiState, NOTE_RELEASE_S } from './midiBus';
import { modLevel, hasSoundlessSource } from './modSources';

const silent = { sub: 0, mids: 0, treble: 0, energy: 0 };
beforeEach(() => resetMidiValues());
describe('MIDI bands', () => {
  it('writes and reads them, including unset ones', () => {
    expect(midiBand('cc', 74)).toBe('midi:cc:74');
    expect(midiBand('cc', null)).toBe('midi:cc:?');
    expect(parseMidi('midi:cc:74')).toEqual({ kind: 'cc', num: 74 });
    expect(parseMidi('midi:note:?')).toEqual({ kind: 'note', num: null });
    expect(parseMidi('midi:bend')).toEqual({ kind: 'bend', num: 0 });
    expect(parseMidi('midi:cc:999')).toEqual({ kind: 'cc', num: null });
    expect(parseMidi('mids')).toBeNull();
    expect(midiLabel('midi:cc:74')).toBe('MIDI knob CC 74');
    expect(midiLabel('midi:note:60')).toBe('MIDI key C4');
  });
  it('reads a knob as 0 to 1', () => {
    handleMidiMessage([0xb0, 74, 127]); expect(getMidiValue('midi:cc:74')).toBe(1);
    handleMidiMessage([0xb3, 74, 0]); expect(getMidiValue('midi:cc:74')).toBe(0); // any channel
    handleMidiMessage([0xb0, 1, 64]); expect(getMidiValue('midi:cc:1')).toBeCloseTo(64 / 127, 6);
  });
  it('holds a key at its velocity and fades it out when let go', () => {
    handleMidiMessage([0x90, 60, 100], 10);
    expect(getMidiValue('midi:note:60', 10.5)).toBeCloseTo(100 / 127, 6);
    handleMidiMessage([0x80, 60, 0], 11);
    expect(getMidiValue('midi:note:60', 11)).toBeCloseTo(100 / 127, 6);
    expect(getMidiValue('midi:note:60', 11 + NOTE_RELEASE_S * 3)).toBeLessThan(0.05);
    handleMidiMessage([0x90, 62, 90], 12); handleMidiMessage([0x90, 62, 0], 12.1); // note-on with velocity 0 is a note-off
    expect(getMidiValue('midi:note:62', 14)).toBeLessThan(0.01);
  });
  it('reads the pitch wheel, centred at half', () => {
    expect(getMidiValue('midi:bend')).toBe(0.5);
    handleMidiMessage([0xe0, 127, 127]); expect(getMidiValue('midi:bend')).toBe(1);
    handleMidiMessage([0xe0, 0, 0]); expect(getMidiValue('midi:bend')).toBe(0);
  });
  it('ignores short or unset messages', () => {
    handleMidiMessage([0xb0]); expect(getMidiValue('midi:cc:?')).toBe(0); expect(getMidiValue('midi:cc:5')).toBe(0);
  });
  it('learns the next control that moves, once', () => {
    const got: unknown[] = [];
    armMidiLearn(t => got.push(t));
    expect(getMidiState().learning).toBe(true);
    handleMidiMessage([0xb0, 21, 50]); handleMidiMessage([0xb0, 22, 50]);
    expect(got).toEqual([{ kind: 'cc', num: 21 }]);
    expect(getMidiState().learning).toBe(false);
    armMidiLearn(t => got.push(t)); handleMidiMessage([0x90, 64, 80]);
    expect(got[1]).toEqual({ kind: 'note', num: 64 });
  });
  it('is a level beside audio and LFOs, and needs no sound', () => {
    handleMidiMessage([0xb0, 7, 127]);
    expect(modLevel('midi:cc:7', silent, 0)).toBe(1);
    expect(hasSoundlessSource([{ band: 'midi:cc:7' }])).toBe(true);
  });
});
