/** The phone panel's three resting heights, in px. */
export type SheetSize = 'peek' | 'half' | 'full';
export type SheetHeights = Record<SheetSize, number>;
export const SHEET_ORDER: readonly SheetSize[] = ['peek', 'half', 'full'];
/** The title bar that is dragged, the bottom bar under the panel, and the strip of artwork a full panel leaves. */
export const SHEET_HEADER = 44;
const BAR = 52;
const ARTWORK_STRIP = 52;

/** `viewport` is the visible height; the insets are the notch and the home indicator. */
export function sheetHeights(viewport: number, insetTop = 0, insetBottom = 0): SheetHeights {
  const full = Math.max(120, Math.floor(viewport - BAR - ARTWORK_STRIP - insetTop - insetBottom));
  const half = Math.min(full, Math.floor(viewport * 0.55));
  // The title and about three rows of controls; less on a phone held sideways.
  const peek = Math.min(half, 196, Math.floor(viewport * 0.45));
  return { peek, half, full };
}

/** px per ms above which letting go counts as a flick. */
const FLICK = 0.35;

/** Where a dragged panel comes to rest. A flick goes to the next size that way (down from the smallest closes it);
 *  otherwise it is the nearest size, or closed when pulled well below the smallest. `velocity` is positive upward. */
export function settleSheet(height: number, velocity: number, sizes: SheetHeights): SheetSize | 'closed' {
  if (velocity > FLICK) return SHEET_ORDER.find(s => sizes[s] > height) ?? 'full';
  if (velocity < -FLICK) return [...SHEET_ORDER].reverse().find(s => sizes[s] < height) ?? 'closed';
  if (height < sizes.peek * 0.6) return 'closed';
  return SHEET_ORDER.reduce((best, s) => (Math.abs(sizes[s] - height) < Math.abs(sizes[best] - height) ? s : best), 'peek' as SheetSize);
}

/** A tap on the handle: one size up, and from the top back to half. */
export const nextSheetSize = (size: SheetSize): SheetSize => (size === 'peek' ? 'half' : size === 'half' ? 'full' : 'half');
