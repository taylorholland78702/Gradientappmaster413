import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Slats: the picture is cut into horizontal slats, like window blinds, with a dark gap between them. Slide moves each slat
// sideways on its own beat (the picture wraps round); Tilt turns each slat so its top catches the light and its bottom falls
// into shade, one after another. A glint runs across all of them.
export function applySlats(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const n = Math.round(Math.max(6, Math.min(64, P.slatsCount ?? 24)));
  const shift = Math.max(0, Math.min(1, P.slatsShift ?? 0.5));
  const tilt = P.slatsMode === 'tilt';
  const snap = getScratchCanvas('slats-snap', canvas.width, canvas.height);
  const sCtx = snap.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, canvas.width, canvas.height);
  sCtx.drawImage(canvas, 0, 0);
  const k = canvas.width / W, t = pictureNow() / 1000, h = H / n;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const y0 = i * h;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y0, W, h); ctx.clip();
    if (!tilt && shift > 0) {
      const off = Math.sin(t * 0.8 + i * 0.55) * shift * W * 0.12 * (i % 2 ? 1 : -0.7);
      for (const dx of [0, -W, W]) ctx.drawImage(snap, 0, y0 * k, canvas.width, h * k, off + dx, y0, W, h);
    }
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    if (tilt) {
      const phase = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 0.35) * (0.3 + 0.7 * shift);
      g.addColorStop(0, `rgba(255,255,255,${0.4 * phase})`);
      g.addColorStop(0.5, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${0.15 + 0.5 * (1 - phase)})`);
    } else {
      g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.4)');
    }
    ctx.fillStyle = g; ctx.fillRect(0, y0, W, h);
    ctx.restore();
    const gap = Math.max(1, h * 0.1);
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(0, y0 + h - gap, W, gap);
  }
  // a glint travelling across every slat
  const gx = ((t * 0.25) % 1.4 - 0.2) * W, gw = W * 0.16;
  const gl = ctx.createLinearGradient(gx - gw, 0, gx + gw, 0);
  gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
