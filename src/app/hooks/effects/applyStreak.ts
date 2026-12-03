import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Anamorphic-lens streak: pick out the brightest spots, pull them out sideways into long thin lines, tint them
// cool and add them back over the picture.
export function applyStreak(P: EffectCtx): void {
  const { ctx, canvas, displayWidth, displayHeight } = P;
  // Bass pushes the streaks brighter and a little longer, so they flare on a kick.
  const bass = P.isAudioReactive ? Math.min(1, (P.audioSubBassLevel ?? 0) / 5) : 0;
  const amount = Math.max(0, Math.min(1, (P.streakAmount ?? 0.6) + bass * 0.45));
  if (amount <= 0) return;
  const length = Math.max(0, Math.min(1, (P.streakLength ?? 0.6) + bass * 0.25));
  const threshold = Math.max(0.2, Math.min(0.95, P.streakThreshold ?? 0.6));
  const tint = Math.max(0, Math.min(1, P.streakTint ?? 0.5));
  const rad = ((P.streakAngle ?? 0) * Math.PI) / 180;
  const ax = Math.cos(rad), ay = Math.sin(rad);

  // Work at a quarter of the size: the streaks are soft anyway and this keeps the cost low.
  const sw = Math.max(8, Math.round(displayWidth / 4));
  const sh = Math.max(8, Math.round(displayHeight / 4));
  const hi = getScratchCanvas('streak-hi', sw, sh);
  const hiCtx = hi.getContext('2d');
  if (!hiCtx) return;
  hiCtx.save();
  hiCtx.clearRect(0, 0, sw, sh);
  // brightness maps the threshold to mid-grey, then a hard contrast keeps only what was brighter than it.
  hiCtx.filter = `brightness(${(0.5 / threshold).toFixed(3)}) contrast(8)`;
  hiCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, sw, sh);
  hiCtx.restore();

  // Smear each bright spot along the chosen angle by laying the highlights down again at growing offsets, left and right, each
  // fainter than the last. That gives real long lines (a blur would only soften the spot).
  const wide = getScratchCanvas('streak-wide', sw, sh);
  const wCtx = wide.getContext('2d');
  if (!wCtx) return;
  wCtx.save();
  wCtx.clearRect(0, 0, sw, sh);
  wCtx.globalCompositeOperation = 'lighter';
  const reach = sw * (0.04 + 0.5 * length);
  // copies about a pixel and a half apart so they blend into a line instead of showing as separate ghosts
  const steps = Math.max(8, Math.min(120, Math.ceil(reach / 1.5)));
  wCtx.drawImage(hi, 0, 0);
  for (let k = 1; k <= steps; k++) {
    const f = k / steps;
    wCtx.globalAlpha = Math.pow(1 - f, 2) * 0.35 * (24 / steps);
    const dx = f * reach;
    wCtx.drawImage(hi, dx * ax, dx * ay);
    wCtx.drawImage(hi, -dx * ax, -dx * ay);
  }
  wCtx.globalAlpha = 1;
  // tint: multiply towards a cool blue
  wCtx.globalCompositeOperation = 'multiply';
  wCtx.fillStyle = `rgb(${Math.round(255 - 165 * tint)},${Math.round(255 - 85 * tint)},255)`;
  wCtx.fillRect(0, 0, sw, sh);
  wCtx.restore();

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = amount;
  ctx.drawImage(wide, 0, 0, sw, sh, 0, 0, displayWidth, displayHeight);
  ctx.restore();
}
