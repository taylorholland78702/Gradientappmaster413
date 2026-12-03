import type { EffectCtx } from '../canvasDrawTypes';

// Smear: every frame the previous result is laid back down a few pixels along a chosen direction, a little dimmer,
// and the new frame is kept wherever it is brighter. Anything bright leaves a trail behind it that drifts and fades.
// The trail buffer lives here (one per page); it restarts whenever the frame size changes.
let buffer: HTMLCanvasElement | null = null;

export function applySmear(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const length = Math.max(0.1, Math.min(0.98, P.smearLength ?? 0.7));
  const dist = Math.max(1, Math.min(24, P.smearDistance ?? 6));
  const rad = ((P.smearAngle ?? 0) * Math.PI) / 180;
  const w = Math.max(1, Math.round(W)), h = Math.max(1, Math.round(H));
  if (!buffer || buffer.width !== w || buffer.height !== h) {
    buffer = document.createElement('canvas');
    buffer.width = w; buffer.height = h;
    const first = buffer.getContext('2d');
    first?.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
    return;
  }
  const bctx = buffer.getContext('2d');
  if (!bctx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighten';
  ctx.globalAlpha = length;
  ctx.drawImage(buffer, Math.cos(rad) * dist, Math.sin(rad) * dist, W, H);
  // a second copy half a step along fills the gaps, so the trail reads as a line rather than a row of dots
  ctx.globalAlpha = Math.sqrt(length);
  ctx.drawImage(buffer, Math.cos(rad) * dist * 0.5, Math.sin(rad) * dist * 0.5, W, H);
  ctx.restore();
  bctx.clearRect(0, 0, w, h);
  bctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
}
