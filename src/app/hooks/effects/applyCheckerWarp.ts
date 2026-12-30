import { pictureNow } from '../../utils/pictureClock';
import type { EffectCtx } from '../canvasDrawTypes';

// Checker Warp: a checkerboard laid over the picture and bent by a slow flow, so the squares swell and lean like cloth. Cut paints
// every other square black, leaving the picture showing through the rest; Invert flips the colours of every other square instead.
// The board is a grid of points pushed around by a few sine waves, and each square is the four pushed corners joined up, so the
// whole board is one path. At Warp 0 it is a plain, straight checkerboard.
export function applyCheckerWarp(P: EffectCtx): void {
  const { ctx, displayWidth: W, displayHeight: H } = P;
  const size = Math.max(24, Math.min(160, P.checkerSize ?? 60));
  const warp = Math.max(0, Math.min(1, P.checkerWarp ?? 0.5));
  const invert = P.checkerMode === 'invert';
  const time = pictureNow() / 1000;
  const amp = size * 0.9 * warp;
  const cols = Math.ceil(W / size) + 3, rows = Math.ceil(H / size) + 3;
  const stride = cols + 1;
  const px = new Float32Array(stride * (rows + 1)), py = new Float32Array(stride * (rows + 1));
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const x = (i - 1) * size, y = (j - 1) * size;
      const k = j * stride + i;
      px[k] = x + amp * Math.sin(y * 0.011 + time * 0.7) + amp * 0.5 * Math.sin((x + y) * 0.007 - time * 0.5);
      py[k] = y + amp * Math.sin(x * 0.009 - time * 0.6) + amp * 0.5 * Math.cos((x - y) * 0.008 + time * 0.4);
    }
  }
  ctx.save();
  if (invert) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; } else { ctx.fillStyle = '#000'; }
  ctx.beginPath();
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if ((i + j) % 2 !== 0) continue;
      const a = j * stride + i, b = a + 1, c = a + stride + 1, d = a + stride;
      ctx.moveTo(px[a], py[a]);
      ctx.lineTo(px[b], py[b]);
      ctx.lineTo(px[c], py[c]);
      ctx.lineTo(px[d], py[d]);
      ctx.closePath();
    }
  }
  ctx.fill();
  ctx.restore();
}
