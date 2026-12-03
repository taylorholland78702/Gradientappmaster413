import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Edge detection drawn as neon: a Sobel pass over the picture's brightness finds the outlines, each outline takes
// its colour from the picture (pushed to full brightness), and the rest of the frame dims toward black. A blurred
// copy of the lines added on top gives the glow. The outlines are found on a half-size copy of the frame (the lines are a touch
// softer for it, and the glow hides the difference; the gradient is halved to keep the same overall brightness), and the dimming is one translucent black fill, so no full-size pixel pass runs.
export function applyNeonEdges(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H, neonStrength, neonGlow, neonDim } = P;
  const w = Math.max(3, Math.round(W / 2)), h = Math.max(3, Math.round(H / 2));
  const strength = Math.max(0.1, neonStrength ?? 2);
  const keep = 1 - Math.max(0, Math.min(1, neonDim ?? 0.85));

  const small = getScratchCanvas('neonSmall', w, h);
  const sctx = small.getContext('2d', { willReadFrequently: true });
  if (!sctx) return;
  sctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
  const d = sctx.getImageData(0, 0, w, h).data;
  const luma = new Float32Array(w * h);
  for (let p = 0, i = 0; p < luma.length; p++, i += 4) luma[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

  const lines = getScratchCanvas('neonLines', w, h);
  const lctx = lines.getContext('2d')!;
  const edge = lctx.createImageData(w, h);
  const e = edge.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const gx = luma[p - w + 1] + 2 * luma[p + 1] + luma[p + w + 1] - luma[p - w - 1] - 2 * luma[p - 1] - luma[p + w - 1];
      const gy = luma[p + w - 1] + 2 * luma[p + w] + luma[p + w + 1] - luma[p - w - 1] - 2 * luma[p - w] - luma[p - w + 1];
      const m = Math.min(1, (Math.hypot(gx, gy) / 510) * strength);
      const i = p * 4;
      const peak = Math.max(d[i], d[i + 1], d[i + 2], 1);
      e[i] = (d[i] / peak) * 255 * m; e[i + 1] = (d[i + 1] / peak) * 255 * m; e[i + 2] = (d[i + 2] / peak) * 255 * m; e[i + 3] = 255;
    }
  }
  lctx.putImageData(edge, 0, 0);

  // dim the frame already on the canvas toward black (the same as multiplying every channel by `keep`)
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `rgba(0,0,0,${1 - keep})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  const glow = Math.max(0, neonGlow ?? 6);
  if (glow > 0) {
    ctx.filter = `blur(${glow}px)`;
    ctx.drawImage(lines, 0, 0, W, H);
    ctx.filter = 'none';
  }
  ctx.drawImage(lines, 0, 0, W, H);
  ctx.restore();
}
