import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Annotate: technical-drawing marks laid over the picture, the way a tracking or survey overlay marks what it found. The
// brightest spots are found on a small copy of the frame, each with the size of the glow around it, then marked as boxes
// with corner brackets, a dotted path joining them, dashed guide lines, or small x and + marks. Points ease toward where
// they are found so the marks glide instead of jumping. The ink is dark on a light picture and white on a dark one.
interface Pt { x: number; y: number; hw: number; hh: number }
let tracked: Pt[] = [];

function findPoints(data: Uint8ClampedArray, cols: number, rows: number, count: number): Pt[] {
  const lum = new Float32Array(cols * rows);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) lum[p] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  // a light 3x3 smoothing so single noisy pixels are not taken for peaks
  const sm = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
      s += lum[yy * cols + xx]; n++;
    }
    sm[y * cols + x] = s / n;
  }
  const taken = new Uint8Array(cols * rows);
  const sup = Math.max(3, Math.round(cols * 0.12));
  const out: Pt[] = [];
  for (let k = 0; k < count; k++) {
    let best = -1, bi = -1;
    for (let i = 0; i < sm.length; i++) if (!taken[i] && sm[i] > best) { best = sm[i]; bi = i; }
    if (bi < 0 || best < 0.12) break;
    const px = bi % cols, py = (bi / cols) | 0;
    // how far the glow around the peak reaches in each direction, until it falls to about half the peak
    const reach = (dx: number, dy: number) => {
      let d = 0;
      while (d < sup * 2) {
        const xx = px + dx * (d + 1), yy = py + dy * (d + 1);
        if (xx < 0 || yy < 0 || xx >= cols || yy >= rows || sm[yy * cols + xx] < best * 0.55) break;
        d++;
      }
      return d + 0.5;
    };
    const hw = (reach(1, 0) + reach(-1, 0)) / 2 / cols;
    const hh = (reach(0, 1) + reach(0, -1)) / 2 / rows;
    out.push({ x: (px + 0.5) / cols, y: (py + 0.5) / rows, hw, hh });
    for (let y = Math.max(0, py - sup); y <= Math.min(rows - 1, py + sup); y++)
      for (let x = Math.max(0, px - sup); x <= Math.min(cols - 1, px + sup); x++) taken[y * cols + x] = 1;
  }
  return out;
}

function follow(found: Pt[]): Pt[] {
  const next: Pt[] = found.map(f => {
    let near: Pt | null = null, nd = 0.18;
    for (const t of tracked) { const d = Math.hypot(t.x - f.x, t.y - f.y); if (d < nd) { nd = d; near = t; } }
    if (!near) return f;
    const a = 0.22;
    return { x: near.x + (f.x - near.x) * a, y: near.y + (f.y - near.y) * a, hw: near.hw + (f.hw - near.hw) * a, hh: near.hh + (f.hh - near.hh) * a };
  });
  tracked = next;
  return next;
}

export function applyAnnotate(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const mode = P.annotateMode ?? 'boxes';
  const count = Math.max(1, Math.min(12, Math.round(P.annotateCount ?? 5)));
  const size = Math.max(0.4, Math.min(2, P.annotateSize ?? 1));
  const cols = 64, rows = Math.max(8, Math.round(64 * H / W));
  const small = getScratchCanvas('annotate-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const data = sCtx.getImageData(0, 0, cols, rows).data;
  let mean = 0;
  for (let i = 0; i < data.length; i += 4) mean += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  mean /= cols * rows;
  const pts = follow(findPoints(data, cols, rows, count));
  if (pts.length === 0) return;
  const ink = mean > 0.55 ? '#121212' : '#ffffff';
  const u = (W / 800) * size;
  const dash = performance.now() / 70;
  ctx.save();
  ctx.strokeStyle = ink; ctx.fillStyle = ink;
  ctx.lineWidth = Math.max(1, (W / 700));
  ctx.lineCap = 'round';
  const X = (p: Pt) => p.x * W, Y = (p: Pt) => p.y * H;
  const cross = (cx: number, cy: number, r: number, plus: boolean) => {
    ctx.beginPath();
    if (plus) { ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); }
    else { ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); }
    ctx.stroke();
  };
  if (mode === 'boxes') {
    for (const p of pts) {
      const bw = Math.min(W * 0.26 * size, Math.max(18 * u, p.hw * W * 2.2 * size)), bh = Math.min(H * 0.26 * size, Math.max(18 * u, p.hh * H * 2.2 * size));
      const x0 = X(p) - bw / 2, y0 = Y(p) - bh / 2;
      ctx.globalAlpha = 0.55; ctx.setLineDash([2, 4]); ctx.lineDashOffset = -dash;
      ctx.strokeRect(x0, y0, bw, bh);
      ctx.setLineDash([]); ctx.globalAlpha = 0.95;
      const L = Math.min(bw, bh) * 0.28;
      ctx.beginPath();
      for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + bw, y0, -1, 1], [x0, y0 + bh, 1, -1], [x0 + bw, y0 + bh, -1, -1]] as const) {
        ctx.moveTo(cx + sx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * L);
      }
      ctx.stroke();
      cross(X(p), Y(p), 3 * u, true);
    }
  } else if (mode === 'path') {
    const sorted = [...pts].sort((a, b) => a.x - b.x);
    ctx.globalAlpha = 0.8; ctx.setLineDash([1, 6 * u]); ctx.lineDashOffset = -dash; ctx.lineWidth = Math.max(1.5, 2 * u);
    ctx.beginPath();
    sorted.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 0.95;
    for (const p of sorted) { ctx.beginPath(); ctx.arc(X(p), Y(p), 2.6 * u, 0, Math.PI * 2); ctx.fill(); }
    if (sorted.length > 1) {
      const xs = sorted.map(X), ys = sorted.map(Y), pad = 14 * u;
      ctx.globalAlpha = 0.5; ctx.setLineDash([2, 4]); ctx.lineWidth = Math.max(1, W / 700); ctx.lineDashOffset = -dash;
      ctx.strokeRect(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2);
    }
  } else if (mode === 'guides') {
    const byX = [...pts].sort((a, b) => a.x - b.x);
    ctx.globalAlpha = 0.65; ctx.setLineDash([7 * u, 6 * u]); ctx.lineDashOffset = -dash;
    ctx.beginPath();
    byX.slice(0, Math.max(1, Math.ceil(count / 2))).forEach(p => { ctx.moveTo(X(p), H * 0.12); ctx.lineTo(X(p), H * 0.88); });
    [...pts].sort((a, b) => a.y - b.y).slice(0, 2).forEach(p => { ctx.moveTo(W * 0.1, Y(p)); ctx.lineTo(W * 0.9, Y(p)); });
    ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 0.95;
    pts.forEach(p => cross(X(p), Y(p), 3.5 * u, false));
  } else {
    ctx.globalAlpha = 0.95;
    pts.forEach((p, i) => {
      cross(X(p), Y(p), (4 + (i % 3) * 1.5) * u, i % 2 === 1);
      // a few tiny dots scattered around each mark, placed by its index so they stay put
      for (let k = 0; k < 4; k++) {
        const a = (i * 2.4 + k * 1.7) % (Math.PI * 2), d = (12 + ((i * 7 + k * 5) % 14)) * u;
        ctx.beginPath(); ctx.arc(X(p) + Math.cos(a) * d, Y(p) + Math.sin(a) * d, 1.4 * u, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
  ctx.restore();
}
