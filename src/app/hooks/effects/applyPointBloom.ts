import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Point Bloom: the picture becomes a field of glowing points on black. The picture is sampled once per grid cell; each point takes
// that cell's colour and swells with its brightness, dark cells stay empty, and everything is added together (so overlaps
// brighten, like light). A soft halo is made by shrinking the points picture and stretching it back, twice, so it works without
// any canvas blur filter. Rings draws each point as a hollow ring instead of a filled disc.
export function applyPointBloom(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const size = Math.max(4, Math.min(28, P.pointBloomSize ?? 10));
  const glow = Math.max(0, Math.min(1, P.pointBloomGlow ?? 0.6));
  const rings = P.pointBloomMode === 'rings';
  const cols = Math.max(1, Math.ceil(W / size)), rows = Math.max(1, Math.ceil(H / size));
  const small = getScratchCanvas('point-bloom-sample', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const data = sCtx.getImageData(0, 0, cols, rows).data;
  const pw = Math.max(1, Math.round(W)), ph = Math.max(1, Math.round(H));
  const pts = getScratchCanvas('point-bloom-points', pw, ph);
  const pCtx = pts.getContext('2d');
  if (!pCtx) return;
  pCtx.globalCompositeOperation = 'source-over';
  pCtx.fillStyle = '#000';
  pCtx.fillRect(0, 0, pw, ph);
  pCtx.globalCompositeOperation = 'lighter';
  pCtx.lineWidth = Math.max(1, size * 0.12);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = (j * cols + i) * 4;
      const r = data[k], g = data[k + 1], b = data[k + 2];
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      if (lum < 0.06) continue;
      const rad = size * 0.5 * (0.25 + 0.85 * lum);
      pCtx.fillStyle = pCtx.strokeStyle = `rgb(${Math.min(255, r * 1.25) | 0},${Math.min(255, g * 1.25) | 0},${Math.min(255, b * 1.25) | 0})`;
      pCtx.beginPath();
      pCtx.arc((i + 0.5) * size, (j + 0.5) * size, rad, 0, Math.PI * 2);
      if (rings) pCtx.stroke(); else pCtx.fill();
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(pts, 0, 0, W, H);
  if (glow > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    const levels: Array<[number, number]> = [[8, 1.0], [22, 0.8]];
    for (const [div, gain] of levels) {
      const gw = Math.max(2, Math.round(pw / div)), gh = Math.max(2, Math.round(ph / div));
      const halo = getScratchCanvas('point-bloom-halo-' + div, gw, gh);
      const hCtx = halo.getContext('2d');
      if (!hCtx) continue;
      hCtx.imageSmoothingEnabled = true;
      hCtx.globalCompositeOperation = 'source-over';
      hCtx.drawImage(pts, 0, 0, pw, ph, 0, 0, gw, gh);
      ctx.globalAlpha = Math.min(1, glow * gain * 1.4);
      ctx.drawImage(halo, 0, 0, gw, gh, 0, 0, W, H);
    }
  }
  ctx.restore();
}
