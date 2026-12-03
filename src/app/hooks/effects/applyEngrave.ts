import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Engrave: the picture redrawn as engraving. Evenly spaced parallel lines on black; each line swells where the picture
// is bright and thins to nothing where it is dark (unless Floor holds a minimum), in the colour found under it.
export function applyEngrave(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const gap = Math.max(3, Math.min(24, Math.round(P.engraveSpacing ?? 8)));
  const ang = ((P.engraveAngle ?? 45) * Math.PI) / 180;
  const floor = Math.max(0, Math.min(1, P.engraveFloor ?? 0));
  const cos = Math.cos(ang), sin = Math.sin(ang);
  // sample the picture at about the line spacing
  const sw = Math.max(8, Math.ceil(W / (gap * 0.5))), sh = Math.max(8, Math.ceil(H / (gap * 0.5)));
  const small = getScratchCanvas('engrave-small', sw, sh);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, sw, sh);
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, sw, sh);
  const px = sCtx.getImageData(0, 0, sw, sh).data;
  const sx = sw / W, sy = sh / H;
  const sample = (x: number, y: number): [number, number, number, number] => {
    const ix = Math.max(0, Math.min(sw - 1, Math.floor(x * sx)));
    const iy = Math.max(0, Math.min(sh - 1, Math.floor(y * sy)));
    const i = (iy * sw + ix) * 4;
    return [px[i], px[i + 1], px[i + 2], (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255];
  };
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  // lines run along (cos, sin); stack them along the normal (-sin, cos). The span covers the whole frame at any angle.
  const half = Math.hypot(W, H) / 2;
  const cx = W / 2, cy = H / 2;
  const step = Math.max(2, gap * 0.5);
  const nx = -sin, ny = cos;
  for (let off = -half; off <= half; off += gap) {
    let prev: { x: number; y: number; t: number } | null = null;
    for (let s = -half; s <= half; s += step) {
      const x = cx + cos * s - sin * off, y = cy + sin * s + cos * off;
      if (x < -gap || y < -gap || x > W + gap || y > H + gap) { prev = null; continue; }
      const [r, g, b, l] = sample(x, y);
      const t = Math.max(l < 0.02 && floor === 0 ? 0 : 0.35, Math.pow(l, 0.5) * gap * 0.5, floor * gap * 0.45);
      if (prev && (t > 0 || prev.t > 0)) {
        // bring the line colour up to full strength so thin lines stay vivid
        const k = 255 / Math.max(r, g, b, 40);
        ctx.fillStyle = `rgb(${Math.min(255, Math.round(r * k))},${Math.min(255, Math.round(g * k))},${Math.min(255, Math.round(b * k))})`;
        ctx.beginPath();
        ctx.moveTo(prev.x - nx * prev.t, prev.y - ny * prev.t);
        ctx.lineTo(x - nx * t, y - ny * t);
        ctx.lineTo(x + nx * t, y + ny * t);
        ctx.lineTo(prev.x + nx * prev.t, prev.y + ny * prev.t);
        ctx.closePath();
        ctx.fill();
      }
      prev = { x, y, t };
    }
  }
  ctx.restore();
}
