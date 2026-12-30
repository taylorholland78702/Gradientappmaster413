import { pausedMs } from './pictureClock';
import { thirdShapeRange } from '../constants/styleShapeControls';
import type { AudioBand } from '../hooks/state/useAudioBindingsState';
import { getMidiValue, isMidiBand } from './midiBus';
import { getCameraValue, isCameraBand } from './cameraSignals';
import { isMoveBand, loopTake, wholeRepeats, moveClock, movePlace, moveValue, parseMove } from './sliderMoves';
import { getMacroValue, isMacroBand } from './macros';
import { eqValue, isEqBand } from './eqReact';
import { MODULATABLE_PARAMS, MODULATION_GAIN } from '../constants/modulatableParams';
import { SNAPSHOT_LIMITS } from '../constants/snapshotLimits';
import { audioMotion } from './audioMotion';

// What a modulation binding can listen to: one of the four audio bands, or a low-frequency oscillator (LFO).
// An LFO is written into the binding's band as 'lfo:<shape>:<hertz>' (for example 'lfo:tri:0.25'), so the shape and rate are
// saved, shared and loaded with the binding and need no state of their own. An LFO swings between 0 and 1 and is drawn from
// the clock, so it works with no sound at all.
export const AUDIO_BANDS: AudioBand[] = ['sub', 'mids', 'treble', 'energy'];
export const isAudioBand = (band: string): band is AudioBand => (AUDIO_BANDS as string[]).includes(band);

export type LfoShape = 'sine' | 'tri' | 'saw' | 'fall' | 'square' | 'steps';
export const LFO_SHAPES: { id: LfoShape; label: string }[] = [
  { id: 'sine', label: 'Sine' }, { id: 'tri', label: 'Triangle' }, { id: 'saw', label: 'Rise' }, { id: 'fall', label: 'Fall' }, { id: 'square', label: 'Square' }, { id: 'steps', label: 'Steps' },
];
export const LFO_MIN_HZ = 0.02;
export const LFO_MAX_HZ = 8;

// `sync` set means the LFO is locked to the music's tempo: it makes that many cycles per bar, instead of `hz` cycles a second.
// `both` swings to either side of the slider's own place instead of away from it.
export interface Lfo { shape: LfoShape; hz: number; sync?: number; both?: boolean }
export const LFO_SYNC_RATES: { cycles: number; label: string }[] = [
  { cycles: 0.25, label: '4 bars' }, { cycles: 0.5, label: '2 bars' }, { cycles: 1, label: '1 bar' },
  { cycles: 2, label: '1/2 bar' }, { cycles: 4, label: '1 beat' }, { cycles: 8, label: '1/2 beat' },
];
const clampHz = (hz: number) => (Number.isFinite(hz) ? Math.min(LFO_MAX_HZ, Math.max(LFO_MIN_HZ, hz)) : 0.25);
// Rate steps are a little coarser the faster it goes, so the control feels even across 0.02 to 8 Hz.
export const roundHz = (hz: number) => { const c = clampHz(hz); return c < 0.5 ? Math.round(c * 100) / 100 : c < 2 ? Math.round(c * 20) / 20 : Math.round(c * 10) / 10; };

export function lfoBand(shape: LfoShape, hz: number, both = false): string { return `lfo:${shape}:${roundHz(hz)}${both ? ':both' : ''}`; }
export function lfoSyncBand(shape: LfoShape, cycles: number, both = false): string { return `lfo:${shape}:b${cycles}${both ? ':both' : ''}`; }
export function parseLfo(band: string): Lfo | null {
  if (!band.startsWith('lfo:')) return null;
  const [, shape, rate, way] = band.split(':');
  const both = way === 'both' ? { both: true } : {};
  if (!LFO_SHAPES.some(s => s.id === shape)) return null;
  if (rate && rate.startsWith('b')) {
    const cycles = LFO_SYNC_RATES.find(r => r.cycles === Number(rate.slice(1)));
    return cycles ? { shape: shape as LfoShape, hz: 0, sync: cycles.cycles, ...both } : null;
  }
  return { shape: shape as LfoShape, hz: clampHz(Number(rate)), ...both };
}
export const isLfoBand = (band: string): boolean => parseLfo(band) !== null;
export const bandLabel = (band: string): string => {
  const l = parseLfo(band);
  if (l) return `LFO ${LFO_SHAPES.find(s => s.id === l.shape)!.label} ${l.sync ? LFO_SYNC_RATES.find(r => r.cycles === l.sync)!.label : `${l.hz} Hz`}`;
  return band.charAt(0).toUpperCase() + band.slice(1);
};

// A tiny repeatable hash so Steps picks the same random level for the same step every time.
const stepHash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// The LFO's value, 0 to 1, at `tSec` seconds on the clock.
export const lfoValue = (l: Lfo, tSec: number, bars = 0): number => lfoAt(l.shape, l.sync ? bars * l.sync : tSec * l.hz);
// `ph` counts cycles.
function lfoAt(shape: LfoShape, ph: number): number {
  const f = ph - Math.floor(ph);
  switch (shape) {
    case 'sine': return 0.5 - 0.5 * Math.cos(f * Math.PI * 2);
    case 'tri': return f < 0.5 ? f * 2 : 2 - f * 2;
    case 'saw': return f;
    case 'fall': return 1 - f;
    case 'square': return f < 0.5 ? 1 : 0;
    case 'steps': return stepHash(Math.floor(ph));
  }
}

// One number for any band: the audio level if it is an audio band, the LFO's value if it is an LFO, or a MIDI control's value.
// Where we are in the music, counted in bars, for tempo-synced LFOs. Locked to the beat grid when a tempo has been found, so a
// cycle starts on the beat; otherwise it runs from the clock at the last tempo heard (120 BPM if none yet).
const FALLBACK_BPM = 120;
let barCount = 0;
let lastBarPhase = 0;
let freeBars = 0;
let freeAt = 0;
let lastBpm = FALLBACK_BPM;
export function barPosition(tSec: number): number {
  const m = audioMotion;
  if (m.locked && m.bpm > 0) {
    if (m.barPhase < lastBarPhase - 0.5) barCount++;
    lastBarPhase = m.barPhase;
    lastBpm = m.bpm;
    freeBars = barCount + m.barPhase;
    freeAt = tSec;
    return freeBars;
  }
  // Callers can be a moment apart (a paused picture asks about the past), and that time must not be counted twice.
  if (tSec <= freeAt) return freeBars;
  if (freeAt > 0) freeBars += (tSec - freeAt) * (lastBpm / 240);
  freeAt = tSec;
  return freeBars;
}
export function modLevel(band: string, audio: Record<AudioBand, number>, tSec: number): number {
  if (isAudioBand(band)) return audio[band] ?? 0;
  if (isEqBand(band)) return eqValue(band);
  if (isMidiBand(band)) return getMidiValue(band, tSec);
  if (isCameraBand(band)) return getCameraValue(band);
  if (isMacroBand(band)) return getMacroValue(band);
  if (isMoveBand(band)) { const m = parseMove(band); return m ? movePlace(m, moveClock()) : 0; }
  const l = parseLfo(band);
  if (!l) return 0;
  const bars = l.sync ? barPosition(tSec) : 0;
  // One with its own rate carries on where a pause left it; one on the beat goes back to the beat.
  const free = tSec - pausedMs() / 1000;
  return loopedLfo(l, free, bars) ?? lfoValue(l, free, bars);
}

// Where each LFO was when the looping clip being made began, and how many cycles it makes in it. Null: too slow to fit, so it runs as usual.
let clipFrom = 0;
const inClip = new Map<string, { start: number; cycles: number } | null>();
function loopedLfo(l: Lfo, tSec: number, bars: number): number | null {
  const clip = loopTake();
  if (!clip) return null;
  if (clip.from !== clipFrom) { clipFrom = clip.from; inClip.clear(); }
  const perSec = l.sync ? l.sync * lastBpm / 240 : l.hz, key = `${l.shape}:${l.sync ? `b${l.sync}` : l.hz}`;
  let run = inClip.get(key);
  if (run === undefined) {
    // One step would hold still for the whole clip, so Steps gets two at least.
    const cycles = wholeRepeats(clip.sec * perSec, l.shape === 'steps' ? 2 : 1);
    run = cycles === null ? null : { start: (l.sync ? bars * l.sync : tSec * l.hz) - clip.at / clip.sec * cycles, cycles };
    inClip.set(key, run);
  }
  if (!run) return null;
  const ph = run.start + clip.at / clip.sec * run.cycles;
  if (l.shape !== 'steps') return lfoAt(l.shape, ph);
  // Steps draws a new level each time; in a clip it comes back round to the ones it began with.
  const first = Math.floor(run.start), step = Math.floor(ph) - first;
  return stepHash(first + ((step % run.cycles) + run.cycles) % run.cycles);
}
/** What a recorded slider move adds to `base` to reach the value it was recorded at. Null for every other kind of band. */
export function moveChange(band: string, key: string, base: number, amount: number): number | null {
  if (!isMoveBand(band)) return null;
  const m = parseMove(band);
  if (!m) return 0;
  lastMove.clock = moveClock();
  const [min, max] = SNAPSHOT_LIMITS[key] ?? [-Infinity, Infinity];
  return (Math.min(max, Math.max(min, moveValue(m, lastMove.clock))) - base) * amount;
}
/** A setting's range on its slider, and what one unit of a binding's amount is worth in it. */
export function paramSwing(param: string): { min: number; max: number; gain: number } {
  const p = thirdShapeRange(param) ?? MODULATABLE_PARAMS.find(x => x.key === param);
  return { min: p?.min ?? 0, max: p?.max ?? 1, gain: MODULATION_GAIN[param] ?? 1 };
}
/** A binding's amount as a share of the slider's range, in percent, and back. */
export const amountToPercent = (param: string, amount: number): number => { const s = paramSwing(param); return Math.round(amount * s.gain / (s.max - s.min) * 100); };
export const percentToAmount = (param: string, percent: number): number => { const s = paramSwing(param); return Number((percent / 100 * (s.max - s.min) / s.gain).toPrecision(5)); };

/** The value of a setting once one more binding has moved it. `own` is the slider's value, `soFar` what earlier bindings made of it. */
export function moveSetting(binding: { param: string; band: string; amount: number }, key: string, own: number, soFar: number, audio: Record<AudioBand, number>, tSec: number): number {
  const change = moveChange(binding.band, key, own, binding.amount);
  if (change !== null) return soFar + change;
  const both = binding.band.endsWith(':both'), level = modLevel(binding.band, audio, tSec) - (both ? 0.5 : 0);
  const next = soFar + level * binding.amount * (MODULATION_GAIN[binding.param] ?? 1);
  // The four whole bands may push past the slider's ends, as the looks made with them expect. A window on the sound or a macro stays inside them,
  // and nothing goes below the slider's lowest place.
  if (isAudioBand(binding.band)) return next;
  const { min, max } = paramSwing(binding.param), eq = isEqBand(binding.band) || isMacroBand(binding.band);
  return eq || both ? Math.min(Math.max(max, own), Math.max(Math.min(min, own), next)) : binding.amount < 0 ? Math.max(Math.min(min, own), next) : next;
}
/** Where each bound setting was in the last picture drawn, for the dot on its slider. */
export const boundNow: Record<string, number> = {};

/** When the picture last used a move. A paused picture holds its moves still, and their sliders with them. */
export const lastMove = { clock: 0 };
// Whether any binding listens to something other than sound, so the draw must apply bindings even with audio off.
export const hasSoundlessSource = (bindings: { band: string }[] | undefined): boolean => !!bindings && bindings.some(b => !isAudioBand(b.band));
