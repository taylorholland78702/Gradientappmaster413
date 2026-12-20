import { STARTER_PACK_FOLDER, STARTER_PACK_PRESETS } from './starterPackPresets';
import { ANALOG_PACK_FOLDER, ANALOG_PACK_PRESETS } from './analogPackPresets';

// Packs: bundles of looks and loops. A look is a preset; a loop is a saved show that plays looks in turn. The free Starter Pack ships
// inside the app and is added with one tap. The Studio Pack is listed so people can see what is planned, but it carries no content
// and cannot be bought yet: there is no checkout wired up, so its button is off.
export interface PackLoop { name: string; hold: number; order: 'order' | 'shuffle'; slugs: string[] }
export interface Pack {
  id: string; name: string; blurb: string;
  price: 'free' | 'soon';
  looks: number; loops: number;
  // Free packs only: what is added.
  folder?: string; loopDefs?: PackLoop[];
  contents?: string[];
}

const SLOWS = STARTER_PACK_PRESETS.map(p => p.id.replace('builtin-starter-', ''));
export const STARTER_LOOPS: PackLoop[] = [
  { name: 'Starter: Slow Drift', hold: 30, order: 'order', slugs: SLOWS },
  { name: 'Starter: Quick Cuts', hold: 4, order: 'shuffle', slugs: SLOWS.slice(0, 8) },
];

const ANALOG_SLUGS = ANALOG_PACK_PRESETS.map(p => p.id.replace('builtin-analog-', ''));
export const ANALOG_LOOPS: PackLoop[] = [
  { name: 'Analog: Slow Tape', hold: 30, order: 'order', slugs: ANALOG_SLUGS },
  { name: 'Analog: Bad Signal', hold: 5, order: 'shuffle', slugs: ['badreception', 'worntape', 'latebroadcast', 'phoneofftube', 'cheapphone', 'tunnelvision', 'blownout', 'huntinglens'] },
];
/** Folder names of the packs that ship inside the app (their looks cannot be renamed or deleted). */
export const PACK_FOLDERS: readonly string[] = [STARTER_PACK_FOLDER, ANALOG_PACK_FOLDER];

export const PACKS: Pack[] = [
  { id: 'starter', name: 'Starter Pack', blurb: 'Twelve looks across the newest gradients, and two loops that play them.', price: 'free', looks: 12, loops: 2, folder: STARTER_PACK_FOLDER, loopDefs: STARTER_LOOPS },
  { id: 'analog', name: 'Analog Pack', blurb: 'Twelve worn, filmed-off-a-screen looks built on Pedal, Signal Loss, Filmed Screen and Focus Hunt, and two loops that play them.', price: 'free', looks: 12, loops: 2, folder: ANALOG_PACK_FOLDER, loopDefs: ANALOG_LOOPS },
  { id: 'studio', name: 'Studio Pack', blurb: 'A larger set of looks tuned for live sound, with longer loops for sets. Not on sale yet.', price: 'soon', looks: 24, loops: 6, contents: ['Looks tuned for bass-heavy, vocal and ambient sets', 'Six loops from 10 minutes to an hour', 'Updates as new gradients arrive'] },
];
export const getPack = (id: string): Pack | undefined => PACKS.find(p => p.id === id);
