import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Quad Mosaic: the frame is cut into square blocks of different sizes. A block that is all one colour stays big;
// one with detail in it splits into four, again and again down to the smallest size. Each finished block is filled
// with its average colour.
const MAX_LEVEL = 5; // biggest block = 32 smallest blocks

export function applyQuadMosaic(P: EffectCtx): void {
  const { ctx, canvas, displayWidth, displayHeight } = P;
  const unit = Math.max(4, Math.min(24, Math.round(P.quadSize ?? 8)));
  const detail = Math.max(0.05, Math.min(1, P.quadDetail ?? 0.5));
  const cols = Math.max(1, Math.ceil(displayWidth / unit));
  const rows = Math.max(1, Math.ceil(displayHeight / unit));
  const small = getScratchCanvas('quad-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, displayWidth, displayHeight, 0, 0, cols, rows);
  const px = sCtx.getImageData(0, 0, cols, rows).data;
  // a block splits when the spread of colour across it is wider than this
  const limit = 3 + 42 * (1 - detail) * (1 - detail);
  const top = 1 << MAX_LEVEL;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  const stack: number[] = [];
  for (let by = 0; by < rows; by += top) for (let bx = 0; bx < cols; bx += top) stack.push(bx, by, top);
  while (stack.length) {
    const s = stack.pop()!, y0 = stack.pop()!, x0 = stack.pop()!;
    const x1 = Math.min(cols, x0 + s), y1 = Math.min(rows, y0 + s);
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * cols + x) * 4; sr += px[i]; sg += px[i + 1]; sb += px[i + 2]; n++; }
    if (n === 0) continue;
    const mr = sr / n, mg = sg / n, mb = sb / n;
    let spread = 0;
    if (s > 1 && n > 1) {
      let v = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = (y * cols + x) * 4;
        const dr = px[i] - mr, dg = px[i + 1] - mg, db = px[i + 2] - mb;
        v += dr * dr + dg * dg + db * db;
      }
      spread = Math.sqrt(v / n / 3);
    }
    if (s > 1 && spread > limit) {
      const h = s >> 1;
      stack.push(x0, y0, h, x0 + h, y0, h, x0, y0 + h, h, x0 + h, y0 + h, h);
      continue;
    }
    ctx.fillStyle = `rgb(${Math.round(mr)},${Math.round(mg)},${Math.round(mb)})`;
    ctx.fillRect(x0 * unit, y0 * unit, (x1 - x0) * unit, (y1 - y0) * unit);
    if (s > 1) ctx.strokeRect(x0 * unit + 0.5, y0 * unit + 0.5, (x1 - x0) * unit - 1, (y1 - y0) * unit - 1);
  }
  ctx.restore();
}
