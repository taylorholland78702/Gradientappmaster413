import { pictureNow } from '../../utils/pictureClock';
import type { EffectCtx } from '../canvasDrawTypes';

// Filmed Screen: the picture as a camera sees a monitor it is pointed at, not the monitor itself. A dark refresh bar rolls up
// the frame (the camera's shutter and the screen's refresh never quite agree), the exposure pumps as the camera hunts for
// the right brightness, and the corners fall away like a phone lens. Cathode already makes the tube; this makes the filming.
export function applyScreen(P: EffectCtx): void {
  const { ctx, displayWidth: W, displayHeight: H } = P;
  const bar = Math.max(0, Math.min(1, P.screenBar ?? 0.5));
  const pump = Math.max(0, Math.min(1, P.screenPump ?? 0.4));
  const vig = Math.max(0, Math.min(1, P.screenVignette ?? 0.4));
  const t = pictureNow() / 1000;
  ctx.save();
  if (bar > 0) {
    const speed = P.screenMode === 'fast' ? 0.45 : 0.14;
    const bh = H * 0.32;
    const y = H - (((t * speed) % 1.5) - 0.2) * H - bh; // rolls upward
    const g = ctx.createLinearGradient(0, y, 0, y + bh);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${0.55 * bar})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, bh);
  }
  if (pump > 0) {
    const w = Math.sin(t * 1.3) * 0.6 + Math.sin(t * 3.1 + 1.7) * 0.4; // -1 to 1, never quite repeating
    if (w > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${0.12 * pump * w})`; }
    else { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(0,0,0,${0.3 * pump * -w})`; }
    ctx.fillRect(0, 0, W, H);
  }
  if (vig > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.75 * vig})`);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
