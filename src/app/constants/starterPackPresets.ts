import { expandLook } from '../utils/shareLink';
import type { BuiltInPreset } from './ratPackPresets';

// The free "Starter Pack": twelve ready-made looks across the newest gradients. Written the way a share link is (only what differs
// from the defaults) and filled out with expandLook, so each loads exactly like a preset you saved. Audio is on with Auto Gain: the
// kick breathes the scale, the treble quickens the motion, the overall level lifts the contrast. They appear in their own folder
// once the pack is added, cannot be renamed or deleted, and are not saved to your account.
export const STARTER_PACK_FOLDER = 'Starter Pack';
const ID_PREFIX = 'builtin-starter-';
export const isStarterPackPreset = (id: string): boolean => id.startsWith(ID_PREFIX);

const bind = (param: string, band: 'sub' | 'mids' | 'treble' | 'energy', amount: number) => ({ id: `sp-${param}-${band}`, param, band, amount });
const AUDIO = { isAudioEnabled: true, isAudioReactive: true, autoGainEnabled: true, audioHueDrift: 0 };

interface Spec { slug: string; name: string; gradient: string; colours: string[]; effects: string[] }
export const STARTER_SPECS: Spec[] = [
  { slug: 'lightrails', name: 'Neon Reel', gradient: 'lightrails', colours: ['#07020f', '#e0338a', '#ff8f1f', '#ffe24a'], effects: ['bloom'] },
  { slug: 'prismspokes', name: 'Pop Wheel', gradient: 'prismspokes', colours: ['#07020f', '#e0338a', '#ff8f1f', '#ffe24a'], effects: ['grain'] },
  { slug: 'epicycle', name: 'Orbit Beads', gradient: 'epicycle', colours: ['#04141a', '#0f6a8a', '#23c4d8', '#e6faff'], effects: [] },
  { slug: 'phyllo', name: 'Seed Flower', gradient: 'phyllo', colours: ['#120a02', '#b8620f', '#f2b134', '#fff1c9'], effects: ['vignette'] },
  { slug: 'wirereveal', name: 'Wire Veil', gradient: 'wirereveal', colours: ['#0a0420', '#5a2fe0', '#e03fd0', '#ffd9f7'], effects: ['bloom'] },
  { slug: 'facetdrift', name: 'Facet Drift', gradient: 'facetdrift', colours: ['#02100f', '#0fa88a', '#59e0b8', '#f4ffd9'], effects: ['grain'] },
  { slug: 'capsulestack', name: 'Capsule Stack', gradient: 'capsulestack', colours: ['#241814', '#e8553d', '#f2b134', '#2f6bb0'], effects: [] },
  { slug: 'litcaps', name: 'Lit Caps', gradient: 'litcaps', colours: ['#05060f', '#2a3fa8', '#7fa8ff', '#e6f0ff'], effects: ['bloom'] },
  { slug: 'starfield', name: 'Night Drive', gradient: 'starfield', colours: ['#02021a', '#4a34f0', '#2fa8ff', '#ff5fb0'], effects: ['bloom'] },
  { slug: 'constellation', name: 'Connect', gradient: 'constellation', colours: ['#0e2a2a', '#cfe8df', '#79b8a6', '#e9f5ef'], effects: [] },
  { slug: 'hextunnel', name: 'Hex Run', gradient: 'hextunnel', colours: ['#160a2a', '#ff3d2e', '#ffb21f', '#2f6bff'], effects: ['vignette'] },
  { slug: 'beams', name: 'Searchlights', gradient: 'beams', colours: ['#1d0b12', '#e0405a', '#f6e3dc', '#7a1f3d'], effects: ['grain'] },
];

export const STARTER_PACK_PRESETS: BuiltInPreset[] = STARTER_SPECS.map(s => ({
  id: ID_PREFIX + s.slug,
  name: s.name,
  folder: STARTER_PACK_FOLDER,
  builtin: true as const,
  data: expandLook({
    gradientType: s.gradient,
    gradientColors: s.colours, targetColors: s.colours, baseAIColors: s.colours,
    activeEffects: s.effects, ...AUDIO,
    audioBindings: [bind(`${s.gradient}Scale`, 'sub', 1.2), bind(`${s.gradient}Speed`, 'treble', 1.4), bind('fieldContrast', 'energy', 0.8)],
  }),
}));
