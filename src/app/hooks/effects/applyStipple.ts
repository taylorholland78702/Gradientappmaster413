import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Coarse stipple: the picture is rebuilt from scattered dots of its own colour. Brighter areas get more dots, dark
// areas almost none, so the result is high contrast dust on black. The scatter is fixed to the grid, so it holds
// still instead of crawling from frame to frame.
function hash(x: number, y: number, k: number): number {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function applyStipple(P: EffectCtx): void {
  const { ctx, canvas, displayWidth, displayHeight } = P;
  const size = Math.max(2, Math.min(16, Math.round(P.stippleSize ?? 4)));
  // Treble thickens the dust: more dots appear as the highs get louder.
  const treble = P.isAudioReactive ? Math.min(1, (P.audioTrebleLevel ?? 0) / 5) : 0;
  const density = Math.max(0.1, Math.min(1, (P.stippleDensity ?? 0.6) + treble * 0.4));
  const cols = Math.max(1, Math.ceil(displayWidth / size));
  const rows = Math.max(1, Math.ceil(displayHeight / size));
  const small = getScratchCanvas('stipple-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, displayWidth, displayHeight, 0, 0, cols, rows);
  const data = sCtx.getImageData(0, 0, cols, rows).data;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, displayWidth, displayHeight);
  const dot = Math.max(1, size * 0.45);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // two candidate dots per cell, each kept with a chance that rises with brightness
      const p = Math.pow(lum, 0.8) * density * 1.6;
      let colour: string | null = null;
      for (let k = 0; k < 2; k++) {
        if (hash(x, y, k) >= p) continue;
        if (!colour) colour = `rgb(${r},${g},${b})`;
        ctx.fillStyle = colour;
        const ox = hash(x, y, k + 7) * (size - dot);
        const oy = hash(x, y, k + 13) * (size - dot);
        ctx.fillRect(x * size + ox, y * size + oy, dot, dot);
      }
    }
  }
  ctx.restore();
}
