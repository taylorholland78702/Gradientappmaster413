import { FINISHES, FORMS, finishOf, formOf } from '../../constants/forms';
import { FEELING_LUCKY_GRADIENT_TYPES, type ColorRGB, type EffectType, type GradientType } from '../../constants/gradientEffects';
import { DARK_GROUND_GRADIENTS, PALETTE_PRESETS, PALE_GROUND_GRADIENTS, PASTEL_PALETTES, startsDark } from '../../constants/palettePresets';
import { MULTI_FX_COST_BUDGET, costOf, totalCost } from '../../constants/effectCost';
import { RECOLORING_EFFECTS } from '../shuffleHolds';
import { hexToRgb, rgbToHsl } from '../color';
import type { Character, Heard } from './hear';

// Which forms, effects and colors suit what is heard. Each is placed by what it is like, on the same scales as the music, and the nearest
// ones are the likeliest; there is always some luck in it, so the same song never gets quite the same picture twice.

interface Place extends Partial<Character> { drive: number }
const FORM_PLACE: Record<string, Place> = {
  blend: { drive: 0.2, hard: -0.6, warm: 0.2, dark: -0.2, electric: 0 }, waves: { drive: 0.4, hard: -0.2, warm: 0, dark: 0, electric: 0 }, liquid: { drive: 0.4, hard: -0.2, warm: 0.5, dark: 0.1, electric: 0.1 },
  cloud: { drive: 0.25, hard: -0.5, warm: 0, dark: 0.3, electric: -0.7 }, burst: { drive: 0.6, hard: 0.4, warm: 0.4, dark: 0, electric: 0 }, rings: { drive: 0.5, hard: 0.1, warm: 0.1, dark: 0.2, electric: 0.2 },
  objects: { drive: 0.45, hard: 0, warm: -0.1, dark: 0.3, electric: 0.4 }, tunnel: { drive: 0.75, hard: 0.6, warm: -0.4, dark: 0.6, electric: 0.9 }, glass: { drive: 0.4, hard: 0, warm: -0.2, dark: 0, electric: 0.3 },
  pattern: { drive: 0.6, hard: 0.2, warm: 0.2, dark: -0.2, electric: 0.7 }, points: { drive: 0.4, hard: -0.2, warm: 0, dark: 0.3, electric: 0.2 }, growth: { drive: 0.35, hard: -0.1, warm: 0.2, dark: 0.1, electric: -0.7 },
};
const FINISH_PLACE: Record<string, Place> = {
  glow: { drive: 0.35, hard: -0.3, warm: 0.2, dark: 0.1, electric: 0.2 }, blur: { drive: 0.15, hard: -0.8, warm: 0, dark: 0, electric: 0 }, film: { drive: 0.3, hard: -0.2, warm: 0.5, dark: 0.3, electric: -0.8 },
  screen: { drive: 0.55, hard: 0.3, warm: 0, dark: 0.2, electric: 0.7 }, glitch: { drive: 0.85, hard: 0.9, warm: -0.4, dark: 0.5, electric: 0.9 }, dots: { drive: 0.5, hard: 0.1, warm: 0.3, dark: -0.3, electric: 0.1 },
  blocks: { drive: 0.6, hard: 0.2, warm: 0, dark: -0.1, electric: 0.8 }, paint: { drive: 0.3, hard: -0.3, warm: 0.5, dark: 0, electric: -1 }, mirror: { drive: 0.6, hard: 0.1, warm: 0.2, dark: 0, electric: 0.4 },
  echo: { drive: 0.55, hard: 0.2, warm: -0.2, dark: 0.3, electric: 0.6 }, bend: { drive: 0.35, hard: -0.3, warm: 0.2, dark: 0, electric: 0 }, cut: { drive: 0.75, hard: 0.7, warm: 0, dark: 0.2, electric: 0.4 },
};
/** Needs a picture, a model or words of its own, only makes sense when chosen, or (Gesso) hides the colors that were. */
const NOT_ALONE = new Set(['model3d', 'pointcloud', 'contentcorridor', 'contentdrum', 'wirereveal', 'photo', 'backdrop', 'pedal', 'emoji', 'floor', 'gesso', 'screenshot', 'tile-wall', 'invert']);
/** Flashes, tears or hides the picture. */
const HARSH = new Set(['glitch', 'datamosh', 'signalloss', 'pixelsort', 'shatter', 'dada', 'tile-puzzle', 'row-slide', 'vanish', 'ascii']);

const AXES = ['hard', 'warm', 'dark', 'electric'] as const;
function nearness(p: Place, h: Pick<Heard, 'character' | 'drive'>): number {
  let d = (((p.drive - h.drive) * 2) ** 2) * 1.3;
  for (const a of AXES) d += ((p[a] ?? 0) - h.character[a]) ** 2;
  return Math.exp(-d * 1.1);
}
function pick<T>(list: readonly T[], weight: (t: T) => number, random: () => number): T {
  const w = list.map(weight), all = w.reduce((a, b) => a + b, 0);
  let r = random() * all;
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r < 0) return list[i]; }
  return list[list.length - 1];
}
export interface ChooseContext { random?: () => number; /** Odds from what has been liked and turned down. */ liked?: (kind: 'gradient' | 'effect' | 'palette', id: string) => number; /** Had lately, so less likely. */ recent?: ReadonlySet<string>; /** What another song has to look nothing like. */ away?: { gradient: string; colors: readonly ColorRGB[]; effects: readonly EffectType[] } }

export function chooseGradient(h: Heard, { random = Math.random, liked = () => 1, recent = new Set(), away }: ChooseContext = {}): GradientType {
  const last = away && formOf(away.gradient)?.id;
  const all = FORMS.filter(f => f.id !== last).flatMap(f => {
    const own = f.items.filter(g => FEELING_LUCKY_GRADIENT_TYPES.includes(g) && !NOT_ALONE.has(g));
    return own.map(g => ({ g, w: (nearness(FORM_PLACE[f.id], h) / own.length) * liked('gradient', g) ** 2 * (recent.has(g) ? 0.02 : 1) }));
  });
  return pick(all, x => x.w, random).g;
}

/** How many effects suit it: a quiet piano has room for one, and a wall of sound takes three. */
export const effectCount = (drive: number): number => (drive < 0.34 ? 1 : drive < 0.62 ? 2 : 3);

export function chooseEffect(h: Heard, on: readonly EffectType[], keepsColors: boolean, isFlashReduced: boolean, { random = Math.random, liked = () => 1, recent = new Set(), away }: ChooseContext = {}): EffectType | null {
  const kinds = new Set([...on, ...(away?.effects ?? [])].map(e => finishOf(e)?.id));
  const all = FINISHES.filter(f => FINISH_PLACE[f.id] && !kinds.has(f.id)).flatMap(f => {
    const own = f.items.filter(e => !NOT_ALONE.has(e) && !on.includes(e) && !(keepsColors && RECOLORING_EFFECTS.includes(e))
      && !(HARSH.has(e) && (h.drive < 0.5 || isFlashReduced)) && totalCost([...on, e]) <= MULTI_FX_COST_BUDGET);
    return own.map(e => ({ e, w: (nearness(FINISH_PLACE[f.id], h) / own.length) * liked('effect', e) ** 2 * (recent.has(e) ? 0.15 : 1) / Math.sqrt(1 + costOf(e) / 20) }));
  });
  return all.length ? pick(all, x => x.w, random).e : null;
}

/** What a palette is like, from its colors. */
export function paletteCharacter(colors: readonly ColorRGB[]): { warm: number; dark: number; vivid: number } {
  let warm = 0, light = 0, vivid = 0, all = 0;
  for (const c of colors) {
    const [hue, s, l] = rgbToHsl(c.r, c.g, c.b), turn = hue > 1 ? hue / 360 : hue, sat = s > 1 ? s / 100 : s, li = l > 1 ? l / 100 : l;
    const strength = sat * (1 - Math.abs(2 * li - 1)) + 0.02;
    warm += Math.cos((turn - 0.08) * Math.PI * 2) * strength; vivid += strength; light += li; all += strength;
  }
  return { warm: warm / all, dark: 1 - (light / colors.length) * 2, vivid: vivid / colors.length };
}
/** How far apart two sets of colors are: 0 the same, about 0.15 alike, 0.3 and more nothing alike. */
export function colorsApart(a: readonly ColorRGB[], b: readonly ColorRGB[]): number {
  const far = (from: readonly ColorRGB[], to: readonly ColorRGB[]) => from.reduce((s, c) => s + Math.min(...to.map(o => Math.hypot(c.r - o.r, c.g - o.g, c.b - o.b))), 0) / from.length / 441;
  return a.length && b.length ? (far(a, b) + far(b, a)) / 2 : 1;
}
export function choosePalette(h: Heard, gradient: string, { random = Math.random, liked = () => 1, recent = new Set(), away }: ChooseContext = {}): { name: string; colors: ColorRGB[] } {
  const pool = PALE_GROUND_GRADIENTS.includes(gradient) ? PASTEL_PALETTES : DARK_GROUND_GRADIENTS.includes(gradient) ? PALETTE_PRESETS.filter(startsDark) : PALETTE_PRESETS;
  const all = pool.map(p => {
    const colors = p.colors.map(hexToRgb), c = paletteCharacter(colors);
    const d = (c.warm - h.character.warm * 0.9) ** 2 * 1.4 + (c.dark - (h.character.dark * 0.5 + 0.1)) ** 2 + ((c.vivid - (0.25 + h.drive * 0.6)) * 1.5) ** 2;
    return { name: p.name, colors, w: Math.exp(-d * 4) * liked('palette', p.name) ** 2 * (recent.has(p.name) ? 0.05 : 1) * (away ? Math.min(1, Math.max(0.01, (colorsApart(colors, away.colors) - 0.08) / 0.17)) ** 3 : 1) + 1e-9 };
  });
  const got = pick(all, x => x.w, random);
  return { name: got.name, colors: got.colors };
}

// ── Saying why ──────────────────────────────────────────────────────────────
const FORM_WHY: Record<string, string> = {
  blend: 'soft and open', waves: 'long easy lines', liquid: 'loose and rounded', cloud: 'slow and weightless', burst: 'opens from the middle', rings: 'turns with the beat', objects: 'one thing to look at',
  tunnel: 'pulls you in', glass: 'clean and clear', pattern: 'keeps time', points: 'small and bright', growth: 'grows by itself',
};
export const gradientWhy = (g: string): string => FORM_WHY[formOf(g)?.id ?? ''] ?? '';
export const colorsWhy = (colors: readonly ColorRGB[]): string => {
  const c = paletteCharacter(colors);
  return `${c.warm > 0.25 ? 'warm' : c.warm < -0.25 ? 'cool' : 'mixed'}, ${c.dark > 0.3 ? 'deep' : c.dark < -0.2 ? 'light' : 'even'}`;
};
