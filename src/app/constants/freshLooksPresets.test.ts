import { describe, it, expect } from 'vitest';
import { FRESH_LOOKS_PRESETS, FRESH_LOOKS_FOLDER, isFreshLooksPreset } from './freshLooksPresets';
import { FULL_GRADIENT_TYPES } from './gradientEffects';
import { ALL_EFFECTS } from './effectRegistry';
import { MODULATABLE_PARAMS } from './modulatableParams';

const NEWEST = ['warpgrid', 'petaltiles', 'tullecurtain', 'crossstitch', 'splitrings', 'halfmoons', 'overlaprosette', 'sawswirl', 'breathingorb', 'orbfield', 'echostack', 'overlapdots', 'shearquad', 'fanfold', 'brushbloom', 'beadspokes'];

describe('Fresh Looks presets', () => {
  it('has one uniquely named built-in preset for each of the sixteen newest gradients, in their own folder', () => {
    expect(FRESH_LOOKS_PRESETS).toHaveLength(16);
    expect(FRESH_LOOKS_PRESETS.length % 2).toBe(0);
    expect(FRESH_LOOKS_PRESETS.map(p => (p.data as { gradientType: string }).gradientType)).toEqual(NEWEST);
    expect(new Set(FRESH_LOOKS_PRESETS.map(p => p.id)).size).toBe(16);
    expect(new Set(FRESH_LOOKS_PRESETS.map(p => p.name)).size).toBe(16);
    for (const p of FRESH_LOOKS_PRESETS) { expect(p.folder).toBe(FRESH_LOOKS_FOLDER); expect(isFreshLooksPreset(p.id)).toBe(true); }
  });
  it('uses real gradients, effects and modulatable settings, with colours filled in as RGB and audio on', () => {
    const params = new Set(MODULATABLE_PARAMS.map(m => m.key));
    const gradients = new Set<string>(FULL_GRADIENT_TYPES);
    for (const p of FRESH_LOOKS_PRESETS) {
      const d = p.data as Record<string, unknown> & { audioBindings: { param: string }[] };
      expect(gradients.has(d.gradientType as string), p.name).toBe(true);
      for (const e of d.activeEffects as string[]) expect((ALL_EFFECTS as readonly string[]).includes(e), `${p.name} ${e}`).toBe(true);
      const colours = d.gradientColors as { r: number; g: number; b: number }[];
      expect(colours.length).toBeGreaterThanOrEqual(3);
      for (const c of colours) for (const v of [c.r, c.g, c.b]) expect(Number.isInteger(v) && v >= 0 && v <= 255).toBe(true);
      expect(d.isAudioEnabled && d.isAudioReactive, p.name).toBe(true);
      expect(d.audioHueDrift, p.name).toBe(0);
      for (const b of d.audioBindings) expect(params.has(b.param), `${p.name} ${b.param}`).toBe(true);
    }
  });
});
