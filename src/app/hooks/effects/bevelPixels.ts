// Bevel: the picture's brightness becomes a height field, softened so edges roll over instead of cutting, then lit from one
// side like an embossed or glass-bead surface. At the steep parts of each bevel the red and blue channels are read from either
// side along the slope, which leaves the thin rainbow fringe that light makes passing through a prism.
export function bevelPixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  strength: number,
  lightAngleDeg: number,
  fringe: number,
): void {
  if (w < 5 || h < 5) return;
  const src = data.slice();
  // height = brightness, blurred twice (3x3 box) so bevels are broad and smooth
  let a = new Float32Array(w * h);
  for (let i = 0, p = 0; i < src.length; i += 4, p++) a[p] = (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.min(h - 1, Math.max(0, y + dy));
          for (let dx = -1; dx <= 1; dx++) s += a[yy * w + Math.min(w - 1, Math.max(0, x + dx))];
        }
        b[y * w + x] = s / 9;
      }
    }
    a = b;
  }
  const at = (x: number, y: number) => a[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const rad = (lightAngleDeg * Math.PI) / 180;
  let Lx = Math.cos(rad), Ly = Math.sin(rad), Lz = 0.7;
  const ll = Math.hypot(Lx, Ly, Lz); Lx /= ll; Ly /= ll; Lz /= ll;
  const Hz0 = Lz + 1; const hl = Math.hypot(Lx, Ly, Hz0); const Hx = Lx / hl, Hy = Ly / hl, Hz = Hz0 / hl;
  const reach = fringe * 12 * (w / 480);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = (at(x + 1, y) - at(x - 1, y)) * 0.5;
      const gy = (at(x, y + 1) - at(x, y - 1)) * 0.5;
      let nx = -gx * strength * 6, ny = -gy * strength * 6, nz = 1;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const diff = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
      const spec = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 40);
      const mag = Math.min(1, Math.hypot(gx, gy) * strength * 8);
      const off = reach * mag;
      const i = (y * w + x) * 4;
      const ox = Math.round(nx * off * 2), oy = Math.round(ny * off * 2);
      const xr = Math.min(w - 1, Math.max(0, x + ox)), yr = Math.min(h - 1, Math.max(0, y + oy));
      const xb = Math.min(w - 1, Math.max(0, x - ox)), yb = Math.min(h - 1, Math.max(0, y - oy));
      const r = src[(yr * w + xr) * 4], g = src[i + 1], bl = src[(yb * w + xb) * 4 + 2];
      const shade = 0.72 + 0.5 * (diff - 0.7) + 0.3 * mag * (diff - 0.5);
      data[i] = clamp(r * shade + spec * 90);
      data[i + 1] = clamp(g * shade + spec * 90);
      data[i + 2] = clamp(bl * shade + spec * 90);
    }
  }
}
