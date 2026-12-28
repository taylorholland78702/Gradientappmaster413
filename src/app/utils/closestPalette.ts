import type { ColorRGB } from '../constants/gradientEffects';
import { PALETTE_GROUPS } from '../constants/palettePresets';
import { hexToRgb, samplePalette } from './color';

type Named = { name: string; colors: string[] };

// How far (average channel difference) the live palette is from a set of colors. A set
// with a different count is re-cut to the live count first (the same re-cut applying it
// does), so a 4-color palette still reads as active on a 6-color canvas. Auto color
// drifts the palette slowly, so "which one is active" is the closest within a loose
// tolerance, not an exact match.
const distance = (hexes: string[], live: ColorRGB[]) => {
  let colors: ColorRGB[] = hexes.map(hexToRgb);
  if (colors.length !== live.length) colors = samplePalette(colors, null, 0.5, 0, live.length);
  let sum = 0;
  colors.forEach((c, i) => {
    const g = live[i];
    sum += Math.abs(c.r - g.r) + Math.abs(c.g - g.g) + Math.abs(c.b - g.b);
  });
  return sum / (colors.length * 3);
};

/** The Look or palette the live colors are nearest to, or null when none is close. */
export function closestPalette(live: ColorRGB[], options: Named[]): Named | null {
  let best: Named | null = null, least = 45;
  for (const o of options) { const d = distance(o.colors, live); if (d < least) { best = o; least = d; } }
  return best;
}
export const ALL_PALETTES: Named[] = PALETTE_GROUPS.flatMap(g => g.palettes);
