import type { EffectCtx } from '../canvasDrawTypes';

// Poster Frame: a bevelled border around the picture, like a glossy print in a slim frame. Rainbow is a shifting spectrum
// that slowly turns; Chrome is bright metal. The bevel lights the top and left edges and shades the bottom and right, both
// outside and inside, and the inside edge casts a soft shadow onto the picture.
export function applyPosterFrame(P: EffectCtx): void {
  const { ctx, displayWidth: W, displayHeight: H } = P;
  const m = Math.max(0.02, Math.min(0.12, P.posterWidth ?? 0.05)) * W;
  const bevel = Math.max(0, Math.min(1, P.posterBevel ?? 0.7));
  const chrome = P.posterMode === 'chrome';
  const t = performance.now() / 1000;
  ctx.save();
  // the border itself: everything outside the inner rectangle
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(m, m, W - 2 * m, H - 2 * m);
  const g = ctx.createLinearGradient(0, 0, W, H);
  if (chrome) {
    const stops = [0, 0.18, 0.32, 0.5, 0.66, 0.82, 1], tones = [200, 250, 120, 235, 110, 245, 190];
    stops.forEach((s, k) => { const v = tones[k]; g.addColorStop(s, `rgb(${v},${v},${Math.min(255, v + 8)})`); });
  } else {
    for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, `hsl(${(k * 60 + t * 18) % 360} 90% 58%)`);
  }
  ctx.fillStyle = g;
  ctx.fill('evenodd');
  if (bevel > 0) {
    const w = Math.max(1.5, m * 0.16 * (0.4 + bevel));
    const edge = (x1: number, y1: number, x2: number, y2: number, color: string) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    const hi = `rgba(255,255,255,${0.55 * bevel})`, lo = `rgba(0,0,0,${0.5 * bevel})`;
    // outer edge: light on top and left, dark on bottom and right
    edge(w / 2, w / 2, W - w / 2, w / 2, hi); edge(w / 2, w / 2, w / 2, H - w / 2, hi);
    edge(w / 2, H - w / 2, W - w / 2, H - w / 2, lo); edge(W - w / 2, w / 2, W - w / 2, H - w / 2, lo);
    // inner edge: the other way round, as the frame steps down to the picture
    edge(m - w / 2, m - w / 2, W - m + w / 2, m - w / 2, lo); edge(m - w / 2, m - w / 2, m - w / 2, H - m + w / 2, lo);
    edge(m - w / 2, H - m + w / 2, W - m + w / 2, H - m + w / 2, hi); edge(W - m + w / 2, m - w / 2, W - m + w / 2, H - m + w / 2, hi);
  }
  // soft shadow of the frame falling on the picture
  ctx.beginPath(); ctx.rect(m, m, W - 2 * m, H - 2 * m); ctx.clip();
  ctx.shadowColor = `rgba(0,0,0,${0.55 * (0.3 + 0.7 * bevel)})`; ctx.shadowBlur = m * 0.5;
  ctx.strokeStyle = 'rgba(0,0,0,1)'; ctx.lineWidth = 2; ctx.strokeRect(m - 1, m - 1, W - 2 * m + 2, H - 2 * m + 2);
  ctx.restore();
}
