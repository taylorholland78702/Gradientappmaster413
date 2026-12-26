import { toB64Url } from './shareLink';

/** Where one effect lands. An effect with no entry lands everywhere. */
export type AreaKind = 'lights' | 'darks' | 'color' | 'center' | 'painted';
export interface EffectArea {
  on: AreaKind;
  /** How much of the picture it takes, 0 to 1. Not used by a painted area. */
  reach: number;
  /** Which of the palette's colors, for `color`. A place in the palette, so it still fits after the colors change. */
  color?: number;
  /** Packed bits of the painted grid, for `painted`. */
  paint?: string;
}
export type EffectAreas = Record<string, EffectArea>;
export const NO_AREAS: EffectAreas = {};
export const DEFAULT_REACH = 0.4;

export const AREA_CHOICES: { id: AreaKind | 'all'; label: string; title: string }[] = [
  { id: 'all', label: 'Everywhere', title: 'The whole picture' },
  { id: 'lights', label: 'Lights', title: 'Only the brighter parts' },
  { id: 'darks', label: 'Darks', title: 'Only the darker parts' },
  { id: 'color', label: 'One color', title: 'Only the parts closest to one of your colors' },
  { id: 'center', label: 'Center', title: 'Only the middle of the picture' },
  { id: 'painted', label: 'Painted', title: 'Only where you paint' },
];

const KINDS: ReadonlySet<string> = new Set(AREA_CHOICES.map(c => c.id).filter(id => id !== 'all'));

// ---- the painted grid --------------------------------------------------

export const PAINT_W = 64, PAINT_H = 40;
const PAINT_BYTES = (PAINT_W * PAINT_H) / 8;
const PAINT_CHARS = Math.ceil((PAINT_BYTES * 4) / 3);

export function packPaint(cells: Uint8Array): string {
  const bytes = new Uint8Array(PAINT_BYTES);
  for (let i = 0; i < PAINT_W * PAINT_H; i++) if (cells[i]) bytes[i >> 3] |= 1 << (i & 7);
  return toB64Url(bytes);
}

export function unpackPaint(paint: string | undefined): Uint8Array {
  const cells = new Uint8Array(PAINT_W * PAINT_H);
  if (!paint) return cells;
  try {
    const bytes = atob(paint.replace(/-/g, '+').replace(/_/g, '/'));
    for (let i = 0; i < cells.length; i++) cells[i] = (bytes.charCodeAt(i >> 3) >> (i & 7)) & 1;
  } catch { cells.fill(0); }
  return cells;
}

/** Fills (or clears) every cell a stroke passes over. Places and sizes are parts of the picture's width and height; `aspect` is width / height. */
export function strokePaint(cells: Uint8Array, from: { x: number; y: number }, to: { x: number; y: number }, radius: number, aspect: number, on: boolean): void {
  const dx = (to.x - from.x) * aspect, dy = to.y - from.y, len2 = dx * dx + dy * dy;
  for (let y = 0; y < PAINT_H; y++) for (let x = 0; x < PAINT_W; x++) {
    const px = ((x + 0.5) / PAINT_W - from.x) * aspect, py = (y + 0.5) / PAINT_H - from.y;
    const t = len2 > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / len2)) : 0;
    if (Math.hypot(px - dx * t, py - dy * t) <= radius) cells[y * PAINT_W + x] = on ? 1 : 0;
  }
}

// ---- looks -------------------------------------------------------------

/** Areas read from a link or a file, with anything unusable dropped. */
export function cleanAreas(raw: unknown, knownEffect: (id: string) => boolean): EffectAreas {
  const out: EffectAreas = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, v] of Object.entries(raw as Record<string, Partial<EffectArea> | null>)) {
    if (!knownEffect(id) || !v || typeof v !== 'object' || !KINDS.has(v.on as string)) continue;
    const area: EffectArea = { on: v.on as AreaKind, reach: typeof v.reach === 'number' && Number.isFinite(v.reach) ? Math.min(1, Math.max(0, v.reach)) : DEFAULT_REACH };
    if (area.on === 'color') area.color = Number.isInteger(v.color) ? Math.min(63, Math.max(0, v.color as number)) : 0;
    if (area.on === 'painted') {
      if (typeof v.paint !== 'string' || v.paint.length !== PAINT_CHARS || !/^[\w-]+$/.test(v.paint)) continue;
      area.paint = v.paint;
    }
    out[id] = area;
  }
  return out;
}

/** The areas of a mix of two looks: an effect both have follows the nearer one, the others keep their own. */
export function mixAreas(near: object, far: object): EffectAreas {
  type L = { activeEffects?: unknown; effectAreas?: EffectAreas };
  const out: EffectAreas = {};
  for (const look of [far as L, near as L]) {
    for (const e of Array.isArray(look.activeEffects) ? look.activeEffects as string[] : []) {
      const area = look.effectAreas?.[e];
      if (area) out[e] = area; else delete out[e];
    }
  }
  return out;
}

// ---- which parts of the picture ----------------------------------------

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Turns a score per pixel (higher means "more like it") into how much of the effect each one gets, 0 to 255: the `reach`
 * share of the picture with the best scores is in, with a soft edge. Ranking rather than a fixed limit means there is always
 * something to see, however light, dark or pale the picture is.
 */
export function areaFromScores(scores: Float32Array, reach: number, softness: number, out: Uint8ClampedArray, step = 1, offset = 0): void {
  let lo = Infinity, hi = -Infinity;
  for (const s of scores) { if (s < lo) lo = s; if (s > hi) hi = s; }
  const range = hi - lo;
  if (!(range > 1e-4) || reach >= 1) { for (let i = 0; i < scores.length; i++) out[i * step + offset] = 255; return; }
  const bins = new Uint32Array(256);
  for (const s of scores) bins[Math.min(255, ((s - lo) / range) * 256 | 0)]++;
  let bin = 255, seen = 0;
  const want = reach * scores.length;
  while (bin > 0 && seen + bins[bin] < want) { seen += bins[bin]; bin--; }
  // The place inside the bin, so the edge glides instead of jumping from bin to bin.
  const limit = lo + range * (bin + 1 - Math.min(1, bins[bin] ? (want - seen) / bins[bin] : 0)) / 256;
  const soft = softness * range;
  for (let i = 0; i < scores.length; i++) out[i * step + offset] = 255 * smooth(limit - soft, limit, scores[i]) + 0.5;
}

type RGB = { r: number; g: number; b: number };
/** One score per pixel of `data` (RGBA) for the kinds that depend on the picture. */
export function scorePixels(data: Uint8ClampedArray, on: 'lights' | 'darks' | 'color', color?: RGB): Float32Array {
  const scores = new Float32Array(data.length / 4);
  const luma = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const cy = color ? luma(color.r, color.g, color.b) : 0, cb = color ? color.b / 255 - cy : 0, cr = color ? color.r / 255 - cy : 0;
  for (let i = 0, p = 0; i < scores.length; i++, p += 4) {
    const y = luma(data[p], data[p + 1], data[p + 2]);
    if (on === 'lights') scores[i] = y;
    else if (on === 'darks') scores[i] = -y;
    // Hue counts for more than lightness, so a shaded part of a color still belongs to it.
    else scores[i] = -Math.sqrt(0.3 * (y - cy) ** 2 + (data[p + 2] / 255 - y - cb) ** 2 + (data[p] / 255 - y - cr) ** 2);
  }
  return scores;
}
