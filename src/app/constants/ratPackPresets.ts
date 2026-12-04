import { expandLook } from '../utils/shareLink';

// "Rat Pack": a built-in folder of presets for a swing / crooner / Vegas lounge night. They are written the way a share link is
// (only what differs from the defaults, colours as hex) and filled out with expandLook, so they load exactly like a preset you saved.
// Every one has audio on with Auto Gain and a few audio bindings. The bindings sit on the mids (where a singing voice lives) and the
// treble (breath, sibilance and the top of a note), not the bass, so a backing track's kick drum doesn't drive the picture.
// They show in their own folder in the Presets panel, cannot be renamed or deleted, and are not saved to your account; to make your own
// version, load one, change it, and save it as a new preset.
export const RAT_PACK_FOLDER = 'Rat Pack';
const ID_PREFIX = 'builtin-ratpack-';
export const isBuiltInPreset = (id: string): boolean => id.startsWith(ID_PREFIX);

type Band = 'sub' | 'mids' | 'treble' | 'energy';
const bind = (param: string, band: Band, amount: number) => ({ id: `rp-${param}-${band}`, param, band, amount });
// audioHueDrift 0: the app slowly turns a palette through the hues while sound plays; these palettes are the look, so they stay put.
const AUDIO = { isAudioEnabled: true, isAudioReactive: true, autoGainEnabled: true, audioHueDrift: 0 };
// The gradient's colours, plus the same list as the colours it eases toward, so nothing drifts away from the palette.
const palette = (hexes: string[]) => ({ gradientColors: hexes, targetColors: hexes, baseAIColors: hexes });

interface Spec { slug: string; name: string; look: Record<string, unknown> }

const SPECS: Spec[] = [
  { slug: 'marquee-stars', name: 'Marquee Stars', look: {
    gradientType: 'starfield', ...palette(['#04081c', '#0a1646', '#b8892e', '#fff1c9']),
    activeEffects: ['bloom'], bloomIntensity: 0.5, ...AUDIO,
    audioBindings: [bind('starfieldScale', 'mids', 1.5), bind('bloomIntensity', 'mids', 1.2), bind('starfieldSpeed', 'treble', 1.6)],
  } },
  { slug: 'diamond-lounge', name: 'Diamond Lounge', look: {
    gradientType: 'shapes', ...palette(['#0d0306', '#7a1226', '#d98a2b', '#ffe9b8']),
    shapesSides: 4, shapesCount: 7, activeEffects: ['vignette'], ...AUDIO,
    audioBindings: [bind('concentricRingWidth', 'mids', 130), bind('shapesSpeed', 'treble', 1.4)],
  } },
  { slug: 'red-curtain', name: 'Red Curtain', look: {
    gradientType: 'curtains', ...palette(['#0b0204', '#6b0f1a', '#b3202e', '#d9a441']),
    activeEffects: ['vignette'], ...AUDIO,
    audioBindings: [bind('curtainsScale', 'mids', 1.3), bind('fieldContrast', 'mids', 0.9)],
  } },
  { slug: 'golden-sunburst', name: 'Golden Sunburst', look: {
    gradientType: 'rays', ...palette(['#050403', '#2a1a0c', '#f0b45a', '#fff3d6']),
    activeEffects: ['vignette'], ...AUDIO,
    audioBindings: [bind('raysScale', 'mids', 1.1), bind('fieldContrast', 'energy', 1)],
  } },
  { slug: 'mad-men', name: 'Mad Men', look: {
    gradientType: 'colorblocks', ...palette(['#e8dcc0', '#d49a1c', '#c4552b', '#1f6f78', '#2b2a28']),
    activeEffects: ['grain'], ...AUDIO,
    audioBindings: [bind('colorblocksScale', 'mids', 1.1), bind('colorblocksSpeed', 'treble', 1.5)],
  } },
  { slug: 'vegas-neon', name: 'Vegas Neon', look: {
    gradientType: 'bokehhex', ...palette(['#12040f', '#c2185b', '#ffb300', '#fff1b8']),
    activeEffects: ['bloom'], ...AUDIO,
    audioBindings: [bind('bokehScale', 'mids', 1.3), bind('fieldContrast', 'treble', 0.5)],
  } },
  { slug: 'smoky-lounge', name: 'Smoky Lounge', look: {
    gradientType: 'smoke', ...palette(['#060302', '#1d0f06', '#6b3b17', '#d79a52']),
    paletteBias: 0.3, fieldSpeed: 0.5, activeEffects: ['grain', 'vignette'], ...AUDIO,
    audioBindings: [bind('smokeScale', 'mids', 0.9), bind('smokeSpeed', 'treble', 1.5)],
  } },
  { slug: 'atomic-starburst', name: 'Atomic Starburst', look: {
    gradientType: 'urchin', ...palette(['#0e5560', '#1a8a8a', '#f2c14e', '#fff3c4', '#e2542d']),
    fieldScale: 1.7, activeEffects: [], ...AUDIO,
    audioBindings: [bind('urchinScale', 'mids', 1.3), bind('fieldContrast', 'treble', 0.8)],
  } },
];

export interface BuiltInPreset { id: string; name: string; data: Record<string, unknown>; folder: string; builtin: true }

export const RAT_PACK_PRESETS: BuiltInPreset[] = SPECS.map(s => ({
  id: ID_PREFIX + s.slug,
  name: s.name,
  folder: RAT_PACK_FOLDER,
  builtin: true as const,
  data: expandLook(s.look),
}));
