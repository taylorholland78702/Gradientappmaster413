import { describe, expect, it } from 'vitest';
import { afterEffectPress } from './pickScene';

describe('pressing an effect', () => {
  it('one at a time: replaces what is on, and turns off the only one on', () => {
    expect(afterEffectPress('vhs', [], false)).toEqual(['vhs']);
    expect(afterEffectPress('vhs', ['halftone'], false)).toEqual(['vhs']);
    expect(afterEffectPress('vhs', ['vhs'], false)).toEqual([]);
  });
  it('with Multi on: joins and leaves the stack', () => {
    expect(afterEffectPress('vhs', ['halftone'], true)).toEqual(['halftone', 'vhs']);
    expect(afterEffectPress('halftone', ['halftone', 'vhs'], true)).toEqual(['vhs']);
  });
});
