// Finds the moving regions of a camera frame. The grey frame (one byte a pixel) is compared with the one before, the cells that
// changed are grown by one cell so a moving hand stays in one piece, and each connected group becomes a blob: a box and a centre,
// as fractions (0 to 1) of the frame, in the frame's own orientation (not flipped for a mirrored front camera).
export interface Blob { id: number; x: number; y: number; w: number; h: number; cx: number; cy: number; size: number; trail: { x: number; y: number }[] }

export const MAX_BLOBS = 6;
export const TRAIL_LENGTH = 28;

export function findBlobs(prev: Uint8Array, cur: Uint8Array, w: number, h: number, minCells = 3): Omit<Blob, 'id' | 'trail'>[] {
  const hot = new Uint8Array(w * h);
  for (let i = 0; i < hot.length; i++) hot[i] = Math.abs(cur[i] - prev[i]) > 18 ? 1 : 0;
  const grown = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!hot[y * w + x]) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) grown[ny * w + nx] = 1;
    }
  }
  const seen = new Uint8Array(w * h);
  const out: Omit<Blob, 'id' | 'trail'>[] = [];
  const stack: number[] = [];
  for (let s = 0; s < grown.length; s++) {
    if (!grown[s] || seen[s]) continue;
    let x0 = w, y0 = h, x1 = -1, y1 = -1, count = 0, hotCount = 0, wx = 0, wy = 0;
    stack.push(s); seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w, y = (i - x) / w;
      count++;
      if (hot[i]) { hotCount++; wx += x; wy += y; }
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (grown[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    if (hotCount < minCells) continue;
    out.push({ x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h, cx: (wx / hotCount + 0.5) / w, cy: (wy / hotCount + 0.5) / h, size: count / (w * h) });
  }
  return out.sort((a, b) => b.size - a.size).slice(0, MAX_BLOBS);
}

// Keeps blobs steady from one frame to the next: each new blob takes over the nearest blob from before (so it keeps its number and
// its trail), the box and centre ease toward the new values, and a blob that vanished is dropped at once.
export function trackBlobs(before: Blob[], found: Omit<Blob, 'id' | 'trail'>[], nextId: { n: number }): Blob[] {
  const free = before.slice();
  const out: Blob[] = [];
  for (const f of found) {
    let best = -1, bd = 0.25 * 0.25;
    free.forEach((b, i) => { const d = (b.cx - f.cx) ** 2 + (b.cy - f.cy) ** 2; if (d < bd) { bd = d; best = i; } });
    if (best < 0) { out.push({ ...f, id: nextId.n++, trail: [{ x: f.cx, y: f.cy }] }); continue; }
    const b = free.splice(best, 1)[0];
    const k = 0.5;
    const m = (a: number, c: number) => a + (c - a) * k;
    const trail = [...b.trail, { x: m(b.cx, f.cx), y: m(b.cy, f.cy) }].slice(-TRAIL_LENGTH);
    out.push({ id: b.id, x: m(b.x, f.x), y: m(b.y, f.y), w: m(b.w, f.w), h: m(b.h, f.h), cx: m(b.cx, f.cx), cy: m(b.cy, f.cy), size: f.size, trail });
  }
  return out;
}
