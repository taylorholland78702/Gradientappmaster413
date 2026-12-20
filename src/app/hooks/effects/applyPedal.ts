import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Pedal: a three-knob video-feedback box in one effect. Bias lifts the blacks and tints them (warm or cold), Gain pushes contrast
// and punch, Feedback feeds the last frame back in, slightly bigger and turned, so bright parts smear into trails and tunnels.
export function applyPedal(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const bias = Math.max(0, Math.min(1, P.pedalBias ?? 0.3));
  const gain = Math.max(0, Math.min(1, P.pedalGain ?? 0.4));
  const fb = Math.max(0, Math.min(1, P.pedalFeedback ?? 0.5));
  const snap = getScratchCanvas('pedal-snap', canvas.width, canvas.height);
  const prev = getScratchCanvas('pedal-prev', canvas.width, canvas.height);
  const s = snap.getContext('2d'), p = prev.getContext('2d');
  if (!s || !p) return;
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.globalAlpha = 1;
  s.drawImage(canvas, 0, 0);
  ctx.save();
  // Feedback: last frame, grown and turned a touch about the centre, laid back in.
  if (fb > 0) {
    const grow = 1 + 0.012 + 0.03 * fb, turn = 0.004 + 0.012 * fb;
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.9 * fb;
    ctx.translate(W / 2, H / 2); ctx.rotate(turn); ctx.scale(grow, grow); ctx.translate(-W / 2, -H / 2);
    ctx.drawImage(prev, 0, 0, prev.width, prev.height, 0, 0, W, H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore(); ctx.save();
  }
  // Gain: the frame laid over itself to deepen the darks and push the lights.
  if (gain > 0) {
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = gain;
    ctx.drawImage(snap, 0, 0, snap.width, snap.height, 0, 0, W, H);
    if (gain > 0.6) {
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = (gain - 0.6) * 1.5;
      ctx.drawImage(snap, 0, 0, snap.width, snap.height, 0, 0, W, H);
    }
  }
  // Bias: raise the blacks with a tint.
  if (bias > 0) {
    ctx.globalCompositeOperation = 'lighten';
    ctx.globalAlpha = 1;
    const a = 0.32 * bias;
    ctx.fillStyle = P.pedalMode === 'cold' ? `rgba(40,90,150,${a})` : `rgba(150,80,30,${a})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  // Keep what was just made for the next frame's feedback.
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalCompositeOperation = 'copy'; p.globalAlpha = 1;
  p.drawImage(canvas, 0, 0);
}
