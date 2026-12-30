import { pictureNow } from './pictureClock';
/**
 * A slider's movement, recorded and played over and over. It is one more thing a binding can listen to, written whole into the binding's
 * band (like an LFO's shape and rate), so presets, share links, undo and the output window carry it without knowing about it:
 * 'move:<seconds>:<loop|swing>:<offset>:<lowest>:<highest>:<smooth|whole>:<places>'
 */
export type MoveEnd = 'loop' | 'swing';
export interface SliderMove {
  seconds: number;
  /** Start again from the beginning, or run back the way it came. */
  end: MoveEnd;
  /** Where in the movement the clock's zero falls, so it can start where the slider was let go. */
  offset: number;
  lo: number; hi: number;
  /** For sliders that only take whole numbers. */
  whole: boolean;
  /** Evenly spaced places between lo and hi, 0 to 1. */
  places: number[];
}

export const MOVE_MIN_SEC = 0.3, MOVE_MAX_SEC = 20;
export const MOVE_ENDS: { id: MoveEnd; label: string }[] = [{ id: 'loop', label: 'Start over' }, { id: 'swing', label: 'Back and forth' }];
const PER_SECOND = 12, MAX_PLACES = 161;
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const FINE = 4095;

const round = (n: number, d: number) => Number(n.toFixed(d));
const clampSec = (s: number) => (Number.isFinite(s) ? Math.min(60, Math.max(MOVE_MIN_SEC, s)) : 5);

export const moveBand = (m: SliderMove): string =>
  `move:${round(clampSec(m.seconds), 2)}:${m.end}:${round(m.offset, 4)}:${Number(m.lo.toPrecision(7))}:${Number(m.hi.toPrecision(7))}:${m.whole ? 'whole' : 'smooth'}:`
  + m.places.map(p => { const n = Math.round(Math.min(1, Math.max(0, p)) * FINE); return CHARS[n >> 6] + CHARS[n & 63]; }).join('');

export const isMoveBand = (band: string): boolean => band.startsWith('move:');

const parsed = new Map<string, SliderMove | null>();
export function parseMove(band: string): SliderMove | null {
  if (!isMoveBand(band)) return null;
  const known = parsed.get(band);
  if (known !== undefined) return known;
  if (parsed.size > 60) parsed.clear();
  const [, sec, end, offset, lo, hi, kind, text = ''] = band.split(':');
  const n = [sec, offset, lo, hi].map(Number);
  const ok = n.every(Number.isFinite) && n[3] >= n[2] && /^([\w-]{2}){2,161}$/.test(text);
  const move: SliderMove | null = ok ? {
    seconds: clampSec(n[0]), end: end === 'swing' ? 'swing' : 'loop', offset: n[1], lo: n[2], hi: n[3], whole: kind === 'whole',
    places: Array.from({ length: text.length / 2 }, (_, i) => (CHARS.indexOf(text[i * 2]) * 64 + CHARS.indexOf(text[i * 2 + 1])) / FINE),
  } : null;
  parsed.set(band, move);
  return move;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const placeAt = (m: SliderMove, at: number) => {
  const x = Math.min(1, Math.max(0, at)) * (m.places.length - 1), i = Math.min(m.places.length - 2, Math.floor(x));
  return m.places[i] + (m.places[i + 1] - m.places[i]) * (x - i);
};
/** The last part of a movement that starts over eases back to where it began, so it never jumps. */
export const joinSec = (seconds: number): number => Math.min(0.6, seconds * 0.2);

/**
 * While a looping video or GIF is made, every move and LFO runs a little faster or slower so that a whole number of repeats fits in the clip.
 * Otherwise its end and its start show the move at two different places, and the fade between them shows both.
 */
const take: { sec: number; from: number; clock: (() => number) | null } = { sec: 0, from: 0, clock: null };
/** `sec` is the length of the clip. A take that counts frames instead of time gives its own clock, in seconds since it started. */
export function startMoveTake(sec: number, clock?: () => number): void {
  take.clock = null;
  take.from = moveClock();
  take.sec = sec;
  take.clock = clock ?? null;
}
/** The looping clip being made, if any: its length, when it started on moveClock, and how far into it we are. */
export const loopTake = (): { sec: number; from: number; at: number } | null => (take.sec > 0 ? { sec: take.sec, from: take.from, at: moveClock() - take.from } : null);
export function endMoveTake(): void { take.sec = 0; take.clock = null; }
/** The whole number of repeats nearest to `fits`, so the speed changes least. Null when that would be more than twice as fast. */
export function wholeRepeats(fits: number, least = 1): number | null {
  const few = Math.floor(fits);
  const n = Math.max(least, few > 0 && fits / few <= (few + 1) / fits ? few : few + 1);
  return n > fits * 2 ? null : n;
}
/** How much faster a move runs in a clip of `sec` seconds. One that would have to go more than twice as fast keeps its own speed. */
export function moveRate(m: SliderMove, sec: number): number {
  const cycle = m.end === 'swing' ? m.seconds * 2 : m.seconds;
  const fits = sec / cycle, repeats = wholeRepeats(fits);
  return repeats === null ? 1 : repeats / fits;
}

/** Where the slider is between its lowest and highest recorded place, 0 to 1. `clock` is in seconds and only has to keep running. */
export function movePlace(m: SliderMove, clock: number): number {
  const at = take.sec > 0 ? take.from + (clock - take.from) * moveRate(m, take.sec) : clock;
  const turns = at / m.seconds + m.offset, f = turns - Math.floor(turns);
  if (m.end === 'swing') { const t = turns / 2 - Math.floor(turns / 2); return placeAt(m, t < 0.5 ? t * 2 : 2 - t * 2); }
  const join = joinSec(m.seconds) / m.seconds, p = placeAt(m, f);
  return f <= 1 - join ? p : p + (m.places[0] - p) * smooth((f - (1 - join)) / join);
}
export function moveValue(m: SliderMove, clock: number): number {
  const v = m.lo + (m.hi - m.lo) * movePlace(m, clock);
  return m.whole ? Math.round(v) : v;
}
/** One clock for every window of the app, so the output window is at the same place. */
export const moveClock = (): number => take.clock ? take.from + take.clock() : (performance.timeOrigin + pictureNow()) / 1000;

/**
 * Turns what the slider did into a movement. `samples` are its values over time, the first one at the moment it was grabbed; it stays
 * at each value until the next. Null when it was too short or never really moved.
 */
export function recordMove(samples: readonly { t: number; v: number }[], endT: number, whole: boolean, clock: number): SliderMove | null {
  if (samples.length < 2) return null;
  // The wait between grabbing the slider and moving it is not part of the movement.
  const start = Math.max(samples[0].t, samples[1].t - 0.05), seconds = Math.min(MOVE_MAX_SEC, endT - start);
  const values = samples.map(s => s.v), lo = Math.min(...values), hi = Math.max(...values);
  if (seconds < MOVE_MIN_SEC || !(hi > lo)) return null;
  const count = Math.min(MAX_PLACES, Math.max(4, Math.ceil(seconds * PER_SECOND) + 1));
  let places: number[] = [], k = 0;
  for (let i = 0; i < count; i++) {
    const t = start + (i / (count - 1)) * seconds;
    while (k + 1 < samples.length && samples[k + 1].t <= t) k++;
    const a = samples[k], b = samples[k + 1];
    // Straight between two close readings; a pause holds still and then moves.
    const f = b && b.t - a.t < 0.2 ? (t - a.t) / (b.t - a.t) : 0;
    places.push(((b ? a.v + (b.v - a.v) * Math.min(1, Math.max(0, f)) : a.v) - lo) / (hi - lo));
  }
  // A finger moves in small steps; this rounds them off without moving the ends.
  places = places.map((p, i) => (i === 0 || i === count - 1 ? p : (places[i - 1] + 2 * p + places[i + 1]) / 4));
  // Playing starts where the slider was let go: at the start of the ease back.
  const at = 1 - joinSec(seconds) / seconds;
  const offset = ((at - clock / round(seconds, 2)) % 1 + 1) % 1;
  return { seconds: round(seconds, 2), end: 'loop', offset, lo, hi, whole, places };
}
