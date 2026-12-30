import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Thin Film: the rainbow you see on soap bubbles and oil. The picture's brightness is read as the thickness of a transparent
// film; the colour of thin-film light depends only on that thickness and the angle, so it is a rainbow that follows the shapes
// and slides slowly over them. Edges adds it where brightness changes fastest (the rims of shapes); Full spreads it across
// every bright area. It is worked out on a small copy and laid over the picture, so the picture keeps its own detail.
export function applyThinFilm(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const strength = Math.max(0.1, Math.min(1, P.thinFilmStrength ?? 0.6));
  const scale = Math.max(0.4, Math.min(3, P.thinFilmScale ?? 1));
  const full = P.thinFilmMode === 'full';
  const cols = 160, rows = Math.max(8, Math.round(160 * H / W));
  const small = getScratchCanvas('thinfilm-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  const layer = getScratchCanvas('thinfilm-layer', cols, rows);
  const lCtx = layer.getContext('2d');
  if (!sCtx || !lCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const d = sCtx.getImageData(0, 0, cols, rows).data;
  const lum = new Float32Array(cols * rows);
  for (let i = 0, p = 0; p < lum.length; i += 4, p++) lum[p] = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
  const out = lCtx.createImageData(cols, rows);
  const phase = pictureNow() / 9000;
  const at = (x: number, y: number) => lum[Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const gx = at(x + 1, y) - at(x - 1, y), gy = at(x, y + 1) - at(x, y - 1);
    const g = Math.min(1, Math.hypot(gx, gy) * 3.2);
    const v = lum[y * cols + x];
    const thick = (full ? v * 2.2 : g * 1.6 + v * 0.5) * scale + phase;
    const o = (y * cols + x) * 4;
    out.data[o] = 255 * (0.5 + 0.5 * Math.cos(Math.PI * 2 * thick));
    out.data[o + 1] = 255 * (0.5 + 0.5 * Math.cos(Math.PI * 2 * (thick + 0.33)));
    out.data[o + 2] = 255 * (0.5 + 0.5 * Math.cos(Math.PI * 2 * (thick + 0.67)));
    out.data[o + 3] = 255 * (full ? Math.min(1, v * 1.4) : g);
  }
  lCtx.putImageData(out, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = full ? 'overlay' : 'screen';
  ctx.globalAlpha = strength;
  ctx.drawImage(layer, 0, 0, cols, rows, 0, 0, W, H);
  ctx.restore();
}
