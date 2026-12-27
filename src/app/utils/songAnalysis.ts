/** What the timeline draws and suggests from a decoded song: how loud it is over time, and where it seems to change. */
export interface SongShape {
  /** Loudness, 0 to 1, evenly spaced over the whole song. */
  peaks: number[];
  /** Seconds at which a new part seems to start, in order. Never the very beginning. */
  changes: number[];
}

const PER_SECOND = 10, MAX_PEAKS = 6000;
/** A part is at least this long, so a fill or a break is not taken for one. */
export const MIN_PART_SEC = 8;
const LOOK_SEC = 6, MAX_CHANGES = 12;

export function songShape(samples: Float32Array, sampleRate: number): SongShape {
  const duration = samples.length / sampleRate;
  const count = Math.max(1, Math.min(MAX_PEAKS, Math.round(duration * PER_SECOND))), size = samples.length / count;
  const peaks: number[] = [], loud: number[] = [], bright: number[] = [];
  for (let i = 0; i < count; i++) {
    const from = Math.floor(i * size), to = Math.min(samples.length, Math.floor((i + 1) * size));
    let top = 0, sum = 0, edge = 0;
    for (let j = from; j < to; j++) {
      const s = samples[j], d = s - (j ? samples[j - 1] : 0);
      if (s > top) top = s; else if (-s > top) top = -s;
      sum += s * s; edge += d * d;
    }
    const n = Math.max(1, to - from);
    peaks.push(top); loud.push(Math.sqrt(sum / n)); bright.push(Math.sqrt(edge / n));
  }
  const most = Math.max(...peaks, 1e-6);
  return { peaks: peaks.map(p => Math.round(p / most * 1000) / 1000), changes: findChanges([loud, bright], duration / count) };
}

/** Where the few seconds after a moment differ most from the few seconds before it, in level or in brightness. */
function findChanges(tracks: number[][], step: number): number[] {
  const n = tracks[0].length, span = Math.round(LOOK_SEC / step), gap = Math.round(MIN_PART_SEC / step);
  if (n < gap * 2) return [];
  const sums = tracks.map(t => {
    const top = Math.max(...t, 1e-6), out = [0];
    for (const v of t) out.push(out[out.length - 1] + v / top);
    return out;
  });
  const mean = (s: number[], a: number, b: number) => (s[b] - s[a]) / (b - a);
  const change = Array.from({ length: n }, (_, i) => (i < span || i > n - span ? 0 : Math.max(...sums.map(s => Math.abs(mean(s, i, i + span) - mean(s, i - span, i))))));
  const found: number[] = [];
  const order = change.map((v, i) => ({ v, i })).filter(c => c.v > 0.12).sort((a, b) => b.v - a.v);
  for (const c of order) {
    if (found.length >= MAX_CHANGES) break;
    if (c.i >= gap && c.i <= n - gap && found.every(f => Math.abs(f - c.i) >= gap)) found.push(c.i);
  }
  return found.sort((a, b) => a - b).map(i => Math.round(i * step * 10) / 10);
}
