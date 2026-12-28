import type { LookPart } from '../utils/shuffleHolds';

/** The parts of a look, in the order Look lists them, and which lock each has. */
export type LookRow = 'gradients' | 'color' | 'effects' | 'layers';
export const LOOK_ROWS: { id: LookRow; label: string; part?: LookPart }[] = [
  { id: 'gradients', label: 'Gradient', part: 'gradient' },
  { id: 'color', label: 'Color', part: 'colors' },
  { id: 'effects', label: 'Effects', part: 'effects' },
  { id: 'layers', label: 'Layers' },
];
export const isLookRow = (tab: string | null): tab is LookRow => LOOK_ROWS.some(r => r.id === tab);
