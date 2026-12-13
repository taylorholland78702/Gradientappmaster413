import { useCallback, useSyncExternalStore } from 'react';
import { hzToMidi, noteName, type PitchReading } from './pitchDetect';

// "Follow the note": how the picture answers the note being sung or played.
//  - colour: the whole palette turns to a hue set by the note (C is the palette as drawn, each semitone up turns it 30 degrees,
//    so an octave comes all the way round and the same note always gives the same colour),
//  - size: low notes swell the picture and high notes shrink it, a few steps over the range of a voice,
//  - both, or off (the default).
// Kept per device like Calm and Sync delay (how you like to watch, not part of a look), so it never changes a preset or an export.
export type PitchMode = 'off' | 'colour' | 'size' | 'both';
export const PITCH_MODES: { id: PitchMode; label: string; hint: string }[] = [
  { id: 'off', label: 'Off', hint: 'The picture ignores which note is sounding' },
  { id: 'colour', label: 'Colour', hint: 'Each note turns the palette to its own hue' },
  { id: 'size', label: 'Size', hint: 'Low notes swell the picture, high notes shrink it' },
  { id: 'both', label: 'Both', hint: 'Colour and size follow the note' },
];
const KEY = 'wavPitchMode';
const valid = (v: unknown): v is PitchMode => v === 'off' || v === 'colour' || v === 'size' || v === 'both';
function read(): PitchMode {
  try { const s = localStorage.getItem(KEY); if (valid(s)) return s; } catch { /* storage blocked: fall through */ }
  return 'off';
}
let mode: PitchMode = read();
const listeners = new Set<() => void>();
export function setPitchMode(next: PitchMode): void {
  if (!valid(next) || next === mode) return;
  mode = next;
  try { localStorage.setItem(KEY, next); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getPitchMode = (): PitchMode => mode;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function usePitchMode(): [PitchMode, (v: PitchMode) => void] {
  const v = useSyncExternalStore(subscribe, getPitchMode, () => 'off' as PitchMode);
  return [v, useCallback((n: PitchMode) => setPitchMode(n), [])];
}

// What the draw reads each frame.
export interface PitchView { active: boolean; hue: number; size: number; note: string }
export const NEUTRAL_PITCH: PitchView = { active: false, hue: 0, size: 1, note: '' };
export const audioPitch: PitchView = { ...NEUTRAL_PITCH };

export const PITCH_CLARITY_MIN = 0.8;   // below this the reading is breath, noise or chords, so the last note is held instead
export const PITCH_HOLD_MS = 500;       // how long the last note is held after the sound stops being a clear note
const SIZE_LOW_MIDI = 45, SIZE_HIGH_MIDI = 81; // A2 to A5
export const SIZE_AT_LOW = 1.18, SIZE_AT_HIGH = 0.82;

export const hueForMidi = (midi: number): number => ((((Math.round(midi) % 12) + 12) % 12) * 30);
export const sizeForMidi = (midi: number): number => {
  const h = Math.max(0, Math.min(1, (midi - SIZE_LOW_MIDI) / (SIZE_HIGH_MIDI - SIZE_LOW_MIDI)));
  return SIZE_AT_LOW + (SIZE_AT_HIGH - SIZE_AT_LOW) * h;
};
// Move an angle toward a target the short way round the circle.
export const easeHue = (from: number, to: number, k: number): number => {
  const diff = ((to - from + 540) % 360) - 180;
  return (from + diff * k + 360) % 360;
};

// One step of the follower: takes the newest reading (or null for none) and the time, returns the next view.
export function advancePitch(prev: PitchView, reading: PitchReading | null, lastClearAt: number, now: number): { view: PitchView; lastClearAt: number } {
  if (reading && reading.clarity >= PITCH_CLARITY_MIN) {
    const midi = hzToMidi(reading.hz);
    return {
      lastClearAt: now,
      view: { active: true, hue: easeHue(prev.hue, hueForMidi(midi), 0.3), size: prev.size + (sizeForMidi(midi) - prev.size) * 0.25, note: noteName(midi) },
    };
  }
  if (now - lastClearAt > PITCH_HOLD_MS) {
    // no clear note for a while: let the size settle back and stop claiming a note (the hue stays where it was so the picture doesn't jump)
    return { lastClearAt, view: { active: false, hue: prev.hue, size: prev.size + (1 - prev.size) * 0.15, note: '' } };
  }
  return { lastClearAt, view: prev };
}
