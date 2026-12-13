// Video-style looks for the Photo effect, like the bent-TV looks of a circuit-bent set: the picture is drawn into a layer of its own
// (a camera frame, or a still), bent there, and the layer is then blended onto the gradient with the Photo effect's own blend and
// opacity. Everything is plain 2D canvas, so it works the same on every browser.
export type PhotoLook = 'clean' | 'herringbone' | 'scanlines' | 'tear' | 'ghost' | 'chroma';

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

let layer: HTMLCanvasElement | null = null;
let tint: HTMLCanvasElement | null = null;
let ghost: HTMLCanvasElement | null = null;
const sized = (c: HTMLCanvasElement | null, w: number, h: number): HTMLCanvasElement => {
  const out = c ?? document.createElement('canvas');
  if (out.width !== w || out.height !== h) { out.width = w; out.height = h; }
  return out;
};

export interface LookRect { dx: number; dy: number; dw: number; dh: number }

// Draws `src` bent by `look` into a layer the size of the output canvas and returns it, or null for Clean (draw the picture as it is).
// Coordinates are in the same units as the rest of the Photo effect (display pixels); `pixelW` and `pixelH` are the canvas's real size.
export function renderLook(
  src: CanvasImageSource, r: LookRect, look: PhotoLook, amount: number, size: number, t: number,
  displayW: number, displayH: number, pixelW: number, pixelH: number,
): HTMLCanvasElement | null {
  if (look === 'clean' || pixelW <= 0 || pixelH <= 0) return null;
  const a = Math.max(0, Math.min(1, amount));
  const sz = Math.max(0.5, size);
  layer = sized(layer, pixelW, pixelH);
  const L = layer.getContext('2d');
  if (!L) return null;
  L.setTransform(pixelW / displayW, 0, 0, pixelH / displayH, 0, 0);
  L.globalAlpha = 1;
  L.globalCompositeOperation = 'source-over';
  L.clearRect(0, 0, displayW, displayH);
  const { dx, dy, dw, dh } = r;
  const sw = (src as { videoWidth?: number }).videoWidth || (src as { width: number }).width || 1;
  const sh = (src as { videoHeight?: number }).videoHeight || (src as { height: number }).height || 1;

  if (look === 'herringbone') {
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
    ghost = sized(ghost, pixelW, pixelH);
    const G = ghost.getContext('2d');
    if (!G) return null;
    G.setTransform(pixelW / displayW, 0, 0, pixelH / displayH, 0, 0);
    G.globalCompositeOperation = 'source-over';
    G.globalAlpha = Math.max(0.04, 1 - (0.5 + 0.47 * a));
    G.drawImage(src, dx, dy, dw, dh);
    L.drawImage(ghost, 0, 0, pixelW, pixelH, 0, 0, displayW, displayH);
  } else {
    // Chroma: the red, green and blue of the picture drawn apart from each other.
    const k = a * 10 * sz;
    tint = sized(tint, pixelW, pixelH);
    const T = tint.getContext('2d');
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
      L.drawImage(tint, 0, 0, pixelW, pixelH, off, 0, displayW, displayH);
    }
  }
  return layer;
}
