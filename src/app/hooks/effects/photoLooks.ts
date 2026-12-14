// Video-style looks for the Photo effect, like the bent-TV looks of a circuit-bent set: the picture is drawn into a layer of its own
// (a camera frame, or a still), bent there, and the layer is then blended onto the gradient with the Photo effect's own blend and
// opacity. Everything is plain 2D canvas, so it works the same on every browser.
import { isMirrored } from '../../utils/cameraSource';
import { getCameraValue, getBlobs } from '../../utils/cameraSignals';
export type PhotoLook = 'clean' | 'herringbone' | 'scanlines' | 'tear' | 'ghost' | 'chroma' | 'relief' | 'contour' | 'goop' | 'jelly' | 'blobs' | 'tracer' | 'echo' | 'echoquad' | 'mosaic' | 'mosaicquad';
export const PHOTO_LOOKS: { id: PhotoLook; label: string }[] = [
  { id: 'clean', label: 'Clean' }, { id: 'herringbone', label: 'Herringbone' }, { id: 'scanlines', label: 'Scan lines' }, { id: 'tear', label: 'Tear' },
  { id: 'ghost', label: 'Ghost' }, { id: 'chroma', label: 'Chroma' }, { id: 'relief', label: 'Relief' }, { id: 'contour', label: 'Contour' },
  { id: 'goop', label: 'Goop' }, { id: 'jelly', label: 'Jelly' },
  { id: 'blobs', label: 'Blobs' }, { id: 'tracer', label: 'Tracer' },
  { id: 'echo', label: 'Echo wall' }, { id: 'echoquad', label: 'Echo quad' },
  { id: 'mosaic', label: 'Mosaic' }, { id: 'mosaicquad', label: 'Mosaic quad' },
];

// A cheap repeatable 0 to 1 from two numbers, so a band keeps its place for as long as its slice of time lasts.
const hash = (a: number, b: number): number => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

// Where the torn bands are at time `t`: a few horizontal bands (top and height as fractions of the picture, push as a fraction
// of its width) that jump to new places eight times a second.
export function tearBands(t: number, amount: number): { top: number; height: number; push: number }[] {
  const slot = Math.floor(t * 8);
  const n = Math.max(1, Math.round(2 + amount * 5));
  const bands: { top: number; height: number; push: number }[] = [];
  for (let k = 0; k < n; k++) {
    bands.push({ top: hash(slot, k * 3 + 1), height: 0.01 + 0.05 * hash(slot, k * 3 + 2), push: (hash(slot, k * 3 + 3) - 0.5) * 0.3 * (0.4 + amount) });
  }
  return bands;
}

// The scratch canvases a look draws with. The picture itself has one set; each preview in the look strip has its own, so a trail
// kept for Ghost in one preview never leaks into another.
// Echo wall keeps a short history of small copies of the picture; each cell of the grid shows the one from a little further back.
export interface EchoFrame { canvas: HTMLCanvasElement; t: number }
export const ECHO_FPS = 15;
export const ECHO_MAX_FRAMES = 60;

// Which kept frame a cell shows: the newest one that is at least `delay` seconds old, or the oldest when the history is not that
// long yet. `times` is the frames' capture times, oldest first.
export function echoIndex(times: number[], now: number, delay: number): number {
  for (let i = times.length - 1; i >= 0; i--) if (times[i] <= now - delay) return i;
  return 0;
}

// The looks Mosaic can deal to its cells: every look that bends the picture by itself (not the ones that need movement or a history).
export const MOSAIC_POOL: PhotoLook[] = ['herringbone', 'scanlines', 'tear', 'ghost', 'chroma', 'relief', 'contour', 'goop', 'jelly', 'clean'];
export const MOSAIC_SECONDS = 8;
// Deals one look to each of the n x n cells. The deal is fixed for a few seconds, then every cell is handed the next look along, so
// no two cells share a look and the whole wall slowly changes hands.
export function mosaicDeal(n: number, round: number): PhotoLook[] {
  const cells = n * n;
  return Array.from({ length: cells }, (_, k) => MOSAIC_POOL[(k * 3 + round) % MOSAIC_POOL.length]);
}

export interface LookBuffers { layer: HTMLCanvasElement | null; tint: HTMLCanvasElement | null; ghost: HTMLCanvasElement | null; small: HTMLCanvasElement | null; glow: HTMLCanvasElement | null; hist: EchoFrame[]; cells: LookBuffers[] }
export const createLookBuffers = (): LookBuffers => ({ layer: null, tint: null, ghost: null, small: null, glow: null, hist: [], cells: [] });
const mainBuffers = createLookBuffers();
const sized = (c: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement => {
  const out = c ?? document.createElement('canvas');
  if (out.width !== w || out.height !== h) { out.width = w; out.height = h; }
  return out;
};

export interface LookRect { dx: number; dy: number; dw: number; dh: number }
export interface LookSettings { look: PhotoLook; amount: number; size: number; phase: number; chroma: number; glow: number }

// Relief and Contour read the picture's pixels: it is shrunk to a small grey picture, its edges are found, and the result is blown
// back up. Relief lights the edges like an embossed plate; Contour draws them as thin bright lines on a dark ground.
export function edgePixels(grey: Float32Array, w: number, h: number, look: 'relief' | 'contour' | 'goop' | 'jelly' | 'blobs' | 'tracer' | 'echo' | 'echoquad' | 'mosaic' | 'mosaicquad', amount: number, out: Uint8ClampedArray): void {
  const at = (x: number, y: number) => grey[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  const gain = 1.5 + amount * 5;
  const thr = 0.55 - 0.45 * amount;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (look === 'relief') {
        const d = at(x + 1, y + 1) - at(x - 1, y - 1);
        const v = Math.max(0, Math.min(255, 128 + d * 255 * gain * 0.5));
        out[o] = v * 0.92; out[o + 1] = v * 0.98; out[o + 2] = Math.min(255, v * 1.12); out[o + 3] = 255;
      } else {
        const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
        const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
        const m = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.5);
        const l = Math.max(0, Math.min(1, (m - thr) / 0.2));
        out[o] = 8 + 200 * l; out[o + 1] = 10 + 245 * l; out[o + 2] = 22 + 233 * l; out[o + 3] = 255;
      }
    }
  }
}

// How far a column of Goop has slid down at time `t`: a slow wandering value per column that only ever grows, so the picture drips
// and never springs back. 0 to 1.
export function goopDrip(col: number, t: number): number {
  const base = 0.5 + 0.5 * Math.sin(col * 0.37 + t * 0.6) * Math.sin(col * 0.113 - t * 0.41 + 1.7);
  return Math.max(0, Math.min(1, base * base * (0.55 + 0.45 * hash(col, 7))));
}

// How much the picture is moving: the camera's motion when a camera or a clip is the source, else nothing (a still goops gently).
const liveMotion = (): number => getCameraValue('cam:motion');

// Draws `src` bent by the look into a layer the size of the output canvas and returns it, or null when nothing needs doing (Clean
// with the console untouched). Coordinates are display pixels; `pixelW` and `pixelH` are the canvas's real size.
export function renderLook(
  buf: LookBuffers, src: CanvasImageSource, r: LookRect, set: LookSettings, t: number,
  displayW: number, displayH: number, pixelW: number, pixelH: number,
): HTMLCanvasElement | null {
  const { look } = set;
  const phase = Math.max(0, Math.min(1, set.phase));
  const chroma = Math.max(0, Math.min(2, set.chroma));
  const glow = Math.max(0, Math.min(1, set.glow));
  const touched = phase > 0 || Math.abs(chroma - 1) > 0.01 || glow > 0;
  if ((look === 'clean' && !touched) || pixelW <= 0 || pixelH <= 0) return null;
  const a = Math.max(0, Math.min(1, set.amount));
  const sz = Math.max(0.5, set.size);
  buf.layer = sized(buf.layer, pixelW, pixelH);
  const layer = buf.layer;
  const L = layer.getContext('2d');
  if (!L) return null;
  L.setTransform(pixelW / displayW, 0, 0, pixelH / displayH, 0, 0);
  L.globalAlpha = 1;
  L.globalCompositeOperation = 'source-over';
  L.clearRect(0, 0, displayW, displayH);
  const { dx, dy, dw, dh } = r;
  const sw = (src as { videoWidth?: number }).videoWidth || (src as { width: number }).width || 1;
  const sh = (src as { videoHeight?: number }).videoHeight || (src as { height: number }).height || 1;

  if (look === 'clean') {
    L.drawImage(src, dx, dy, dw, dh);
  } else if (look === 'herringbone') {
    // Rows of the picture shoved sideways in alternating directions, with a slow ripple through them, like interference on a tube.
    const strip = Math.max(3, Math.round(2 + sz * 3));
    const amp = a * 14 * sz;
    for (let y = 0, i = 0; y < dh; y += strip, i++) {
      const h = Math.min(strip, dh - y);
      const off = (i % 2 ? 1 : -1) * amp * 0.6 + Math.sin(t * 2 + i * 0.18) * amp * 0.5;
      L.drawImage(src, 0, (y / dh) * sh, sw, (h / dh) * sh, dx + off, dy + y, dw, h);
    }
  } else if (look === 'scanlines') {
    L.drawImage(src, dx, dy, dw, dh);
    const pitch = Math.max(3, Math.round(2 + sz * 3));
    const roll = (t * 14 * sz) % pitch;
    L.fillStyle = `rgba(0,0,0,${(0.2 + 0.6 * a).toFixed(3)})`;
    for (let y = -pitch + roll; y < displayH; y += pitch) L.fillRect(0, y, displayW, pitch / 2);
  } else if (look === 'tear') {
    L.drawImage(src, dx, dy, dw, dh);
    for (const b of tearBands(t, a)) {
      const y = dy + b.top * dh;
      const h = Math.min(b.height * dh * sz, dy + dh - y);
      if (h <= 0) continue;
      L.drawImage(src, 0, ((y - dy) / dh) * sh, sw, (h / dh) * sh, dx + b.push * dw, y, dw, h);
    }
  } else if (look === 'ghost') {
    // The last few frames linger: each new frame is mixed into a buffer instead of replacing it, so movement leaves a trail.
    buf.ghost = sized(buf.ghost, pixelW, pixelH);
    const G = buf.ghost.getContext('2d');
    if (!G) return null;
    G.setTransform(pixelW / displayW, 0, 0, pixelH / displayH, 0, 0);
    G.globalCompositeOperation = 'source-over';
    G.globalAlpha = Math.max(0.04, 1 - (0.5 + 0.47 * a));
    G.drawImage(src, dx, dy, dw, dh);
    L.drawImage(buf.ghost, 0, 0, pixelW, pixelH, 0, 0, displayW, displayH);
  } else if (look === 'chroma') {
    // The red, green and blue of the picture drawn apart from each other.
    const k = a * 10 * sz;
    buf.tint = sized(buf.tint, pixelW, pixelH);
    const T = buf.tint.getContext('2d');
    if (!T) return null;
    L.fillStyle = '#000';
    L.fillRect(0, 0, displayW, displayH);
    const channels: [string, number][] = [['#ff0000', -k], ['#00ff00', 0], ['#0000ff', k]];
    for (const [color, off] of channels) {
      T.setTransform(pixelW / displayW, 0, 0, pixelH / displayH, 0, 0);
      T.globalCompositeOperation = 'source-over';
      T.clearRect(0, 0, displayW, displayH);
      T.drawImage(src, dx, dy, dw, dh);
      T.globalCompositeOperation = 'multiply';
      T.fillStyle = color;
      T.fillRect(0, 0, displayW, displayH);
      L.globalCompositeOperation = 'lighter';
      L.drawImage(buf.tint, 0, 0, pixelW, pixelH, off, 0, displayW, displayH);
    }
  } else if (look === 'goop') {
    // The picture melts: every thin column slides down by its own amount and the gap it leaves is smeared from the column's top
    // edge, so colour runs down like paint. Motion in the frame makes it run harder; a still drips slowly.
    const strength = a * (0.35 + 1.4 * liveMotion());
    const colW = Math.max(2, Math.round(2 + sz * 2));
    for (let x = 0, i = 0; x < dw; x += colW, i++) {
      const w = Math.min(colW, dw - x);
      const drop = goopDrip(i, t) * strength * dh * 0.45;
      const sx = (x / dw) * sw;
      const swd = Math.max(1, (w / dw) * sw);
      if (drop > 0.5) L.drawImage(src, sx, 0, swd, Math.max(1, sh / 400), dx + x, dy, w + 0.5, drop + 1);
      L.drawImage(src, sx, 0, swd, sh, dx + x, dy + drop, w + 0.5, dh - drop);
    }
  } else if (look === 'jelly') {
    // The whole picture wobbles like set jelly: rows sway sideways, then columns bob up and down, and a hand moving in the frame
    // shakes it harder.
    const amp = a * (0.3 + 1.2 * liveMotion()) * 18 * sz;
    buf.tint = sized(buf.tint, pixelW, pixelH);
    const T = buf.tint.getContext('2d');
    if (!T) return null;
    T.setTransform(pixelW / displayW, 0, 0, pixelH / displayH, 0, 0);
    T.globalCompositeOperation = 'source-over';
    T.clearRect(0, 0, displayW, displayH);
    const strip = 4;
    for (let y = 0; y < dh; y += strip) {
      const h = Math.min(strip, dh - y);
      const off = amp * (Math.sin(y * 0.021 + t * 2.3) + 0.5 * Math.sin(y * 0.047 - t * 3.1));
      T.drawImage(src, 0, (y / dh) * sh, sw, (h / dh) * sh, dx + off, dy + y, dw, h);
    }
    const colW = 4;
    for (let x = 0; x < displayW; x += colW) {
      const off = amp * 0.7 * (Math.sin(x * 0.017 - t * 2.7) + 0.5 * Math.sin(x * 0.041 + t * 1.9));
      L.drawImage(buf.tint, x * (pixelW / displayW), 0, colW * (pixelW / displayW), pixelH, x, off, colW + 0.5, displayH);
    }
  } else if (look === 'blobs' || look === 'tracer') {
    // Tracking overlays on a dimmed picture. Blobs boxes each moving region, labels it, and strings the boxes together with lines;
    // Tracer follows each region's centre and leaves its path behind. Both need movement in a camera or clip source to show anything.
    L.drawImage(src, dx, dy, dw, dh);
    L.fillStyle = `rgba(0,0,0,${(0.25 + 0.35 * a).toFixed(3)})`;
    L.fillRect(0, 0, displayW, displayH);
    const blobs = getBlobs();
    const px = (v: number) => dx + v * dw, py = (v: number) => dy + v * dh;
    const lw = Math.max(1, sz * 1.2);
    L.lineWidth = lw; L.lineJoin = 'round'; L.lineCap = 'round';
    L.strokeStyle = '#ffffff'; L.fillStyle = '#ffffff';
    L.font = `${Math.round(9 + sz * 2)}px ui-monospace, monospace`;
    // The front camera's picture is flipped when it is shown, so the words are drawn pre-flipped to read the right way round.
    const flipped = isMirrored(src as HTMLVideoElement);
    const label = (text: string, x: number, y: number) => {
      L.save(); L.translate(x, y); if (flipped) L.scale(-1, 1); L.fillText(text, 0, 0); L.restore();
    };
    if (look === 'blobs') {
      for (let i = 1; i < blobs.length; i++) {
        L.globalAlpha = 0.6;
        L.beginPath(); L.moveTo(px(blobs[i - 1].cx), py(blobs[i - 1].cy)); L.lineTo(px(blobs[i].cx), py(blobs[i].cy)); L.stroke();
      }
      L.globalAlpha = 1;
      for (const b of blobs) {
        const x = px(b.x), y = py(b.y), w = b.w * dw, h = b.h * dh, c = Math.min(w, h) * 0.25;
        L.strokeRect(x, y, w, h);
        L.lineWidth = lw * 2.2;
        L.beginPath();
        L.moveTo(x, y + c); L.lineTo(x, y); L.lineTo(x + c, y);
        L.moveTo(x + w - c, y + h); L.lineTo(x + w, y + h); L.lineTo(x + w, y + h - c);
        L.stroke();
        L.lineWidth = lw;
        L.beginPath(); L.arc(px(b.cx), py(b.cy), 2 + sz, 0, Math.PI * 2); L.fill();
        label(`${String(b.id).padStart(2, '0')}  ${b.cx.toFixed(2)} ${b.cy.toFixed(2)}`, x, Math.max(10, y - 4));
      }
    } else {
      for (const b of blobs) {
        const tr = b.trail;
        for (let i = 1; i < tr.length; i++) {
          L.globalAlpha = (i / tr.length) * (0.35 + 0.65 * a);
          L.lineWidth = lw * (0.6 + (i / tr.length) * 2);
          L.beginPath(); L.moveTo(px(tr[i - 1].x), py(tr[i - 1].y)); L.lineTo(px(tr[i].x), py(tr[i].y)); L.stroke();
        }
        L.globalAlpha = 1;
        L.beginPath(); L.arc(px(b.cx), py(b.cy), 3 + sz * 1.5, 0, Math.PI * 2); L.stroke();
        label(String(b.id).padStart(2, '0'), px(b.cx) + 8 + sz * 2, py(b.cy) - 8);
      }
    }
    L.globalAlpha = 1; L.lineWidth = 1;
  } else if (look === 'echo' || look === 'echoquad') {
    // A grid of the same picture, each cell a little further in the past (the top left is live). Delay per step grows with Carrier
    // size; Strength fades the older cells. With a still photo every cell matches, so it works best with a camera or a clip.
    const n = look === 'echo' ? 3 : 2;
    const fw = 256, fh = Math.max(16, Math.round((256 * sh) / sw));
    const last = buf.hist[buf.hist.length - 1];
    if (!last || t - last.t >= 1 / ECHO_FPS) {
      const recycled = buf.hist.length >= ECHO_MAX_FRAMES ? buf.hist.shift()! : null;
      const c = recycled?.canvas ?? document.createElement('canvas');
      if (c.width !== fw || c.height !== fh) { c.width = fw; c.height = fh; }
      const C = c.getContext('2d');
      if (C) { C.setTransform(1, 0, 0, 1, 0, 0); C.drawImage(src, 0, 0, fw, fh); buf.hist.push({ canvas: c, t }); }
    }
    const times = buf.hist.map(f => f.t);
    const step = (look === 'echo' ? 0.1 : 0.22) * sz;
    const gap = 2;
    const cw = (displayW - gap * (n - 1)) / n, ch = (displayH - gap * (n - 1)) / n;
    L.fillStyle = '#000';
    L.fillRect(0, 0, displayW, displayH);
    for (let k = 0; k < n * n; k++) {
      const f = buf.hist[echoIndex(times, t, k * step)];
      if (!f) continue;
      const cx = (k % n) * (cw + gap), cy = Math.floor(k / n) * (ch + gap);
      // Crop the frame to the cell's shape, centred, so cells are not squashed.
      const cellAspect = cw / ch, frameAspect = fw / fh;
      const cropW = frameAspect > cellAspect ? fh * cellAspect : fw, cropH = frameAspect > cellAspect ? fh : fw / cellAspect;
      L.globalAlpha = 1 - a * 0.6 * (k / (n * n - 1));
      L.drawImage(f.canvas, (fw - cropW) / 2, (fh - cropH) / 2, cropW, cropH, cx, cy, cw, ch);
    }
    L.globalAlpha = 1;
  } else if (look === 'mosaic' || look === 'mosaicquad') {
    // A wall of cells, each showing the picture through a different look. The console's colour controls are applied once to the
    // whole wall, not per cell.
    const n = look === 'mosaic' ? 3 : 2;
    const deal = mosaicDeal(n, Math.floor(t / MOSAIC_SECONDS));
    const gap = 2;
    const cw = (displayW - gap * (n - 1)) / n, ch = (displayH - gap * (n - 1)) / n;
    const cpw = Math.max(1, Math.round(pixelW / n)), cph = Math.max(1, Math.round(pixelH / n));
    const cover = Math.max(cw / sw, ch / sh);
    const rect = { dx: (cw - sw * cover) / 2, dy: (ch - sh * cover) / 2, dw: sw * cover, dh: sh * cover };
    L.fillStyle = '#000';
    L.fillRect(0, 0, displayW, displayH);
    for (let k = 0; k < n * n; k++) {
      const cb = (buf.cells[k] ??= createLookBuffers());
      const x = (k % n) * (cw + gap), y = Math.floor(k / n) * (ch + gap);
      const sub = renderLook(cb, src, rect, { look: deal[k], amount: a, size: sz, phase: 0, chroma: 1, glow: 0 }, t, cw, ch, cpw, cph);
      if (sub) L.drawImage(sub, 0, 0, sub.width, sub.height, x, y, cw, ch);
      else L.drawImage(src, 0, 0, sw, sh, x + rect.dx, y + rect.dy, rect.dw, rect.dh);
    }
  } else {
    // Relief and Contour: find the edges on a small copy and blow it back up.
    const sw2 = Math.max(48, Math.round(240 / sz));
    const sh2 = Math.max(27, Math.round((sw2 * displayH) / displayW));
    buf.small = sized(buf.small, sw2, sh2);
    const S = buf.small.getContext('2d', { willReadFrequently: true });
    if (!S) return null;
    S.setTransform(sw2 / displayW, 0, 0, sh2 / displayH, 0, 0);
    S.clearRect(0, 0, displayW, displayH);
    S.drawImage(src, dx, dy, dw, dh);
    const img = S.getImageData(0, 0, sw2, sh2);
    const grey = new Float32Array(sw2 * sh2);
    for (let i = 0; i < grey.length; i++) grey[i] = (img.data[i * 4] * 0.299 + img.data[i * 4 + 1] * 0.587 + img.data[i * 4 + 2] * 0.114) / 255;
    edgePixels(grey, sw2, sh2, look, a, img.data);
    S.setTransform(1, 0, 0, 1, 0, 0);
    S.putImageData(img, 0, 0);
    L.imageSmoothingEnabled = true;
    L.drawImage(buf.small, 0, 0, sw2, sh2, 0, 0, displayW, displayH);
  }

  // The console: colour phase, chroma and glow, using only blend modes every browser's canvas has.
  if (chroma < 0.99) {
    L.globalCompositeOperation = 'saturation';
    L.globalAlpha = 1 - chroma;
    L.fillStyle = 'hsl(0, 0%, 50%)';
    L.fillRect(0, 0, displayW, displayH);
  } else if (chroma > 1.01) {
    L.globalCompositeOperation = 'saturation';
    L.globalAlpha = Math.min(1, (chroma - 1) * 1.5);
    L.fillStyle = 'hsl(0, 100%, 50%)';
    L.fillRect(0, 0, displayW, displayH);
  }
  if (phase > 0) {
    L.globalCompositeOperation = 'color';
    L.globalAlpha = 0.55;
    L.fillStyle = `hsl(${Math.round(phase * 360)}, 85%, 50%)`;
    L.fillRect(0, 0, displayW, displayH);
  }
  if (glow > 0) {
    const gw = Math.max(8, Math.round(pixelW / 12));
    const gh = Math.max(8, Math.round(pixelH / 12));
    buf.glow = sized(buf.glow, gw, gh);
    const G = buf.glow.getContext('2d');
    if (G) {
      G.setTransform(1, 0, 0, 1, 0, 0);
      G.globalCompositeOperation = 'copy';
      G.imageSmoothingEnabled = true;
      G.drawImage(layer, 0, 0, pixelW, pixelH, 0, 0, gw, gh);
      L.globalCompositeOperation = 'lighter';
      L.globalAlpha = glow * 0.7;
      L.imageSmoothingEnabled = true;
      L.drawImage(buf.glow, 0, 0, gw, gh, 0, 0, displayW, displayH);
    }
  }
  L.globalAlpha = 1;
  L.globalCompositeOperation = 'source-over';
  return layer;
}
