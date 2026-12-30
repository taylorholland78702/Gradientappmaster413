import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas, getScratchImageData } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Coarse stipple: the picture is rebuilt from scattered dots of its own colour. Brighter areas get more dots, dark
// areas almost none, so the result is high contrast dust on black. The scatter is fixed to the grid, so it holds
// still instead of crawling from frame to frame.
function hash(x: number, y: number, k: number): number {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Sparks: instead of even dust, tiny points glitter along the brightest edges of the picture, each twinkling on its own beat,
// with the odd one flaring into a small cross. The picture itself fades to near black behind them.
function drawSparks(ctx: CanvasRenderingContext2D, data: Uint8ClampedArray, cols: number, rows: number, size: number, density: number, W: number, H: number): void {
  const lumAt = (x: number, y: number) => {
    const xx = Math.min(cols - 1, Math.max(0, x)), yy = Math.min(rows - 1, Math.max(0, y));
    const i = (yy * cols + xx) * 4;
    return (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  };
  const now = pictureNow() / 1000;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lum = lumAt(x, y);
      const edge = Math.min(1, (Math.abs(lumAt(x + 1, y) - lumAt(x - 1, y)) + Math.abs(lumAt(x, y + 1) - lumAt(x, y - 1))) * 3);
      // bright edges glitter most; bright flat areas still get a few
      const p = (edge * 0.75 + lum * lum * 0.25) * density * 0.9;
      if (hash(x, y, 3) >= p) continue;
      const tw = 0.5 + 0.5 * Math.sin(now * (1.5 + hash(x, y, 5) * 4) + hash(x, y, 9) * 6.283);
      const a = Math.pow(tw, 2.2);
      if (a < 0.03) continue;
      const i = (y * cols + x) * 4;
      const cx = x * size + hash(x, y, 7) * size, cy = y * size + hash(x, y, 13) * size;
      const r = Math.max(1, size * 0.3) * (0.6 + 0.8 * a);
      const mix = 0.1 + 0.5 * a; // flares toward white, but keeps the picture's colour
      const R = Math.round(data[i] + (255 - data[i]) * mix), G = Math.round(data[i + 1] + (255 - data[i + 1]) * mix), B = Math.round(data[i + 2] + (255 - data[i + 2]) * mix);
      ctx.fillStyle = `rgba(${R},${G},${B},${0.25 + 0.75 * a})`;
      ctx.fillRect(cx - r / 2, cy - r / 2, r, r);
      if (a > 0.9 && hash(x, y, 11) < 0.07) {
        const arm = size * 1.3 * a;
        ctx.fillRect(cx - arm, cy - 0.5, arm * 2, 1);
        ctx.fillRect(cx - 0.5, cy - arm, 1, arm * 2);
      }
    }
  }
  ctx.restore();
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
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const data = sCtx.getImageData(0, 0, cols, rows).data;
  if (P.stippleMode === 'sparks') { drawSparks(ctx, data, cols, rows, size, density, displayWidth, displayHeight); return; }
  // Dots are written straight into one picture-sized buffer and drawn in a single call, instead of one fillRect (with a fresh colour string)
  // per dot, which was thousands of draw calls a frame.
  const W = Math.max(1, Math.round(displayWidth)), H = Math.max(1, Math.round(displayHeight));
  const layer = getScratchCanvas('stipple-dots', W, H);
  const lCtx = layer.getContext('2d');
  if (!lCtx) return;
  const img = getScratchImageData('stipple-dots', lCtx, W, H);
  const out = img.data;
  out.fill(0);
  const dot = Math.max(1, size * 0.45);
  const dw = Math.max(1, Math.round(dot));
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // two candidate dots per cell, each kept with a chance that rises with brightness
      const p = Math.pow(lum, 0.8) * density * 1.6;
      for (let k = 0; k < 2; k++) {
        if (hash(x, y, k) >= p) continue;
        const x0 = Math.round(x * size + hash(x, y, k + 7) * (size - dot));
        const y0 = Math.round(y * size + hash(x, y, k + 13) * (size - dot));
        for (let yy = y0; yy < y0 + dw && yy < H; yy++) {
          for (let xx = x0; xx < x0 + dw && xx < W; xx++) {
            const o = (yy * W + xx) * 4;
            out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255;
          }
        }
      }
    }
  }
  lCtx.putImageData(img, 0, 0);
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, displayWidth, displayHeight);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layer, 0, 0, W, H, 0, 0, displayWidth, displayHeight);
  ctx.restore();
}
