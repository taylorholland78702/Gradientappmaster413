// The sorting behind Pixel Sort, on plain pixels so it can be tested.
const hash = (a: number, b: number): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const count = new Int32Array(257);
let order = new Uint32Array(0), keys = new Uint8Array(0);

export interface SortSettings {
  /** Sort along rows, or down columns. */
  axis: 'across' | 'down';
  /** Which pixels take part: the lighter ones or the darker ones. */
  tones: 'lights' | 'darks';
  /** 0..1, how much of the tones take part. */
  reach: number;
  /** 0..1, how long a streak can get. */
  length: number;
  /** Slides the breaks between streaks along, in streak lengths. */
  shift: number;
}

/** Orders runs of pixels by brightness, from `src` into `out` (RGBA words). Pixels outside the chosen tones stay where they are. */
export function sortPixels(src: Uint32Array, out: Uint32Array, w: number, h: number, s: SortSettings): void {
  out.set(src);
  const down = s.axis === 'down';
  const lines = down ? w : h, size = down ? h : w, step = down ? w : 1, line = down ? 1 : w;
  if (order.length < size) { order = new Uint32Array(size); keys = new Uint8Array(size); }
  const reach = Math.min(1, Math.max(0, s.reach));
  if (reach <= 0) return;
  // The picture's own range decides what counts as light or dark, so a pale look and a deep one both get streaks.
  const seen = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < src.length; i += 7) { const p = src[i]; seen[((p & 255) * 77 + ((p >> 8) & 255) * 151 + ((p >> 16) & 255) * 28) >> 8]++; total++; }
  let cut = 0;
  const share = (s.tones === 'lights' ? 1 - reach : reach) * total;
  for (let sum = 0; cut < 255 && sum + seen[cut] < share; cut++) sum += seen[cut];
  if (reach >= 1) cut = s.tones === 'lights' ? 0 : 255;
  const longest = Math.max(4, size * (0.02 + 0.6 * Math.min(1, Math.max(0, s.length)) ** 1.5));

  for (let l = 0; l < lines; l++) {
    const base = l * line;
    for (let i = 0, at = base; i < size; i++, at += step) {
      const p = src[at];
      keys[i] = ((p & 255) * 77 + ((p >> 8) & 255) * 151 + ((p >> 16) & 255) * 28) >> 8;
    }
    // Every line breaks its streaks in its own places, and has its own idea of the edge. That is what makes them fine and ragged.
    const edge = cut + (hash(l, 7) - 0.5) * 26 * (reach < 1 ? 1 : 0);
    const own = longest * (0.35 + 0.65 * hash(l, 3));
    const phase = (hash(l, 11) + s.shift * (0.4 + 0.6 * hash(l, 5))) * own;
    let i = 0;
    while (i < size) {
      if (s.tones === 'lights' ? keys[i] < edge : keys[i] > edge) { i++; continue; }
      const stop = Math.min(size, Math.ceil((Math.floor((i + phase) / own) + 1) * own - phase + 1e-6));
      let j = i;
      while (j < stop && !(s.tones === 'lights' ? keys[j] < edge : keys[j] > edge)) j++;
      if (j <= i) j = i + 1;
      if (j - i > 2) {
        count.fill(0);
        for (let k = i; k < j; k++) count[keys[k] + 1]++;
        for (let k = 1; k < 257; k++) count[k] += count[k - 1];
        for (let k = i; k < j; k++) order[count[keys[k]]++] = src[base + k * step];
        for (let k = i; k < j; k++) out[base + k * step] = order[k - i];
      }
      i = j;
    }
  }
}
