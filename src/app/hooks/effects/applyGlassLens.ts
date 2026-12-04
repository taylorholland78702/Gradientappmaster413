import { getCalm, calmMotion } from '../useCalm';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Glass Lens: the picture seen through a field of glass. Ball puts a drifting grid of glass balls over it; each ball shows a small,
// upside-down copy of what is behind it, with a dark rim and a bright highlight. Flower makes each lens six overlapping petals
// plus a centre, each petal magnifying the picture a little off to one side and tinted its own colour, like a faceted prism.
// Power is how strongly the glass bends the picture. The lenses drift slowly in a loop, so nothing jumps.
let clock = 0;
let last = 0;

export function applyGlassLens(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const size = Math.max(12, Math.min(60, P.glassLensSize ?? 28));
  const power = Math.max(0, Math.min(1, P.glassLensPower ?? 0.6));
  const drift = Math.max(0, Math.min(2, P.glassLensDrift ?? 0.5));
  const flower = P.glassLensMode === 'flower';
  const now = performance.now();
  clock += last ? Math.min(0.1, (now - last) / 1000) * calmMotion(getCalm().motion) : 0;
  last = now;
  const kx = canvas.width / W, ky = canvas.height / H;
  const dia = (Math.min(W, H) * size) / 100;
  const r = dia / 2;
  // a lens near the edge looks at picture beyond the frame, so the copy gets a mirrored border all round
  const padX = Math.ceil(Math.min(W * 0.5, r * 2.2) * kx), padY = Math.ceil(Math.min(H * 0.5, r * 2.2) * ky);
  const cw = canvas.width, ch = canvas.height;
  const src = getScratchCanvas('glasslens-src', cw + padX * 2, ch + padY * 2);
  const sCtx = src.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, src.width, src.height);
  for (let iy = -1; iy <= 1; iy++) {
    for (let ix = -1; ix <= 1; ix++) {
      // each tile is the frame, flipped when it sits beside the original, so the border mirrors the edge
      const w = ix ? padX : cw, h = iy ? padY : ch;
      const sx = ix < 0 ? 0 : ix > 0 ? cw - padX : 0, sy = iy < 0 ? 0 : iy > 0 ? ch - padY : 0;
      const dx = ix < 0 ? 0 : ix > 0 ? padX + cw : padX, dy = iy < 0 ? 0 : iy > 0 ? padY + ch : padY;
      sCtx.save();
      sCtx.translate(dx + w / 2, dy + h / 2);
      sCtx.scale(ix ? -1 : 1, iy ? -1 : 1);
      sCtx.drawImage(canvas, sx, sy, w, h, -w / 2, -h / 2, w, h);
      sCtx.restore();
    }
  }
  const stepX = flower ? dia * 1.55 : dia * 1.04, stepY = flower ? dia * 1.35 : dia * 0.9;
  const ph = clock * drift * 0.6;
  const ox = Math.sin(ph) * dia * 0.25, oy = Math.cos(ph * 0.8) * dia * 0.25;
  const cols = Math.ceil(W / stepX) + 2, rows = Math.ceil(H / stepY) + 2;
  // one disc of glass: shows the source around (cx, cy), scaled by s about (px, py) (negative s turns it upside down)
  const disc = (px: number, py: number, rad: number, cx: number, cy: number, s: number) => {
    const k = Math.abs(s);
    const rs = rad / k;
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(px, py);
    ctx.scale(s < 0 ? -1 : 1, s < 0 ? -1 : 1);
    ctx.drawImage(src, (cx - rs) * kx + padX, (cy - rs) * ky + padY, 2 * rs * kx, 2 * rs * ky, -rad, -rad, 2 * rad, 2 * rad);
    ctx.restore();
  };
  const shine = (px: number, py: number, rad: number, strength: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.clip();
    const edge = ctx.createRadialGradient(px, py, rad * 0.55, px, py, rad);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, `rgba(0,0,0,${0.5 * strength})`);
    ctx.fillStyle = edge;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    const hl = ctx.createRadialGradient(px - rad * 0.35, py - rad * 0.4, 0, px - rad * 0.35, py - rad * 0.4, rad * 0.5);
    hl.addColorStop(0, `rgba(255,255,255,${0.75 * strength})`);
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    ctx.restore();
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * strength})`;
    ctx.lineWidth = Math.max(1, rad / 60);
    ctx.beginPath();
    ctx.arc(px, py, rad - ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.stroke();
  };
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  for (let j = -1; j < rows; j++) {
    for (let i = -1; i < cols; i++) {
      const cx = i * stepX + (j & 1 ? stepX / 2 : 0) + ox, cy = j * stepY + oy;
      if (cx < -r * 2 || cx > W + r * 2 || cy < -r * 2 || cy > H + r * 2) continue;
      if (!flower) {
        // a glass ball turns the picture upside down and shrinks it; more Power shows more of what is behind
        disc(cx, cy, r, cx, cy, -(0.5 + 0.9 * (1 - power)));
        shine(cx, cy, r, 0.5 + 0.5 * power);
      } else {
        const pr = r * 0.52;
        const spin = ph * 0.5;
        const mag = 1 + 0.35 + power * 0.9;
        for (let n = 0; n < 7; n++) {
          const a = spin + (n * Math.PI * 2) / 6;
          const dx = n === 6 ? 0 : Math.cos(a) * r * 0.5, dy = n === 6 ? 0 : Math.sin(a) * r * 0.5;
          const px = cx + dx, py = cy + dy;
          // each petal looks at the picture a little off towards its own side
          disc(px, py, pr, px + dx * power * 0.9, py + dy * power * 0.9, mag);
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.clip();
          ctx.globalCompositeOperation = 'soft-light';
          ctx.fillStyle = `hsla(${n === 6 ? 0 : (n * 60 + clock * 20 * drift) % 360}, ${n === 6 ? 0 : 90}%, ${n === 6 ? 90 : 55}%, ${0.25 + 0.45 * power})`;
          ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
          ctx.restore();
          shine(px, py, pr, 0.45 + 0.4 * power);
        }
      }
    }
  }
  ctx.restore();
}
