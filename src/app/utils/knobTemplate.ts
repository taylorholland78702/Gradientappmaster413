import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { midiBand } from './midiBus';

// The three-knob template: a controller's first three knobs (the usual CC 21, 22, 23 on most small controllers) drive Pedal's
// Bias, Gain and Feedback. It is only a set of ordinary modulation bindings, so each one can be re-learned to another knob
// or removed in the Audio panel afterward.
export const PEDAL_KNOBS: readonly { param: string; cc: number }[] = [
  { param: 'pedalBias', cc: 21 },
  { param: 'pedalGain', cc: 22 },
  { param: 'pedalFeedback', cc: 23 },
];

export const knobBindings = (knobs: readonly { param: string; cc: number }[], stamp: number): AudioBinding[] =>
  knobs.map((k, i) => ({ id: `${stamp}-knob-${i}`, param: k.param, band: midiBand('cc', k.cc), amount: 1 }));

/** True when every knob in the template already has a MIDI binding on its parameter. */
export const hasKnobTemplate = (bindings: AudioBinding[], knobs: readonly { param: string; cc: number }[]): boolean =>
  knobs.every(k => bindings.some(b => b.param === k.param && b.band.startsWith('midi:cc:')));

/** Adds the template (replacing any MIDI binding already on those parameters), or removes it if it is all there. */
export function toggleKnobTemplate(prev: AudioBinding[], knobs: readonly { param: string; cc: number }[], stamp: number): AudioBinding[] {
  const params = new Set(knobs.map(k => k.param));
  if (hasKnobTemplate(prev, knobs)) return prev.filter(b => !(params.has(b.param) && b.band.startsWith('midi:cc:')));
  return [...prev.filter(b => !(params.has(b.param) && b.band.startsWith('midi:'))), ...knobBindings(knobs, stamp)];
}
