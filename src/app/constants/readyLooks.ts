import { ANALOG_PACK_PRESETS } from './analogPackPresets';
import { FRESH_LOOKS_PRESETS } from './freshLooksPresets';
import { RAT_PACK_PRESETS, type BuiltInPreset } from './ratPackPresets';
import { STARTER_PACK_PRESETS } from './starterPackPresets';

/** The looks that ship with the app, as the phone Presets panel shows them. The packs' looks are here whether or not the pack has
 *  been added: adding one is what puts its folder in the list and its loops in Shows. */
export const READY_LOOKS: { label: string; looks: BuiltInPreset[] }[] = [
  { label: 'Fresh Looks', looks: FRESH_LOOKS_PRESETS },
  { label: 'Rat Pack', looks: RAT_PACK_PRESETS },
  { label: 'Starter Pack', looks: STARTER_PACK_PRESETS },
  { label: 'Analog Pack', looks: ANALOG_PACK_PRESETS },
];

/** Where each look's picture is in src/assets/look-pictures.webp: cells of 240 x 150, left to right, top to bottom. A new picture
 *  goes at the end. */
export const LOOK_PICTURE_COLUMNS = 8;
export const LOOK_PICTURE_ORDER: string[] = [
  'fresh-warpgrid', 'fresh-petaltiles', 'fresh-tullecurtain', 'fresh-crossstitch',
  'fresh-splitrings', 'fresh-halfmoons', 'fresh-overlaprosette', 'fresh-sawswirl',
  'fresh-breathingorb', 'fresh-orbfield', 'fresh-echostack', 'fresh-overlapdots',
  'fresh-shearquad', 'fresh-fanfold', 'fresh-brushbloom', 'fresh-beadspokes',
  'ratpack-marquee-stars', 'ratpack-diamond-lounge', 'ratpack-red-curtain', 'ratpack-golden-sunburst',
  'ratpack-mad-men', 'ratpack-vegas-neon', 'ratpack-smoky-lounge', 'ratpack-atomic-starburst',
  'starter-lightrails', 'starter-prismspokes', 'starter-epicycle', 'starter-phyllo',
  'starter-wirereveal', 'starter-facetdrift', 'starter-capsulestack', 'starter-litcaps',
  'starter-starfield', 'starter-constellation', 'starter-hextunnel', 'starter-beams',
  'analog-tapewarmth', 'analog-tunnelvision', 'analog-badreception', 'analog-worntape',
  'analog-phoneofftube', 'analog-huntinglens', 'analog-dimroom', 'analog-cheapphone',
  'analog-cathodedusk', 'analog-blownout', 'analog-latebroadcast', 'analog-reeltoreel',
].map(id => `builtin-${id}`);

/** What makes a look that look, whatever its sliders are at. */
export const lookSignature = (look: Record<string, unknown>) =>
  JSON.stringify([look.gradientType, [...(Array.isArray(look.activeEffects) ? look.activeEffects : [])].sort(), look.targetColors ?? look.gradientColors]);
const BY_SIGNATURE = new Map(READY_LOOKS.flatMap(g => g.looks).map(l => [lookSignature(l.data), l.id]));

/** The ready-made look that is on screen: the same gradient, effects and colours, whatever its sliders have been moved to. */
export const readyLookOnScreen = (current: unknown): string | undefined =>
  current && typeof current === 'object' ? BY_SIGNATURE.get(lookSignature(current as Record<string, unknown>)) : undefined;
