import { describe, it, expect } from 'vitest';
import { RAT_PACK_PRESETS, RAT_PACK_FOLDER, isBuiltInPreset } from './ratPackPresets';
import { FULL_GRADIENT_TYPES } from './gradientEffects';
import { ALL_EFFECTS } from './effectRegistry';
import { MODULATABLE_PARAMS } from './modulatableParams';

const GRADIENTS = new Set<string>(FULL_GRADIENT_TYPES);

describe('Rat Pack presets', () => {
  it('has eight uniquely named built-in presets in their own folder', () => {
    expect(RAT_PACK_PRESETS).toHaveLength(8);
    expect(new Set(RAT_PACK_PRESETS.map(p => p.id)).size).toBe(8);
    expect(new Set(RAT_PACK_PRESETS.map(p => p.name)).size).toBe(8);
    for (const p of RAT_PACK_PRESETS) { expect(p.folder).toBe(RAT_PACK_FOLDER); expect(isBuiltInPreset(p.id)).toBe(true); }
    expect(isBuiltInPreset('abc123')).toBe(false);
  });

  it('uses real gradients, effects and modulatable settings, with colours filled in as RGB', () => {
    for (const p of RAT_PACK_PRESETS) {
      const d = p.data as Record<string, unknown>;
      expect(GRADIENTS.has(d.gradientType as string), `${p.name} gradient`).toBe(true);
      for (const e of d.activeEffects as string[]) expect((ALL_EFFECTS as readonly string[]).includes(e), `${p.name} effect ${e}`).toBe(true);
      const colours = d.gradientColors as { r: number; g: number; b: number }[];
      expect(colours.length).toBeGreaterThanOrEqual(3);
      for (const c of colours) for (const v of [c.r, c.g, c.b]) expect(Number.isInteger(v) && v >= 0 && v <= 255).toBe(true);
      expect(d.targetColors).toEqual(d.gradientColors);
    }
  });

  it('reacts to singing: audio on, bound to the mids or treble (or overall level) and never the bass', () => {
    const params = new Set(MODULATABLE_PARAMS.map(m => m.key));
    for (const p of RAT_PACK_PRESETS) {
      const d = p.data as { isAudioEnabled: boolean; isAudioReactive: boolean; audioBindings: { param: string; band: string }[] };
      expect(d.isAudioEnabled && d.isAudioReactive, p.name).toBe(true);
      expect((d as unknown as { audioHueDrift: number }).audioHueDrift, `${p.name} keeps its palette`).toBe(0);
      expect(d.audioBindings.length, p.name).toBeGreaterThanOrEqual(2);
      expect(d.audioBindings.some(b => b.band === 'mids' || b.band === 'treble'), p.name).toBe(true);
      for (const b of d.audioBindings) { expect(params.has(b.param), `${p.name} ${b.param}`).toBe(true); expect(b.band).not.toBe('sub'); }
    }
  });
});
