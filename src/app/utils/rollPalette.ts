/** How many colors Shuffle Colors cuts a palette to. Two rarely shows a palette, so that is left to choosing by hand. */
export const rollColorCount = (random = Math.random): number => 3 + Math.floor(random() * 4);
/** Where the colors sit, 0 to 1: evenly about half the time, else each one between the ends nudged up to a third of a gap. */
export function rollStops(n: number, random = Math.random): number[] | null {
  if (random() < 0.5) return null;
  return Array.from({ length: n }, (_, i) => (i === 0 ? 0 : i === n - 1 ? 1 : Math.round(((i + (random() - 0.5) * 0.66) / (n - 1)) * 100) / 100));
}
