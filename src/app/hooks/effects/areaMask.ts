import { getScratchCanvas } from '../../utils/scratchCanvas';
import { PAINT_H, PAINT_W, areaFromScores, scorePixels, unpackPaint, type EffectArea } from '../../utils/effectAreas';

const LONG_SIDE = 224;
// Areas that do not depend on the picture are only drawn again when they change.
const still = new Map<string, { key: string; canvas: HTMLCanvasElement }>();

function stillMask(slot: string, key: string, w: number, h: number, fill: (alpha: Uint8ClampedArray) => void): HTMLCanvasElement {
  const kept = still.get(slot);
  if (kept?.key === key) return kept.canvas;
  const canvas = kept?.canvas ?? document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(w, h);
  fill(image.data);
  ctx.putImageData(image, 0, 0);
  still.set(slot, { key, canvas });
  return canvas;
}

/** A small picture whose opacity says how much of the effect each part of `before` gets. */
function maskFor(effect: string, area: EffectArea, before: HTMLCanvasElement, colors: { r: number; g: number; b: number }[]): HTMLCanvasElement {
  if (area.on === 'painted') {
    return stillMask(effect, `p${area.paint}`, PAINT_W, PAINT_H, out => {
      const cells = unpackPaint(area.paint);
      // Each cell is averaged with those around it, which rounds the steps off the edge.
      for (let y = 0; y < PAINT_H; y++) for (let x = 0; x < PAINT_W; x++) {
        let sum = 0, n = 0;
        for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
          const cx = Math.min(PAINT_W - 1, Math.max(0, x + i)), cy = Math.min(PAINT_H - 1, Math.max(0, y + j));
          const k = (3 - Math.abs(i)) * (3 - Math.abs(j));
          sum += cells[cy * PAINT_W + cx] * k; n += k;
        }
        out[(y * PAINT_W + x) * 4 + 3] = (sum / n) * 255;
      }
    });
  }
  const scale = LONG_SIDE / Math.max(before.width, before.height);
  const w = Math.max(1, Math.round(before.width * scale)), h = Math.max(1, Math.round(before.height * scale));
  if (area.on === 'center') {
    return stillMask(effect, `c${area.reach}/${w}/${h}`, w, h, out => {
      const scores = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) scores[y * w + x] = -Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5);
      areaFromScores(scores, area.reach, 0.18, out, 4, 3);
    });
  }
  const small = getScratchCanvas('area-mask', w, h);
  // Left on the graphics card: kept in memory instead, every frame would copy the full-size picture back just to shrink it.
  const ctx = small.getContext('2d', { willReadFrequently: false })!;
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(before, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const color = colors[Math.min(colors.length - 1, area.color ?? 0)];
  areaFromScores(scorePixels(image.data, area.on === 'color' && !color ? 'lights' : area.on, color), area.reach, 0.12, image.data, 4, 3);
  ctx.putImageData(image, 0, 0);
  return small;
}

/** Cuts the part where the effect shows out of `before`, the picture from just before it. What is left goes back on top. */
export function cutArea(effect: string, area: EffectArea, before: HTMLCanvasElement, colors: { r: number; g: number; b: number }[], weight: number): void {
  const mask = maskFor(effect, area, before, colors);
  const ctx = before.getContext('2d')!;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = weight;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mask, 0, 0, before.width, before.height);
  ctx.restore();
}
