/** How far to scroll a list so a button that was just tapped stays under the finger after something above it changed
 *  height, while never leaving it hidden behind what is pinned above (limitTop) or past the bottom edge (limitBottom). */
export function keepInViewShift(p: { prevTop: number; top: number; height: number; limitTop: number; limitBottom: number }): number {
  const wanted = Math.max(p.limitTop, Math.min(p.prevTop, p.limitBottom - p.height));
  return p.top - wanted;
}
