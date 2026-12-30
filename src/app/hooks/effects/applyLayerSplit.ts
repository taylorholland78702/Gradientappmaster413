import { pictureNow } from '../../utils/pictureClock';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import { drawSecondGradient } from './applyLayer';
import type { EffectCtx } from '../canvasDrawTypes';

// Layer Split: the second gradient shows through only part of the frame. Bars cuts it into stripes that slide across; Diagonal
// is one soft-edged band that sweeps over the picture and comes round again.
export function applyLayerSplit(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const second = drawSecondGradient(P, 'layersplit-second', P.splitStyle ?? 1);
  if (!second) return;
  const mask = getScratchCanvas('layersplit-masked', canvas.width, canvas.height);
  const m = mask.getContext('2d');
  if (!m) return;
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  m.clearRect(0, 0, mask.width, mask.height);
  m.drawImage(second, 0, 0);
  m.setTransform(ctx.getTransform());
  m.globalCompositeOperation = 'destination-in';
  const t = pictureNow() / 1000;
  const size = Math.max(0.05, Math.min(1, P.splitSize ?? 0.4));
  if (P.splitMode === 'diagonal') {
    const d = Math.hypot(W, H);
    const c = ((t * 0.08) % 1.4 - 0.2) * d;
    const half = d * size * 0.5;
    const g = m.createLinearGradient(c - half - 0.0, c - half, c + half, c + half);
    const a = Math.max(0.02, 0.3 * size);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(a, 'rgba(0,0,0,1)'); g.addColorStop(1 - a, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    m.fillStyle = g;
    m.fillRect(0, 0, W, H);
  } else {
    const n = 8;
    const pitch = W / n, bw = pitch * size;
    const off = (t * pitch * 0.5) % pitch;
    // One path, filled once: each fill with destination-in would otherwise keep only its own stripe and erase the rest.
    m.fillStyle = '#000';
    m.beginPath();
    for (let i = -1; i <= n; i++) m.rect(i * pitch + off, 0, bw, H);
    m.fill();
  }
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, P.splitOpacity ?? 0.9));
  ctx.drawImage(mask, 0, 0, mask.width, mask.height, 0, 0, W, H);
  ctx.restore();
}
