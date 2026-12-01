import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Floor: a polished black floor under the picture. Everything above the horizon line is mirrored into the area below it
// and fades to black with distance, the way a glossy object sits on a dark studio floor. Soft blurs the reflection, like a
// floor that is not quite mirror-smooth.
export function applyFloor(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const horizon = Math.max(0.35, Math.min(0.9, P.floorHorizon ?? 0.65));
  const reach = Math.max(0.1, Math.min(1, P.floorFade ?? 0.6));
  const soft = P.floorMode === 'soft';
  const y0 = H * horizon, h = H - y0;
  const snap = getScratchCanvas('floor-snap', canvas.width, canvas.height);
  const sCtx = snap.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, canvas.width, canvas.height);
  sCtx.drawImage(canvas, 0, 0);
  let src: HTMLCanvasElement = snap, sw = canvas.width, sh = canvas.height;
  if (soft) {
    const cols = Math.max(16, Math.round(W / 7)), rows = Math.max(16, Math.round(H / 7));
    const small = getScratchCanvas('floor-small', cols, rows);
    const c2 = small.getContext('2d');
    if (c2) { c2.clearRect(0, 0, cols, rows); c2.imageSmoothingQuality = 'high'; c2.drawImage(snap, 0, 0, cols, rows); src = small; sw = cols; sh = rows; }
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(0, y0, W, h); ctx.clip();
  ctx.fillStyle = '#000'; ctx.fillRect(0, y0, W, h);
  ctx.translate(0, 2 * y0); ctx.scale(1, -1);          // a point at height y lands at 2 * y0 - y
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, sw, sh, 0, 0, W, H);
  ctx.restore();
  ctx.save();
  const g = ctx.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.35)');
  g.addColorStop(Math.min(0.95, 0.25 + reach * 0.7), 'rgba(0,0,0,0.85)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, h);
  ctx.restore();
}
