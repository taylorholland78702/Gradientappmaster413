import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Frost: the picture seen through frosted glass. A small copy of the frame is stretched back over it, which softens it into a
// blur (this works in every browser, unlike a canvas blur filter). Frosted keeps the colours; Milky also veils it in white.
export function applyFrost(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const strength = Math.max(0, Math.min(1, P.frostBlur ?? 0.5));
  const k = 1 + strength * 23; // how many times smaller the copy is
  const sw = Math.max(2, Math.round(canvas.width / k)), sh = Math.max(2, Math.round(canvas.height / k));
  const small = getScratchCanvas('frost-small', sw, sh);
  const s = small.getContext('2d');
  if (!s) return;
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'copy';
  s.globalAlpha = 1;
  s.imageSmoothingEnabled = true;
  s.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, sw, sh);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, P.frostAmount ?? 0.8));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, sw, sh, 0, 0, W, H);
  if (P.frostMode === 'milky') {
    ctx.globalAlpha = 0.22 * Math.max(0, Math.min(1, P.frostAmount ?? 0.8));
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
