import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Signal Loss: a failing tape or broadcast. The picture tears into bands that slip sideways, dropout dashes flash across it,
// and static creeps in. Everything is re-rolled a dozen times a second so it jitters like a bad signal, not a smooth wobble.
const hash = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function applyLoss(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const slip = Math.max(0, Math.min(1, P.lossSlip ?? 0.4));
  const stat = Math.max(0, Math.min(1, P.lossStatic ?? 0.3));
  const tick = Math.floor(pictureNow() / 80);
  const snap = getScratchCanvas('loss-snap', canvas.width, canvas.height);
  const s = snap.getContext('2d');
  if (!s) return;
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.globalAlpha = 1;
  s.drawImage(canvas, 0, 0);
  const k = canvas.width / W;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const bands = Math.round(3 + 9 * slip);
  for (let i = 0; i < bands; i++) {
    const r = hash(tick * 31 + i * 7.7);
    if (r > 0.35 + 0.6 * slip) continue; // not every band tears every moment
    const y = hash(tick * 17 + i * 3.1) * H, h = (0.01 + 0.07 * hash(tick * 5 + i)) * H;
    const dx = (hash(tick * 11 + i * 9.3) - 0.5) * 2 * W * 0.12 * (0.2 + slip);
    ctx.drawImage(snap, 0, y * k, snap.width, h * k, dx, y, W, h);
    // the colour fringe a slipping tape leaves behind the band
    if (P.lossMode === 'broadcast') {
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.25;
      ctx.drawImage(snap, 0, y * k, snap.width, h * k, dx * 1.6, y, W, h);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  }
  const dashes = Math.round(stat * 60);
  for (let i = 0; i < dashes; i++) {
    const x = hash(tick * 13 + i * 2.3) * W, y = hash(tick * 29 + i * 5.9) * H, w = (0.02 + 0.2 * hash(i + tick)) * W * 0.3;
    ctx.fillStyle = hash(i * 3 + tick) > 0.45 ? `rgba(255,255,255,${0.15 + 0.5 * stat})` : `rgba(0,0,0,${0.3 + 0.4 * stat})`;
    ctx.fillRect(x, y, w, Math.max(1, H / 500));
  }
  ctx.restore();
}
