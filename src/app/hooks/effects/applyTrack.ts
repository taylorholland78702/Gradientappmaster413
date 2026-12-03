import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Track: a machine-vision layer. It looks for the brightest spots in the picture and pins a marker on each, with a small
// label beside it, and joins the markers with thin lines. Brackets draws corner brackets; Rings draws a ring with
// cross-hair ticks. Markers glide to where their spot moves instead of jumping, and fade in and out as spots appear and go.
// Everything is found on a small copy of the frame, so it costs very little.
type Mark = { x: number; y: number; a: number; r: number; id: number; seen: boolean };
let marks: Mark[] = [];
let nextId = 1;

export function applyTrack(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const thr = Math.max(0.2, Math.min(0.95, P.trackThreshold ?? 0.6));
  const maxN = Math.max(1, Math.min(12, Math.round(P.trackCount ?? 6)));
  const size = Math.max(0.5, Math.min(2, P.trackSize ?? 1));
  const rings = P.trackMode === 'rings';
  const cols = 64, rows = Math.max(8, Math.round(64 * H / W));
  const small = getScratchCanvas('track-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const d = sCtx.getImageData(0, 0, cols, rows).data;
  const lum = new Float32Array(cols * rows);
  let lo = 1, hi = 0;
  for (let i = 0; i < lum.length; i++) {
    const v = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
    lum[i] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  // threshold is measured inside the picture's own range, so a dim frame still gets markers
  const cut = lo + (hi - lo) * thr;
  const found: { x: number; y: number; v: number }[] = [];
  if (hi - lo > 0.04) {
    const gap = Math.max(3, Math.round(cols / 10));
    const cand: { x: number; y: number; v: number }[] = [];
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const v = lum[y * cols + x];
        if (v < cut) continue;
        let peak = true;
        for (let j = -1; j <= 1 && peak; j++) for (let i = -1; i <= 1; i++) if ((i || j) && lum[(y + j) * cols + x + i] > v) { peak = false; break; }
        if (peak) cand.push({ x, y, v });
      }
    }
    cand.sort((a, b) => b.v - a.v);
    for (const c of cand) {
      if (found.length >= maxN) break;
      if (found.every(f => (f.x - c.x) ** 2 + (f.y - c.y) ** 2 > gap * gap)) found.push(c);
    }
  }
  // glide existing markers to the nearest found spot; unmatched ones fade; new spots start a new marker
  marks.forEach(m => { m.seen = false; });
  const taken = new Set<number>();
  for (const f of found) {
    const fx = ((f.x + 0.5) / cols) * W, fy = ((f.y + 0.5) / rows) * H;
    let best = -1, bd = (W * 0.2) ** 2;
    marks.forEach((m, i) => {
      if (taken.has(i)) return;
      const dd = (m.x - fx) ** 2 + (m.y - fy) ** 2;
      if (dd < bd) { bd = dd; best = i; }
    });
    const rr = (0.5 + 0.5 * f.v) * Math.min(W, H) * 0.045 * size;
    if (best >= 0) {
      const m = marks[best];
      taken.add(best);
      m.x += (fx - m.x) * 0.3; m.y += (fy - m.y) * 0.3; m.r += (rr - m.r) * 0.3; m.a = Math.min(1, m.a + 0.2); m.seen = true;
    } else {
      marks.push({ x: fx, y: fy, a: 0.15, r: rr, id: nextId++, seen: true });
      taken.add(marks.length - 1);
    }
  }
  marks.forEach(m => { if (!m.seen) m.a -= 0.12; });
  marks = marks.filter(m => m.a > 0).slice(-24);
  if (!marks.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'square';
  const lw = Math.max(1, Math.min(W, H) / 540) * (rings ? 1.4 : 1.6);
  const fs = Math.max(9, Math.min(W, H) / 70);
  ctx.font = `${fs}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textBaseline = 'top';
  const stroke = (a: number) => {
    // a dark under-stroke keeps the marker readable on a bright spot
    ctx.strokeStyle = `rgba(0,0,0,${0.55 * a})`; ctx.lineWidth = lw * 2.6; ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = lw; ctx.stroke();
  };
  // links to the nearest other marker
  ctx.beginPath();
  const live = marks.filter(m => m.a > 0.3);
  live.forEach((m, i) => {
    let bj = -1, bd = Infinity;
    live.forEach((o, j) => { if (j !== i) { const dd = (o.x - m.x) ** 2 + (o.y - m.y) ** 2; if (dd < bd) { bd = dd; bj = j; } } });
    if (bj > i || (bj >= 0 && bj < i && nearestOf(live, bj) !== i)) { ctx.moveTo(m.x, m.y); ctx.lineTo(live[bj].x, live[bj].y); }
  });
  ctx.setLineDash([lw * 3, lw * 4]);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = lw; ctx.stroke();
  ctx.setLineDash([]);
  marks.forEach(m => {
    const a = Math.min(1, m.a), r = m.r;
    ctx.beginPath();
    if (rings) {
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      const t = r * 1.55;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ux, uy]) => { ctx.moveTo(m.x + ux * r * 0.7, m.y + uy * r * 0.7); ctx.lineTo(m.x + ux * t, m.y + uy * t); });
    } else {
      const c = r * 0.55;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([ux, uy]) => {
        ctx.moveTo(m.x + ux * r, m.y + uy * (r - c)); ctx.lineTo(m.x + ux * r, m.y + uy * r); ctx.lineTo(m.x + ux * (r - c), m.y + uy * r);
      });
    }
    stroke(a);
    const label = `${String(m.id % 100).padStart(2, '0')} ${(m.x / W).toFixed(2)},${(m.y / H).toFixed(2)}`;
    const lw2 = ctx.measureText(label).width + 6;
    const tx = m.x + r * 1.2 + fs * 0.3 + lw2 > W ? Math.max(4, m.x - r * 1.2 - fs * 0.3 - lw2 + 3) : m.x + r * 1.2 + fs * 0.3;
    const ty = Math.max(2, m.y - r);
    ctx.fillStyle = `rgba(0,0,0,${0.55 * a})`;
    ctx.fillRect(tx - 3, ty - 2, lw2, fs + 4);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillText(label, tx, ty);
  });
  ctx.restore();
}
const nearestOf = (live: Mark[], i: number): number => {
  let bj = -1, bd = Infinity;
  live.forEach((o, j) => { if (j !== i) { const dd = (o.x - live[i].x) ** 2 + (o.y - live[i].y) ** 2; if (dd < bd) { bd = dd; bj = j; } } });
  return bj;
};
