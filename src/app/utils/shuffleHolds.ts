import { useSyncExternalStore } from 'react';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { EFFECT_MOD_CATEGORY } from '../constants/effectRegistry';
import { GLOBAL_CATEGORIES } from '../constants/gradientModCategories';
import { SHARE_AUDIO_ONLY, SHARE_NEVER, SHARE_OWNED_BY, isClock } from '../constants/shareRelevance';

// "Keep while shuffling": parts of the look that Shuffle leaves as they are. Shuffle still rolls a whole look; the kept parts are then
// put back from the look you had. They last until the page closes, so a forgotten one can't make Shuffle feel broken next week.
export type LookPart = 'colors' | 'gradient' | 'effects' | 'speed';
export const LOOK_PARTS: { id: LookPart; label: string; title: string }[] = [
  { id: 'colors', label: 'Colors', title: 'Keep the palette. Auto color waits, and effects that would recolor it are left out' },
  { id: 'gradient', label: 'Gradient', title: 'Keep the gradient, its shape and its angle' },
  { id: 'effects', label: 'Effects', title: 'Keep the effects and their settings' },
  { id: 'speed', label: 'Speed', title: 'Keep how fast it plays' },
];
export type Holds = ReadonlySet<LookPart>;

let holds: Holds = new Set();
const listeners = new Set<() => void>();
export const getHolds = (): Holds => holds;
export function setHold(part: LookPart, on: boolean): void {
  const next = new Set(holds);
  if (on) next.add(part); else next.delete(part);
  // With everything kept there would be nothing left to shuffle.
  if (next.size === LOOK_PARTS.length) return;
  holds = next;
  listeners.forEach(l => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useHolds = (): Holds => useSyncExternalStore(subscribe, getHolds, getHolds);
/** "Colors and Effects", or '' when nothing is kept. */
export const holdsLabel = (h: Holds): string => LOOK_PARTS.filter(p => h.has(p.id)).map(p => p.label).join(', ').replace(/, ([^,]*)$/, ' and $1');

const COLOR_KEYS = new Set(['gradientColors', 'targetColors', 'baseAIColors', 'submittedAIPrompt', 'paletteMode', 'paletteStops', 'paletteBias', 'paletteSharp']);
const EFFECT_KEYS = new Set(['activeEffects', 'invertAmount', 'blendEffects', 'resolutionMultiplier']);
const EFFECT_CATEGORIES = new Set(Object.values(EFFECT_MOD_CATEGORY).flat());
const CATEGORY = new Map(MODULATABLE_PARAMS.map(p => [p.key, p.category]));
// The Grid effect draws with the Grid gradient's rows and columns, so those belong to both.
const SHARED_CATEGORIES = new Set(['Grid']);

/** Which part(s) of a look a saved setting belongs to. Sound settings, clocks and leftovers belong to none. */
export function partsOf(key: string): LookPart[] {
  if (SHARE_NEVER.has(key) || isClock(key) || SHARE_AUDIO_ONLY.has(key) || key === 'audioBindings' || key === 'isAudioEnabled' || key === 'canvasAspect' || key === 'hasFullScale' || key === 'layers' || key.startsWith('depthLayer')) return [];
  if (COLOR_KEYS.has(key)) return ['colors'];
  if (EFFECT_KEYS.has(key)) return ['effects'];
  const category = CATEGORY.get(key);
  if (category) {
    if ((GLOBAL_CATEGORIES as readonly string[]).includes(category)) return ['colors'];
    if (SHARED_CATEGORIES.has(category)) return ['gradient', 'effects'];
    return [EFFECT_CATEGORIES.has(category) ? 'effects' : 'gradient'];
  }
  const owner = SHARE_OWNED_BY[key];
  if (owner) return [...(owner.gradients ? ['gradient' as const] : []), ...(owner.effects ? ['effects' as const] : [])];
  return ['gradient'];
}

/** Effects that give the picture colors of their own. They would undo "keep my colors", so a shuffle that keeps the colors drops them. */
export const RECOLORING_EFFECTS: readonly string[] = ['backdrop', 'duotone', 'film', 'gesso', 'heat-halo', 'invert', 'shift', 'thin-film'];

type Look = Record<string, unknown>;
/** The rolled look with the kept parts of `before` put back. */
export function keepParts<T extends object>(before: T, rolled: T, h: Holds): T {
  if (h.size === 0) return rolled;
  const from = before as Look, out: Look = { ...(rolled as Look) };
  for (const key of new Set([...Object.keys(from), ...Object.keys(out)])) if (partsOf(key).some(p => h.has(p))) out[key] = from[key];
  if (h.has('colors') && !h.has('effects') && Array.isArray(out.activeEffects)) out.activeEffects = out.activeEffects.filter(e => !RECOLORING_EFFECTS.includes(e as string));
  // A sound reaction stays with the setting it drives.
  const bindings = (v: unknown) => (Array.isArray(v) ? v as { param?: string }[] : []);
  const kept = (b: { param?: string }) => !!b.param && partsOf(targetKey(b.param)).some(p => h.has(p));
  if ('audioBindings' in out) out.audioBindings = [...bindings(from.audioBindings).filter(kept), ...bindings(out.audioBindings).filter(b => !kept(b))];
  return out as T;
}
// How the palette is laid over a gradient. It is kept with the colors, but its controls are in the Gradient panel.
const PALETTE_MAPPING = new Set(['paletteMode', 'fieldContrast', 'paletteBands']);
/** Whether shuffling `part` on its own changes this setting. */
function isShuffledWith(part: LookPart, key: string, before: Look, h: Holds): boolean {
  if (part === 'gradient' && PALETTE_MAPPING.has(key)) return !h.has('colors');
  const parts = partsOf(key);
  if (!parts.includes(part)) return false;
  // A setting two parts share stays put while the other part is using it.
  return parts.length === 1 || (part === 'gradient' ? !(before.activeEffects as string[] | undefined)?.includes('grid-effect') : before.gradientType !== 'grid');
}
/** A shuffle of one part: the look you had, with that part alone from the roll. Sound and layers are left as they were. */
export function onlyPart<T extends object>(before: T, rolled: T, part: LookPart, h: Holds = new Set()): T {
  const from = rolled as Look, out: Look = { ...(before as Look) };
  for (const key of Object.keys(from)) {
    if (isClock(key) || isShuffledWith(part, key, before as Look, h)) out[key] = from[key]; // clocks run on
  }
  if (part === 'effects' && h.has('colors') && Array.isArray(out.activeEffects)) out.activeEffects = out.activeEffects.filter(e => !RECOLORING_EFFECTS.includes(e as string));
  return out as T;
}
/** Whether shuffling one part changed what you would notice first: which gradient it is, or which effects are on. */
export function isSamePart(before: object, now: object, part: LookPart): boolean {
  const a = before as Look, b = now as Look;
  if (part === 'gradient') return a.gradientType === b.gradientType;
  const on = (l: Look) => [...(l.activeEffects as string[] | undefined ?? [])].sort().join();
  return part === 'effects' && (on(b) === '' || on(a) === on(b));
}
const TARGETS = new Map(MODULATABLE_PARAMS.filter(p => p.target).map(p => [p.key, p.target!]));
const targetKey = (param: string) => TARGETS.get(param) ?? param;
