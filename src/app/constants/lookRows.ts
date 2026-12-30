import type { LookPart } from '../utils/shuffleHolds';

/** The parts of a look, in the order Look lists them, and which lock each has. */
export type LookRow = 'gradients' | 'color' | 'effects' | 'layers';
/** What the panel can show: Look, the page of one of its parts, Audio, Presets, or the list of everything the app does. */
export type TabId = 'look' | LookRow | 'audio' | 'presets' | 'features';

export const LOOK_ROWS: { id: LookRow; label: string; part?: LookPart }[] = [
  { id: 'gradients', label: 'Gradient', part: 'gradient' },
  { id: 'effects', label: 'Effects', part: 'effects' },
  { id: 'color', label: 'Color', part: 'colors' },
  { id: 'layers', label: 'Layers' },
];
export const isLookRow = (tab: string | null): tab is LookRow => LOOK_ROWS.some(r => r.id === tab);
/** Look, or a page inside it: the Look button is lit for all of them. */
export const isInLook = (tab: string | null): boolean => tab === 'look' || isLookRow(tab);
