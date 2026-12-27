import { gateLevel, getNoiseFloor } from '../hooks/useNoiseFloor';

/**
 * "Sound" as a source for a slider: a window on the spectrum, and how the slider answers what is heard inside it. Written whole into the
 * binding's band, like an LFO, so looks, share links and the output window carry it:
 * 'eq:<low Hz>:<high Hz>:<hit|level>:<attack ms>:<release ms>'
 */
export type EqFollow = 'hit' | 'level';
export interface EqReaction { lo: number; hi: number; follow: EqFollow; attack: number; release: number }

export const EQ_MIN_HZ = 20, EQ_MAX_HZ = 20000;
export const ATTACK_MAX_MS = 500, RELEASE_MIN_MS = 50, RELEASE_MAX_MS = 2000;
/** The narrowest window, as a ratio: about a third of an octave. */
const NARROWEST = 1.25;

/** Where to put the window for the usual parts of a track. */
export const EQ_SPOTS: { id: string; label: string; lo: number; hi: number }[] = [
  { id: 'sub', label: 'Sub', lo: 20, hi: 60 }, { id: 'kick', label: 'Kick', lo: 45, hi: 130 },
  { id: 'snare', label: 'Snare', lo: 1500, hi: 5000 }, { id: 'vocal', label: 'Vocal', lo: 300, hi: 3000 },
  { id: 'hats', label: 'Hats', lo: 7000, hi: 16000 }, { id: 'all', label: 'All', lo: EQ_MIN_HZ, hi: EQ_MAX_HZ },
];
export const spotOf = (r: EqReaction): string | null => EQ_SPOTS.find(s => s.lo === r.lo && s.hi === r.hi)?.id ?? null;
export const NEW_REACTION: EqReaction = { lo: 45, hi: 130, follow: 'hit', attack: 5, release: 350 };

const within = (v: number, lo: number, hi: number, or: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or);
/** A window kept inside the spectrum and wide enough to hear something. `moving` is the edge being dragged; the other one stays. */
export function fitWindow(lo: number, hi: number, moving: 'lo' | 'hi' = 'hi'): { lo: number; hi: number } {
  let a = within(lo, EQ_MIN_HZ, EQ_MAX_HZ, EQ_MIN_HZ), b = within(hi, EQ_MIN_HZ, EQ_MAX_HZ, EQ_MAX_HZ);
  if (moving === 'lo') a = Math.min(a, Math.floor(b / NARROWEST)); else b = Math.max(b, Math.ceil(a * NARROWEST));
  if (a < EQ_MIN_HZ) { a = EQ_MIN_HZ; b = Math.max(b, Math.ceil(a * NARROWEST)); }
  if (b > EQ_MAX_HZ) { b = EQ_MAX_HZ; a = Math.min(a, Math.floor(b / NARROWEST)); }
  return { lo: a, hi: b };
}
export const eqBand = (r: EqReaction): string => {
  const { lo, hi } = fitWindow(r.lo, r.hi);
  return `eq:${lo}:${hi}:${r.follow}:${within(r.attack, 0, ATTACK_MAX_MS, 5)}:${within(r.release, RELEASE_MIN_MS, RELEASE_MAX_MS, 350)}`;
};
export const isEqBand = (band: string): boolean => band.startsWith('eq:');
export function parseEq(band: string): EqReaction | null {
  if (!isEqBand(band)) return null;
  const [, lo, hi, follow, attack, release] = band.split(':');
  if (!(Number(lo) > 0) || !(Number(hi) > Number(lo))) return null;
  return {
    ...fitWindow(Number(lo), Number(hi)), follow: follow === 'level' ? 'level' : 'hit',
    attack: within(Number(attack), 0, ATTACK_MAX_MS, 5), release: within(Number(release), RELEASE_MIN_MS, RELEASE_MAX_MS, 350),
  };
}
export const hzLabel = (hz: number): string => (hz >= 1000 ? `${Number((hz / 1000).toFixed(hz >= 10000 ? 0 : 1))} kHz` : `${Math.round(hz)} Hz`);
export const eqLabel = (r: EqReaction): string => EQ_SPOTS.find(s => s.id === spotOf(r))?.label ?? `${hzLabel(r.lo)} to ${hzLabel(r.hi)}`;

// The place of a frequency across the spectrum, 0 to 1, each octave as wide as the next.
const SPAN = Math.log(EQ_MAX_HZ / EQ_MIN_HZ);
export const hzToPlace = (hz: number): number => Math.log(hz / EQ_MIN_HZ) / SPAN;
export const placeToHz = (p: number): number => EQ_MIN_HZ * Math.exp(Math.min(1, Math.max(0, p)) * SPAN);

// ── Listening ──
export const EQ_COLUMNS = 48;
/** What is heard now, low to high, 0 to 1. */
export const eqSpectrum = new Float32Array(EQ_COLUMNS);
const KEEP = 150;
interface Heard { row: Float32Array; dt: number }
const heard: Heard[] = [];

/** One analyser reading as EQ_COLUMNS columns. The low columns are narrower than the analyser's steps, so those read between two steps. */
export function columnsOf(bytes: ArrayLike<number>, sampleRate: number, out = new Float32Array(EQ_COLUMNS)): Float32Array {
  const perHz = bytes.length / (sampleRate / 2);
  for (let i = 0; i < EQ_COLUMNS; i++) {
    const a = placeToHz(i / EQ_COLUMNS) * perHz, b = placeToHz((i + 1) / EQ_COLUMNS) * perHz;
    let v = 0;
    if (b - a < 2) {
      const x = Math.min(bytes.length - 1, (a + b) / 2), k = Math.floor(x);
      v = (bytes[k] ?? 0) + ((bytes[Math.min(bytes.length - 1, k + 1)] ?? 0) - (bytes[k] ?? 0)) * (x - k);
    } else {
      let n = 0;
      for (let k = Math.floor(a); k < Math.min(bytes.length, Math.ceil(b)); k++) { v += bytes[k]; n++; }
      v = n ? v / n : 0;
    }
    out[i] = v / 255;
  }
  return out;
}

export interface Reactor {
  reaction: EqReaction;
  /** What is heard in the window, against the loudest it has been lately, and what the slider does with it. Both 0 to 1. */
  heard: number; out: number;
  loudest: number; jump: number; usualJump: number; biggestJump: number; sinceHit: number; aim: number;
  trail: { heard: number; out: number }[];
}
export const createReactor = (reaction: EqReaction): Reactor =>
  ({ reaction, heard: 0, out: 0, loudest: 0.12, jump: 0, usualJump: 0, biggestJump: 0.05, sinceHit: 1e4, aim: 0, trail: [] });

const APART_MS = 110;
/** `row` is what is heard now and `before` what was heard about 50 ms ago; a hit is a sudden rise between them. */
export function stepReactor(r: Reactor, row: ArrayLike<number>, before: ArrayLike<number>, dt: number): void {
  const { lo, hi, follow, attack, release } = r.reaction;
  const a = hzToPlace(lo) * EQ_COLUMNS, b = hzToPlace(hi) * EQ_COLUMNS;
  let level = 0, jump = 0, wide = 0;
  for (let i = Math.floor(a); i < Math.min(EQ_COLUMNS, Math.ceil(b)); i++) {
    const part = Math.min(b, i + 1) - Math.max(a, i);
    level += row[i] * part; jump += Math.max(0, row[i] - before[i]) * part; wide += part;
  }
  if (wide > 0) { level /= wide; jump /= wide; }
  r.loudest = Math.max(level, 0.12, r.loudest * Math.exp(-dt / 8000));
  r.heard = Math.min(1, level / r.loudest) ** 2;
  r.sinceHit += dt;
  const hit = level > 0.03 && r.sinceHit > APART_MS && jump > Math.max(0.03, r.usualJump * 1.8, r.biggestJump * 0.35);
  r.usualJump += (jump - r.usualJump) * (1 - Math.exp(-dt / 1000));
  r.biggestJump = Math.max(jump, 0.05, r.biggestJump * Math.exp(-dt / 5000));
  r.jump = jump;
  if (follow === 'level') {
    const k = 1 - Math.exp(-dt * 3 / Math.max(1, r.heard > r.out ? attack : release));
    r.out += (r.heard - r.out) * k;
  } else {
    if (hit) { r.sinceHit = 0; r.aim = Math.max(0.55, Math.min(1, jump / r.biggestJump)); }
    // Up to the hit's strength over the attack, then away over the release.
    if (r.aim > 0) { r.out = Math.min(r.aim, r.out + r.aim * (attack > 0 ? dt / attack : 1)); if (r.out >= r.aim) r.aim = 0; }
    else r.out *= Math.exp(-dt * 3 / release);
  }
  r.trail.push({ heard: r.heard, out: r.out });
  if (r.trail.length > KEEP) r.trail.shift();
}

const reactors = new Map<string, { r: Reactor; used: number }>();
const SILENT_ROW = new Float32Array(EQ_COLUMNS);
function rowBefore(at: number): Float32Array {
  let ms = 0;
  for (let i = at; i > 0; i--) { ms += heard[i].dt; if (ms >= 50) return heard[i - 1].row; }
  return heard[0]?.row ?? SILENT_ROW;
}
/** The reactor for a band. A new one first hears the last moments again, so moving the window is answered at once. */
export function eqReactor(band: string): Reactor | null {
  const known = reactors.get(band);
  if (known) { known.used = performance.now(); return known.r; }
  const reaction = parseEq(band);
  if (!reaction) return null;
  const r = createReactor(reaction);
  heard.forEach((h, i) => stepReactor(r, h.row, rowBefore(i), h.dt));
  reactors.set(band, { r, used: performance.now() });
  return r;
}
/** Calm turns every reaction to sound down; the draw sets it each frame. */
export const eqCalm = { amount: 1 };
// The output window hears nothing itself: the main window sends it what each reaction is doing.
let sent: Record<string, number> | null = null;
export const eqReceive = (values: Record<string, number>): void => { sent = values; };
export const eqSend = (): Record<string, number> => Object.fromEntries([...reactors].map(([band, e]) => [band, e.r.out]));
export const eqValue = (band: string): number => (sent ? sent[band] ?? 0 : eqReactor(band)?.out ?? 0) * eqCalm.amount;

/** Called for every frame while sound is arriving. */
export function eqHear(bytes: ArrayLike<number>, sampleRate: number, dt: number): void {
  const row = columnsOf(bytes, sampleRate), floor = getNoiseFloor(), step = Math.min(100, Math.max(1, dt));
  for (let i = 0; i < EQ_COLUMNS; i++) {
    row[i] = gateLevel(row[i], floor);
    eqSpectrum[i] += (row[i] - eqSpectrum[i]) * (row[i] > eqSpectrum[i] ? 0.6 : 0.2);
  }
  heard.push({ row, dt: step });
  if (heard.length > KEEP) heard.shift();
  const before = rowBefore(heard.length - 1), now = performance.now();
  for (const [band, e] of reactors) { if (now - e.used > 3000) reactors.delete(band); else stepReactor(e.r, row, before, step); }
}
export function eqSilence(): void { heard.length = 0; reactors.clear(); eqSpectrum.fill(0); }
