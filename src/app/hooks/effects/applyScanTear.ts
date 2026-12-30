import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Scan Tear: horizontal strips of the frame are thrown sideways by random amounts. The damage builds over a cycle:
// at the start almost nothing moves, and by the end most strips are torn far; then it resets and builds again.
// Only the shape moves, never the brightness, so it does not flash.
function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function applyScanTear(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const period = Math.max(2, Math.min(30, P.scanTearPeriod ?? 8));
  const amount = Math.max(0.05, Math.min(1, P.scanTearAmount ?? 0.5));
  const band = Math.max(1, Math.min(16, Math.round(P.scanTearBand ?? 3)));
  const phase = ((pictureNow() / 1000) % period) / period;
  const build = phase * phase; // slow at first, then faster
  if (build < 0.01) return;
  const copy = getScratchCanvas('scan-tear', Math.max(1, Math.round(W)), Math.max(1, Math.round(H)));
  const cCtx = copy.getContext('2d');
  if (!cCtx) return;
  cCtx.clearRect(0, 0, copy.width, copy.height);
  cCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, copy.width, copy.height);
  // the tear pattern changes about 12 times a second so it jitters rather than holds
  const tick = Math.floor(pictureNow() / 80);
  const reach = W * 0.5 * amount * build;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  for (let y = 0, i = 0; y < H; y += band, i++) {
    const h = Math.min(band, H - y);
    const torn = hash(i, tick) < build * 0.9;
    const dx = torn ? (hash(i + 7919, tick) - 0.5) * 2 * reach : 0;
    ctx.drawImage(copy, 0, y, copy.width, h, dx, y, W, h);
    if (dx > 0) ctx.drawImage(copy, 0, y, copy.width, h, dx - W, y, W, h);
    else if (dx < 0) ctx.drawImage(copy, 0, y, copy.width, h, dx + W, y, W, h);
  }
  ctx.restore();
}

// Slice: the same build-up as Tear, turned a quarter: vertical strips are thrown up and down instead of rows sideways.
export function applySliceTear(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const period = Math.max(2, Math.min(30, P.scanTearPeriod ?? 8));
  const amount = Math.max(0.05, Math.min(1, P.scanTearAmount ?? 0.5));
  const band = Math.max(1, Math.min(16, Math.round(P.scanTearBand ?? 3)));
  const phase = ((pictureNow() / 1000) % period) / period;
  const build = phase * phase;
  if (build < 0.01) return;
  const copy = getScratchCanvas('slice-tear', Math.max(1, Math.round(W)), Math.max(1, Math.round(H)));
  const cCtx = copy.getContext('2d');
  if (!cCtx) return;
  cCtx.clearRect(0, 0, copy.width, copy.height);
  cCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, copy.width, copy.height);
  const tick = Math.floor(pictureNow() / 80);
  const reach = H * 0.5 * amount * build;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  for (let x = 0, i = 0; x < W; x += band, i++) {
    const w = Math.min(band, W - x);
    const torn = hash(i, tick) < build * 0.9;
    const dy = torn ? (hash(i + 7919, tick) - 0.5) * 2 * reach : 0;
    ctx.drawImage(copy, x, 0, w, copy.height, x, dy, w, H);
    if (dy > 0) ctx.drawImage(copy, x, 0, w, copy.height, x, dy - H, w, H);
    else if (dy < 0) ctx.drawImage(copy, x, 0, w, copy.height, x, dy + H, w, H);
  }
  ctx.restore();
}
