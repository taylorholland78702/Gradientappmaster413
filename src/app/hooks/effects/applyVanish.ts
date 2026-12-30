import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Vanish: the picture is laid on a floor that runs away to a horizon, repeating as it recedes, so any look becomes a corridor of
// itself. Floor keeps the top of the picture and replaces the rest with the receding plane; Tunnel does the same above and below
// the middle line. It works a row at a time: each row of the floor reads a strip of the picture that gets wider the further
// away the row is, and the picture is tiled three wide so the sides wrap. Rows near the horizon fade into the dark.
export function applyVanish(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const depth = Math.max(0.3, Math.min(2, P.vanishDepth ?? 1));
  const scroll = Math.max(0, Math.min(1, P.vanishScroll ?? 0.4));
  const tunnel = P.vanishMode === 'tunnel';
  const horizon = tunnel ? H / 2 : H * 0.42;
  const sw = canvas.width, sh = canvas.height;
  const snap = getScratchCanvas('vanish-snap', sw * 3, sh);
  const sCtx = snap.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, sw * 3, sh);
  for (let i = 0; i < 3; i++) sCtx.drawImage(canvas, i * sw, 0);
  const time = pictureNow() / 1000;
  const below = H - horizon, step = 2;
  ctx.save();
  ctx.fillStyle = '#000';
  if (tunnel) ctx.fillRect(0, 0, W, H); else ctx.fillRect(0, horizon, W, below);
  ctx.imageSmoothingEnabled = true;
  for (let y = 0; y < below; y += step) {
    const t = (y + step / 2) / below;                         // 0 at the horizon, 1 at the bottom edge
    const z = depth / Math.max(t, 0.02);                      // how far away this row is
    const slice = Math.min(sw * 2.8, sw * 0.45 * z);          // wider strip of the picture the further away
    const sx = sw * 1.5 - slice / 2;
    const v = (((z * 0.22 + time * scroll * 0.5) % 1) + 1) % 1 * (sh - 1);
    ctx.drawImage(snap, sx, v, slice, 1, 0, horizon + y, W, step);
    if (tunnel) ctx.drawImage(snap, sx, v, slice, 1, 0, horizon - y - step, W, step);
  }
  // fade into the dark at the horizon
  const reach = Math.min(below * 0.5, H * 0.3);
  const g = ctx.createLinearGradient(0, horizon, 0, horizon + reach);
  g.addColorStop(0, 'rgba(0,0,0,0.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, reach);
  if (tunnel) {
    const g2 = ctx.createLinearGradient(0, horizon, 0, horizon - reach);
    g2.addColorStop(0, 'rgba(0,0,0,0.92)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, horizon - reach, W, reach);
  }
  ctx.restore();
}
