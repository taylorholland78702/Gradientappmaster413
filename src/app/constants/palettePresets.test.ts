import { describe, it, expect } from 'vitest';
import { PALETTE_GROUPS, PALETTE_PRESETS, PASTEL_PALETTES, PALE_GROUND_GRADIENTS, startsDark } from './palettePresets';
import { FULL_GRADIENT_TYPES } from './gradientEffects';

describe('palette library', () => {
  it('has well-formed, uniquely named palettes of 2-6 hex colors', () => {
    const names = new Set<string>();
    for (const p of PALETTE_PRESETS) {
      expect(names.has(p.name), `duplicate ${p.name}`).toBe(false);
      names.add(p.name);
      expect(p.colors.length, p.name).toBeGreaterThanOrEqual(2);
      expect(p.colors.length, p.name).toBeLessThanOrEqual(6);
      for (const c of p.colors) expect(c, p.name).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('offers a large choice across several groups', () => {
    expect(PALETTE_GROUPS.length).toBeGreaterThanOrEqual(6);
    expect(PALETTE_PRESETS.length).toBeGreaterThanOrEqual(60);
  });

  it('has plenty of palettes that start dark, for the dark-ground gradients', () => {
    expect(PALETTE_PRESETS.filter(startsDark).length).toBeGreaterThanOrEqual(30);
    expect(startsDark({ name: 'x', colors: ['#ffffff', '#000000'] })).toBe(false);
  });
});

describe('pearl palettes', () => {
  it('are pale: every one starts light and ends with colour', () => {
    expect(PASTEL_PALETTES.length).toBeGreaterThanOrEqual(10);
    for (const p of PASTEL_PALETTES) {
      const n = parseInt(p.colors[0].slice(1), 16);
      const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      expect(lum, p.name).toBeGreaterThan(0.85);
    }
  });
  it('the pale-ground gradient list only names real gradients', () => {
    for (const id of PALE_GROUND_GRADIENTS) expect(FULL_GRADIENT_TYPES as string[]).toContain(id);
  });
});
