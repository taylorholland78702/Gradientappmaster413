import { getCalm, calmMotion } from '../useCalm';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Shatter: the picture breaks into pieces that fly apart and pull back together. Cells cuts it into squares; Shards cuts each square in
// two triangles. How broken it is follows a pulse: a slow break every Pace seconds, and with audio on every kick breaks it too, then it
// settles back. Each piece drifts in its own fixed direction and turns a little, so the same break looks the same each time.
let envelope = 0;
let clock = 0;
let last = 0;

const hash = (a: number, b: number): number => {
  let h = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1274126177, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export function applyShatter(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const cells = Math.max(3, Math.min(20, Math.round(P.shatterCells ?? 8)));
  const scatter = Math.max(0, Math.min(1, P.shatterScatter ?? 0.6));
  const pace = Math.max(2, Math.min(20, P.shatterPace ?? 6));
  const shards = P.shatterMode === 'shards';
  const now = performance.now();
  const dt = last ? Math.min(0.1, (now - last) / 1000) * calmMotion(getCalm().motion) : 0;
  last = now;
  clock += dt;
  // the timed break: a quick rise then a long ease back, once per Pace
  const t = (clock % pace) / pace;
  const timed = t < 0.12 ? t / 0.12 : Math.pow(1 - (t - 0.12) / 0.88, 2);
  const kick = P.isFirstEffect && P.isAudioReactive ? Math.min(1, (P.audioSubBassLevel ?? 0) / 90) : 0;
  envelope = Math.max(envelope - dt * 1.4, kick > 0.35 ? kick : 0);
  const amount = P.isAudioEnabled && P.isAudioReactive ? envelope : timed;
  if (amount < 0.004) return;
  const src = getScratchCanvas('shatter-src', canvas.width, canvas.height);
  const sCtx = src.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, src.width, src.height);
  sCtx.drawImage(canvas, 0, 0);
  const cw = W / cells;
  const rows = Math.ceil(H / cw);
  const cellH = H / rows;
  const kx = src.width / W, ky = src.height / H;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const reach = Math.max(W, H) * 0.22 * scatter * amount;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cells; i++) {
      const ang = hash(i, j) * Math.PI * 2;
      const mag = 0.4 + 0.6 * hash(j + 91, i + 17);
      const spin = (hash(i + 7, j + 53) - 0.5) * 1.6 * amount * scatter;
      const dx = Math.cos(ang) * reach * mag, dy = Math.sin(ang) * reach * mag;
      const x0 = i * cw, y0 = j * cellH;
      const parts: number[][][] = shards
        ? [[[0, 0], [cw, 0], [0, cellH]], [[cw, 0], [cw, cellH], [0, cellH]]]
        : [[[0, 0], [cw, 0], [cw, cellH], [0, cellH]]];
      parts.forEach((poly, pi) => {
        const pdx = shards ? dx * (pi ? -0.7 : 1) : dx, pdy = shards ? dy * (pi ? -0.7 : 1) : dy;
        ctx.save();
        ctx.translate(x0 + cw / 2 + pdx, y0 + cellH / 2 + pdy);
        ctx.rotate(spin * (pi ? -1 : 1));
        ctx.translate(-cw / 2, -cellH / 2);
        ctx.beginPath();
        poly.forEach(([px, py], n) => (n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(src, x0 * kx, y0 * ky, cw * kx, cellH * ky, 0, 0, cw, cellH);
        ctx.restore();
      });
    }
  }
  ctx.restore();
}
