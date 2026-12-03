import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Heat Halo: the bright shapes in the picture become glowing blobs on a pale ground, like a thermal or heat-map capture.
// Each blob has a pale hot core and a rim of its own colour that fades softly into the page. Everything is worked out on
// a small copy of the frame and blurred there, so it is cheap and the halo is smooth at any size. Mirror mode copies the
// left half onto the right, flipped, for a symmetrical figure.
function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  const n = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / n;
      acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}
const blur = (a: Float32Array, w: number, h: number, r: number) => boxBlur(boxBlur(a, w, h, r), w, h, r);

export function applyHeatHalo(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const size = Math.max(6, Math.min(80, P.heatHaloSize ?? 30));
  const glow = Math.max(0.2, Math.min(1.5, P.heatHaloGlow ?? 0.8));
  const mirror = P.heatHaloMode === 'mirror';
  const cols = 120, rows = Math.max(8, Math.round(120 * H / W));
  const small = getScratchCanvas('heathalo-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const img = sCtx.getImageData(0, 0, cols, rows);
  const d = img.data, n = cols * rows;
  if (mirror) for (let y = 0; y < rows; y++) for (let x = 0; x < cols / 2; x++) {
    const a = (y * cols + x) * 4, b = (y * cols + (cols - 1 - x)) * 4;
    d[b] = d[a]; d[b + 1] = d[a + 1]; d[b + 2] = d[a + 2];
  }
  // how bright each point is compared with the frame, so the brightest shapes glow whatever the overall level
  const lum = new Float32Array(n);
  let lo = 1, hi = 0;
  for (let i = 0, p = 0; p < n; i += 4, p++) { const v = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; lum[p] = v; if (v < lo) lo = v; if (v > hi) hi = v; }
  const span = Math.max(0.15, hi - lo);
  const mask = new Float32Array(n), mr = new Float32Array(n), mg = new Float32Array(n), mb = new Float32Array(n);
  for (let i = 0, p = 0; p < n; i += 4, p++) {
    const t = Math.min(1, Math.max(0, (lum[p] - lo) / span));
    const m = t * t * (3 - 2 * t) * t;
    mask[p] = m; mr[p] = d[i] * m; mg[p] = d[i + 1] * m; mb[p] = d[i + 2] * m;
  }
  const r = Math.max(1, Math.round(size / 10));
  const wide = blur(mask, cols, rows, r), tight = blur(mask, cols, rows, Math.max(1, Math.round(r / 2)));
  const wr = blur(mr, cols, rows, r), wg = blur(mg, cols, rows, r), wb = blur(mb, cols, rows, r);
  const ground = 246;
  for (let i = 0, p = 0; p < n; i += 4, p++) {
    const w = Math.max(1e-4, wide[p]);
    // the colour of the glow is the picture's own, pushed a little more saturated so it reads on a pale ground
    let cr = wr[p] / w, cg = wg[p] / w, cb = wb[p] / w;
    const mid = (cr + cg + cb) / 3;
    cr = Math.min(255, Math.max(0, mid + (cr - mid) * 1.5)); cg = Math.min(255, Math.max(0, mid + (cg - mid) * 1.5)); cb = Math.min(255, Math.max(0, mid + (cb - mid) * 1.5));
    const rim = Math.min(1, Math.pow(Math.min(1, wide[p] * 2.4), 0.8) * glow);
    const core = Math.min(1, Math.max(0, (tight[p] - 0.35) / 0.45));
    let R = ground + (cr - ground) * rim, G = ground + (cg - ground) * rim, B = ground + (cb - ground) * rim;
    // the hot core: pale, with just a trace of the colour
    R += (255 - (255 - cr) * 0.12 - R) * core; G += (255 - (255 - cg) * 0.12 - G) * core; B += (255 - (255 - cb) * 0.12 - B) * core;
    d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255;
  }
  sCtx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(small, 0, 0, cols, rows, 0, 0, W, H);
  ctx.restore();
}
