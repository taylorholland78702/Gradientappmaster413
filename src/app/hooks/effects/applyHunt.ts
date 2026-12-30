import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Focus Hunt: a camera's autofocus failing to settle. The picture drifts out of focus and snaps or eases back, with a faint
// colour fringe on the soft edges. Smooth breathes slowly; Snappy lurches and overshoots like a cheap phone lens.
export function applyHunt(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const amount = Math.max(0, Math.min(1, P.huntBlur ?? 0.5));
  const pace = Math.max(0, Math.min(1, P.huntPace ?? 0.4));
  const t = pictureNow() / 1000 * (0.25 + 1.5 * pace);
  let phase: number;
  if (P.huntMode === 'snappy') {
    const c = t % 4; // sit sharp, lurch out, hold, snap back
    phase = c < 1.5 ? 0 : c < 1.8 ? (c - 1.5) / 0.3 : c < 3.3 ? 1 - 0.15 * Math.sin((c - 1.8) * 4) : c < 3.5 ? 1 - (c - 3.3) / 0.2 : 0;
    phase = Math.max(0, Math.min(1.1, phase));
  } else {
    phase = 0.5 - 0.5 * Math.cos(t * 1.1) * (0.7 + 0.3 * Math.sin(t * 0.37));
  }
  const k = 1 + amount * phase * 22;
  if (k < 1.15) return;
  const sw = Math.max(2, Math.round(canvas.width / k)), sh = Math.max(2, Math.round(canvas.height / k));
  const small = getScratchCanvas('hunt-small', sw, sh);
  const s = small.getContext('2d');
  if (!s) return;
  s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'copy'; s.globalAlpha = 1; s.imageSmoothingEnabled = true;
  s.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, sw, sh);
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = Math.min(1, phase * 1.2 + 0.1);
  ctx.drawImage(small, 0, 0, sw, sh, 0, 0, W, H);
  const f = Math.max(1, W * 0.004 * phase * amount * 4);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.12 * phase;
  ctx.drawImage(small, 0, 0, sw, sh, f, 0, W, H);
  ctx.drawImage(small, 0, 0, sw, sh, -f, 0, W, H);
  ctx.restore();
}
