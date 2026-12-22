/** How far to scroll a list so a button that was just tapped stays under the finger after something above it changed
 *  height, while never leaving it hidden behind what is pinned above (limitTop) or past the bottom edge (limitBottom). */
export function keepInViewShift(p: { prevTop: number; top: number; height: number; limitTop: number; limitBottom: number }): number {
  const wanted = Math.max(p.limitTop, Math.min(p.prevTop, p.limitBottom - p.height));
  return p.top - wanted;
}

export interface ListTap { button: HTMLElement; top: number }
export const listTap = (button: HTMLElement): ListTap => ({ button, top: button.getBoundingClientRect().top });

/** Phones: after a tap in the list changed the settings pinned above it (`slot`), scroll the panel so the tapped button is
 *  still under the finger. */
export function keepTapInView(tap: ListTap, slot: HTMLElement | null | undefined) {
  const drawer = slot?.closest<HTMLElement>('[role="dialog"]');
  if (!slot || !drawer) return;
  const box = tap.button.getBoundingClientRect();
  const pinned = slot.getBoundingClientRect();
  // Sideways the settings are beside the list, so they hide none of it.
  const isBeside = pinned.right <= box.left + 1;
  drawer.scrollTop += keepInViewShift({
    prevTop: tap.top, top: box.top, height: box.height,
    limitTop: isBeside ? pinned.top : pinned.bottom, limitBottom: drawer.getBoundingClientRect().bottom,
  });
}
