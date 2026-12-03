// Pure Dither pixel math, extracted from applyDither.ts — unlike
// halftoneDraw.ts/gridEffectDraw.ts this needs no Canvas 2D context at
// all (no arc/fill/gradient calls), just in-place array mutation, so it
// runs identically on the main thread or inside a Worker with zero
// context-shimming.
//
// The Floyd-Steinberg branch (ditherType !== 'bayer') has a genuine
// sequential data dependency — each pixel's rounding error diffuses into
// its right/below neighbors as the loop progresses — so this must run as
// a single ordered pass; that's true whichever thread it runs on, a
// Worker doesn't change it, it just moves the sequential work off the
// main thread.
export function ditherPixels(data: Uint8ClampedArray, displayWidth: number, displayHeight: number, ditherType: string, ditherLevels: number, ditherScale = 1, ditherPhase = 0): void {
  const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const lv = Math.max(2, ditherLevels);
  const st = 255 / (lv - 1);
  // Block size in screen pixels each bayer matrix cell covers — 1 is the
  // original per-pixel sampling, higher values read as a chunkier,
  // lower-fidelity dither pattern.
  const scale = Math.max(1, Math.round(ditherScale));
  // Bayer only (Floyd-Steinberg's error diffusion has a genuine sequential
  // data dependency on the source pixels — there's no clean phase to
  // offset without changing what the algorithm means): marching the 4x4
  // matrix diagonally makes the ordered pattern visibly crawl instead of
  // sitting fixed over a static source.
  const phaseOffset = Math.floor(ditherPhase);

  if (ditherType === 'star' || ditherType === 'flower' || ditherType === 'hex' || ditherType === 'symbol') {
    shapeDither(data, displayWidth, displayHeight, ditherType, lv, scale, ditherPhase);
  } else if (ditherType === 'bayer') {
    for (let y = 0; y < displayHeight; y++) {
      for (let x = 0; x < displayWidth; x++) {
        const i = (y * displayWidth + x) * 4;
        const by = (Math.floor(y / scale) + phaseOffset) % 4;
        const bx = (Math.floor(x / scale) + phaseOffset) % 4;
        const t = (bayer[by][bx] / 16) * st;
        for (let c = 0; c < 3; c++) {
          const v = Math.round(data[i + c] / st) * st;
          data[i + c] = data[i + c] + t > v + st / 2 ? Math.min(255, v + st) : v;
        }
      }
    }
  } else if (scale === 1) {
    floydSteinberg(data, displayWidth, displayHeight, st);
  } else {
    // Chunkier error diffusion: dither a picture `scale` times smaller (each block averaged), then blow it back up.
    const sw = Math.ceil(displayWidth / scale), sh = Math.ceil(displayHeight / scale);
    const small = new Uint8ClampedArray(sw * sh * 4);
    for (let by = 0; by < sh; by++) {
      for (let bx = 0; bx < sw; bx++) {
        let r = 0, g = 0, b = 0, n = 0;
        for (let y = by * scale; y < Math.min(displayHeight, (by + 1) * scale); y++) {
          for (let x = bx * scale; x < Math.min(displayWidth, (bx + 1) * scale); x++) {
            const i = (y * displayWidth + x) * 4;
            r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
          }
        }
        const o = (by * sw + bx) * 4;
        small[o] = r / n; small[o + 1] = g / n; small[o + 2] = b / n; small[o + 3] = 255;
      }
    }
    floydSteinberg(small, sw, sh, st);
    for (let y = 0; y < displayHeight; y++) {
      for (let x = 0; x < displayWidth; x++) {
        const i = (y * displayWidth + x) * 4;
        const o = ((Math.floor(y / scale)) * sw + Math.floor(x / scale)) * 4;
        data[i] = small[o]; data[i + 1] = small[o + 1]; data[i + 2] = small[o + 2];
      }
    }
  }
}

// Floyd-Steinberg error diffusion in place (RGB; alpha untouched).
function floydSteinberg(data: Uint8ClampedArray, width: number, height: number, st: number): void {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const old = data[i + c];
        const nv = Math.round(old / st) * st;
        data[i + c] = nv;
        const e = old - nv;
        if (x + 1 < width) data[i + 4 + c] += e * .44;
        if (y + 1 < height) {
          if (x > 0) data[i + width * 4 - 4 + c] += e * .19;
          data[i + width * 4 + c] += e * .31;
          if (x + 1 < width) data[i + width * 4 + 4 + c] += e * .06;
        }
      }
    }
  }
}

// Shape dither: the picture is cut into square cells; each cell gets one shape in the cell's own colour on black, and the
// shape's size is the cell's brightness (stepped to Levels sizes). Star, Flower and Hex scale up with brightness and turn slowly
// with the phase; Symbol keeps a fixed size and swaps the glyph instead: dot, plus, cross, ring, block.
const SHAPE_ROT = 0.06;
export function shapeDither(data: Uint8ClampedArray, w: number, h: number, kind: string, levels: number, scale: number, phase: number): void {
  const cell = 6 * scale + 4;
  const cw = Math.ceil(w / cell), ch = Math.ceil(h / cell);
  const col = new Float32Array(cw * ch * 3);
  const tone = new Float32Array(cw * ch);
  const steps = Math.max(2, levels * 2);
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      let r = 0, g = 0, b = 0, n = 0;
      const x1 = Math.min(w, (cx + 1) * cell), y1 = Math.min(h, (cy + 1) * cell);
      const sx = Math.max(1, Math.floor(cell / 4));
      for (let y = cy * cell; y < y1; y += sx) {
        for (let x = cx * cell; x < x1; x += sx) {
          const i = (y * w + x) * 4;
          r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
        }
      }
      const o = cy * cw + cx;
      r /= n; g /= n; b /= n;
      const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const t = Math.round(l * steps) / steps;
      tone[o] = t;
      // lift the cell colour so a dim cell's small shape still reads
      const k = l > 0.02 ? Math.min(255 / Math.max(r, g, b, 1), 1.6) : 1;
      col[o * 3] = Math.min(255, r * k); col[o * 3 + 1] = Math.min(255, g * k); col[o * 3 + 2] = Math.min(255, b * k);
    }
  }
  const ang = phase * SHAPE_ROT;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const half = cell / 2;
  for (let y = 0; y < h; y++) {
    const cy = Math.floor(y / cell);
    for (let x = 0; x < w; x++) {
      const cx = Math.floor(x / cell);
      const o = cy * cw + cx;
      const t = tone[o];
      const px = x - (cx * cell + half) + 0.5, py = y - (cy * cell + half) + 0.5;
      let d = 1e3;
      if (t > 0.02) {
        if (kind === 'symbol') {
          const R = half * 0.85, wd = R * 0.24;
          const ax = Math.abs(px), ay = Math.abs(py);
          if (t < 0.2) d = Math.hypot(px, py) - R * 0.28;
          else if (t < 0.4) d = Math.min(Math.max(ax - wd, ay - R), Math.max(ax - R, ay - wd));
          else if (t < 0.6) { const u = Math.abs(px + py) * 0.7071, v = Math.abs(px - py) * 0.7071; d = Math.min(Math.max(u - wd, v - R), Math.max(u - R, v - wd)); }
          else if (t < 0.8) d = Math.abs(Math.hypot(px, py) - R * 0.68) - R * 0.16;
          else d = Math.max(ax, ay) - R * 0.9;
        } else {
          const R = half * (0.2 + 0.95 * t);
          const rx = px * ca + py * sa, ry = -px * sa + py * ca;
          if (kind === 'hex') d = Math.max(Math.abs(rx) * 0.866025 + Math.abs(ry) * 0.5, Math.abs(ry)) - R * 0.87;
          else {
            const rr = Math.hypot(rx, ry), a = Math.atan2(ry, rx);
            const bound = kind === 'star' ? R * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(2.5 * a)), 1.6)) : R * (0.5 + 0.5 * Math.abs(Math.cos(3 * a)));
            d = rr - bound;
          }
        }
      }
      const cov = d >= 1e3 ? 0 : Math.max(0, Math.min(1, 0.5 - d));
      const i = (y * w + x) * 4;
      data[i] = col[o * 3] * cov; data[i + 1] = col[o * 3 + 1] * cov; data[i + 2] = col[o * 3 + 2] * cov;
    }
  }
}
