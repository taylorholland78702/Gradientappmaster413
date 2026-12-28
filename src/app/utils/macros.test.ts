import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMacroValue, holdMacro, isMacroBand, MACRO_BANDS, macroLabel, onMacroMoved, setMacrosFromHost, turnMacro } from './macros';
import { hasSoundlessSource, modLevel, moveSetting } from './modSources';

const quiet = { sub: 0, mids: 0, treble: 0, energy: 0 };
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.runAllTimers(); setMacrosFromHost([]); onMacroMoved(() => {}); vi.useRealTimers(); });

describe('macros', () => {
  it('has eight, named one to eight', () => {
    expect(MACRO_BANDS.map(macroLabel)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map(n => `Macro ${n}`));
    expect(isMacroBand('midi:cc:1')).toBe(false);
  });
  it('moves a slider by its value, with no sound, and never past its ends', () => {
    setMacrosFromHost([0.5, 1, 7, 'x']);
    expect(MACRO_BANDS.map(b => modLevel(b, quiet, 0))).toEqual([0.5, 1, 1, 0, 0, 0, 0, 0]);
    expect(getMacroValue('macro:9')).toBe(0);
    expect(hasSoundlessSource([{ band: 'macro:1' }])).toBe(true);
    const at = (own: number, amount: number) => moveSetting({ param: 'hue', band: 'macro:2', amount }, 'hue', own, own, quiet, 0);
    expect(at(10, 0)).toBe(10);
    expect(at(10, 1e6)).toBe(at(10, 1e7));
  });
  it('tells the music program one gesture, and leaves out what it sends back meanwhile', () => {
    const sent: [number, string, number][] = [];
    onMacroMoved((...a) => { sent.push(a); });
    holdMacro(0, true); turnMacro(0, 0.2);
    vi.advanceTimersByTime(2000); // held still
    turnMacro(0, 0.4);
    setMacrosFromHost([0.1, 0.9]);
    expect([getMacroValue('macro:1'), getMacroValue('macro:2')]).toEqual([0.4, 0.9]);
    holdMacro(0, false);
    vi.advanceTimersByTime(1000);
    expect(sent.map(s => s[1])).toEqual(['begin', 'move', 'move', 'end']);
    setMacrosFromHost([0.1]);
    expect(getMacroValue('macro:1')).toBe(0.1);
  });
});
