import { expandLook } from '../utils/shareLink';
import type { BuiltInPreset } from './ratPackPresets';

// "Fresh Looks": a built-in folder with one ready-made preset for each of the sixteen newest gradients, so they are easy to find
// and hear. Written the way a share link is (only what differs from the defaults, colours as hex) and filled out with expandLook,
// so each loads exactly like a preset you saved. Audio is on with Auto Gain: the kick breathes the scale, the treble quickens
// the motion and the overall level lifts the contrast. The palette is the look, so the app's slow hue drift is switched off.
// Like Rat Pack they show in their own folder, cannot be renamed or deleted, and are not saved to your account.
export const FRESH_LOOKS_FOLDER = 'Fresh Looks';
const ID_PREFIX = 'builtin-fresh-';
export const isFreshLooksPreset = (id: string): boolean => id.startsWith(ID_PREFIX);

const bind = (param: string, band: 'sub' | 'mids' | 'treble' | 'energy', amount: number) => ({ id: `fl-${param}-${band}`, param, band, amount });
const AUDIO = { isAudioEnabled: true, isAudioReactive: true, autoGainEnabled: true, audioHueDrift: 0 };

interface Spec { slug: string; name: string; gradient: string; colours: string[]; effects: string[] }
const SPECS: Spec[] = [
  { slug: 'warpgrid', name: 'Warp Grid', gradient: 'warpgrid', colours: ['#1c1a18', '#e8e0d0', '#c9b79c', '#8a6f4e'], effects: [] },
  { slug: 'petaltiles', name: 'Petal Tiles', gradient: 'petaltiles', colours: ['#0e2a2a', '#cfe8df', '#79b8a6', '#e9f5ef'], effects: ['grain'] },
  { slug: 'tullecurtain', name: 'Tulle Curtain', gradient: 'tullecurtain', colours: ['#2a1218', '#f6d5d8', '#e79aa8', '#fbeee8'], effects: ['bloom'] },
  { slug: 'crossstitch', name: 'Cross Stitch', gradient: 'crossstitch', colours: ['#f3ead8', '#b8352a', '#2f5d8a', '#e0a63a'], effects: ['vignette'] },
  { slug: 'splitrings', name: 'Split Rings', gradient: 'splitrings', colours: ['#1c1008', '#e8870f', '#1f5fe0', '#e9e4d8'], effects: [] },
  { slug: 'halfmoons', name: 'Half Moons', gradient: 'halfmoons', colours: ['#201208', '#f08a14', '#2060e8', '#efe9dc'], effects: ['grain'] },
  { slug: 'overlaprosette', name: 'Overlap Rosette', gradient: 'overlaprosette', colours: ['#1d0b12', '#e0405a', '#f6e3dc', '#7a1f3d'], effects: ['vignette'] },
  { slug: 'sawswirl', name: 'Sawtooth Swirl', gradient: 'sawswirl', colours: ['#1c1008', '#e8870f', '#1f5fe0', '#e9e4d8'], effects: [] },
  { slug: 'breathingorb', name: 'Breathing Orb', gradient: 'breathingorb', colours: ['#2fa8ff', '#02021a', '#4a34f0', '#ff5fb0'], effects: ['bloom', 'vignette'] },
  { slug: 'orbfield', name: 'Orb Field', gradient: 'orbfield', colours: ['#2fa8ff', '#02021a', '#4a34f0', '#ff5fb0'], effects: ['bloom'] },
  { slug: 'echostack', name: 'Echo Stack', gradient: 'echostack', colours: ['#160a2a', '#ff3d2e', '#ffb21f', '#2f6bff'], effects: ['grain'] },
  { slug: 'overlapdots', name: 'Overlap Dots', gradient: 'overlapdots', colours: ['#f4ecdc', '#e63a2a', '#f5c518', '#1f5fe0'], effects: [] },
  { slug: 'shearquad', name: 'Shear Quad', gradient: 'shearquad', colours: ['#1c1008', '#e8870f', '#1f5fe0', '#e9e4d8'], effects: ['vignette'] },
  { slug: 'fanfold', name: 'Fan Fold', gradient: 'fanfold', colours: ['#241814', '#e8553d', '#f2b134', '#2f6bb0'], effects: ['grain'] },
  { slug: 'brushbloom', name: 'Brush Bloom', gradient: 'brushbloom', colours: ['#e4d6b8', '#e8433a', '#2f6fd0', '#f2a516'], effects: ['grain'] },
  { slug: 'beadspokes', name: 'Bead Spokes', gradient: 'beadspokes', colours: ['#e4d6b8', '#e8433a', '#2f6fd0', '#f2a516'], effects: ['vignette'] },
];

export const FRESH_LOOKS_PRESETS: BuiltInPreset[] = SPECS.map(s => ({
  id: ID_PREFIX + s.slug,
  name: s.name,
  folder: FRESH_LOOKS_FOLDER,
  builtin: true as const,
  data: expandLook({
    gradientType: s.gradient,
    gradientColors: s.colours, targetColors: s.colours, baseAIColors: s.colours,
    activeEffects: s.effects, ...AUDIO,
    audioBindings: [bind(`${s.gradient}Scale`, 'sub', 1.2), bind(`${s.gradient}Speed`, 'treble', 1.4), bind('fieldContrast', 'energy', 0.8)],
  }),
}));
