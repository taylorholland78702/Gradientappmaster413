import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Gloss: the picture's brightness is read as a bumpy surface and lit from the upper left, and the highlights are added back
// over the picture as if it were a wet or polished object. Wet gives tight, hard highlights; Satin gives a broad, soft sheen.
// It is worked out on a small copy, so it is cheap, and the highlights ride on top of the picture's own detail.
export function applyGloss(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const shine = Math.max(0.2, Math.min(1.5, P.glossShine ?? 0.8));
  const smooth = Math.max(0.3, Math.min(2, P.glossSmooth ?? 1));
  const wet = P.glossMode !== 'satin';
  const cols = 180, rows = Math.max(8, Math.round(180 * H / W));
  const small = getScratchCanvas('gloss-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  const layer = getScratchCanvas('gloss-layer', cols, rows);
  const lCtx = layer.getContext('2d');
  if (!sCtx || !lCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, W, H, 0, 0, cols, rows);
  const d = sCtx.getImageData(0, 0, cols, rows).data;
  let lum = new Float32Array(cols * rows);
  for (let i = 0, p = 0; p < lum.length; i += 4, p++) lum[p] = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
  // smooth the surface: more passes for a smoother, rounder surface
  const passes = Math.max(1, Math.round(smooth * 2));
  for (let k = 0; k < passes; k++) {
    const b = new Float32Array(lum.length);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
        s += lum[yy * cols + xx]; n++;
      }
      b[y * cols + x] = s / n;
    }
    lum = b;
  }
  const at = (x: number, y: number) => lum[Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))];
  const out = lCtx.createImageData(cols, rows);
  const L = [-0.45, -0.55, 0.7], ln = Math.hypot(L[0], L[1], L[2]);
  const power = wet ? 48 : 7;
  const slope = 5 / (0.6 + smooth * 0.5);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * slope, ny = -(at(x, y + 1) - at(x, y - 1)) * slope, nl = Math.hypot(nx, ny, 1);
    // half vector between the light and a viewer straight on
    const hx = L[0] / ln, hy = L[1] / ln, hz = L[2] / ln + 1, hl = Math.hypot(hx, hy, hz);
    const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + hz) / (nl * hl)), power);
    const rim = Math.pow(1 - 1 / nl, 1.5) * (wet ? 0.35 : 0.15);
    const a = Math.min(1, (spec * (wet ? 1.1 : 0.55) + rim) * shine);
    const o = (y * cols + x) * 4;
    out.data[o] = out.data[o + 1] = 255; out.data[o + 2] = 255;
    out.data[o + 3] = 255 * a;
  }
  lCtx.putImageData(out, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(layer, 0, 0, cols, rows, 0, 0, W, H);
  ctx.restore();
}
