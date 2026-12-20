import { expandLook } from '../utils/shareLink';
import type { BuiltInPreset } from './ratPackPresets';

// The free "Analog Pack": twelve looks for the worn, filmed-off-a-screen end of the app, built on Pedal, Signal Loss, Filmed Screen,
// Focus Hunt, Cathode and VHS. Written like the Starter Pack (only what differs from the defaults, filled out with expandLook), with
// audio on: the kick breathes the scale, the treble quickens the motion, and one knob of each effect rides the sound.
export const ANALOG_PACK_FOLDER = 'Analog Pack';
const ID_PREFIX = 'builtin-analog-';

const bind = (param: string, band: 'sub' | 'mids' | 'treble' | 'energy', amount: number) => ({ id: `ap-${param}-${band}`, param, band, amount });
const AUDIO = { isAudioEnabled: true, isAudioReactive: true, autoGainEnabled: true, audioHueDrift: 0 };

interface Spec { slug: string; name: string; gradient: string; colours: string[]; effects: string[]; params: Record<string, number | string>; ride: [string, 'sub' | 'mids' | 'treble' | 'energy', number] }
export const ANALOG_SPECS: Spec[] = [
  { slug: 'tapewarmth', name: 'Tape Warmth', gradient: 'oilcells', colours: ['#1a0e08', '#b8620f', '#f2b134', '#fff1c9'], effects: ['pedal', 'grain'], params: { pedalBias: 0.5, pedalGain: 0.35, pedalFeedback: 0.3, pedalMode: 'warm' }, ride: ['pedalFeedback', 'sub', 0.5] },
  { slug: 'tunnelvision', name: 'Tunnel Vision', gradient: 'liquidlight', colours: ['#04141a', '#0f6a8a', '#8a4fe0', '#7fe8d0'], effects: ['pedal'], params: { pedalBias: 0.15, pedalGain: 0.5, pedalFeedback: 0.9, pedalMode: 'cold' }, ride: ['pedalGain', 'energy', 0.4] },
  { slug: 'badreception', name: 'Bad Reception', gradient: 'wake', colours: ['#07020f', '#2a3fa8', '#ff3d8a', '#ffe24a'], effects: ['signalloss', 'vhs'], params: { lossSlip: 0.7, lossStatic: 0.7, lossMode: 'broadcast' }, ride: ['lossSlip', 'sub', 0.8] },
  { slug: 'worntape', name: 'Worn Tape', gradient: 'dandelion', colours: ['#120a02', '#b8620f', '#f2b134', '#fff1c9'], effects: ['signalloss', 'grain', 'vhs'], params: { lossSlip: 0.3, lossStatic: 0.2, lossMode: 'tape' }, ride: ['lossStatic', 'treble', 0.6] },
  { slug: 'phoneofftube', name: 'Phone Off Tube', gradient: 'parasite', colours: ['#07020f', '#e0338a', '#ff8f1f', '#ffe24a'], effects: ['screenshot', 'crt'], params: { screenBar: 0.6, screenPump: 0.4, screenVignette: 0.5, screenMode: 'slow' }, ride: ['screenPump', 'energy', 0.5] },
  { slug: 'huntinglens', name: 'Hunting Lens', gradient: 'anemone', colours: ['#02100f', '#0fa88a', '#59e0b8', '#f4ffd9'], effects: ['focushunt'], params: { huntBlur: 0.6, huntPace: 0.4, huntMode: 'smooth' }, ride: ['huntBlur', 'sub', 0.5] },
  { slug: 'dimroom', name: 'Dim Room', gradient: 'smoke', colours: ['#05060f', '#2a3fa8', '#7fa8ff', '#e6f0ff'], effects: ['screenshot', 'crt', 'grain'], params: { screenBar: 0.3, screenPump: 0.3, screenVignette: 0.9, screenMode: 'slow' }, ride: ['screenBar', 'sub', 0.5] },
  { slug: 'cheapphone', name: 'Cheap Phone', gradient: 'waves', colours: ['#1d0b12', '#e0405a', '#f6e3dc', '#7a1f3d'], effects: ['focushunt', 'grain'], params: { huntBlur: 0.8, huntPace: 0.6, huntMode: 'snappy' }, ride: ['huntPace', 'energy', 0.4] },
  { slug: 'cathodedusk', name: 'Cathode Dusk', gradient: 'vortex', colours: ['#160a2a', '#ff3d2e', '#ffb21f', '#2f6bff'], effects: ['crt', 'vignette'], params: {}, ride: ['crtGlow', 'sub', 0.6] },
  { slug: 'blownout', name: 'Blown Out', gradient: 'iridescent', colours: ['#0a0420', '#5a2fe0', '#e03fd0', '#ffd9f7'], effects: ['pedal'], params: { pedalBias: 0.3, pedalGain: 1, pedalFeedback: 0.6, pedalMode: 'warm' }, ride: ['pedalBias', 'energy', 0.4] },
  { slug: 'latebroadcast', name: 'Late Broadcast', gradient: 'caustics', colours: ['#04141a', '#0f6a8a', '#23c4d8', '#e6faff'], effects: ['signalloss', 'crt'], params: { lossSlip: 0.4, lossStatic: 0.4, lossMode: 'broadcast' }, ride: ['lossSlip', 'sub', 0.7] },
  { slug: 'reeltoreel', name: 'Reel to Reel', gradient: 'mercury', colours: ['#241814', '#e8553d', '#f2b134', '#2f6bb0'], effects: ['vhs', 'pedal', 'grain'], params: { pedalBias: 0.35, pedalGain: 0.3, pedalFeedback: 0.25, pedalMode: 'warm' }, ride: ['pedalFeedback', 'sub', 0.4] },
];

export const ANALOG_PACK_PRESETS: BuiltInPreset[] = ANALOG_SPECS.map(s => ({
  id: ID_PREFIX + s.slug,
  name: s.name,
  folder: ANALOG_PACK_FOLDER,
  builtin: true as const,
  data: expandLook({
    gradientType: s.gradient,
    gradientColors: s.colours, targetColors: s.colours, baseAIColors: s.colours,
    activeEffects: s.effects, ...AUDIO, ...s.params,
    audioBindings: [bind(`${s.gradient}Scale`, 'sub', 1.2), bind(`${s.gradient}Speed`, 'treble', 1.4), bind(...s.ride)],
  }),
}));
