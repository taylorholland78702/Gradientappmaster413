import { resolveModulationKey } from '../constants/modulatableParams';

// Where every setting starts, taken from the first picture the app draws, before a look, a shuffle or a link has changed anything.
// A slider goes back here on a double-click and marks the place on its track.
let first: Readonly<Record<string, unknown>> | null = null;
export function noteRestingValues(settings: object): void { first ??= { ...settings }; }
export function restingValue(param: string | null): number | undefined {
  const v = param && first ? first[resolveModulationKey(param)] : undefined;
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/** Two quick taps in one place. Counted by hand because a slider on a touch screen sends no click. */
export function createDoubleTap(within = 350, apart = 14): (x: number, y: number, now: number) => boolean {
  let last = { x: 0, y: 0, at: -Infinity };
  return (x, y, now) => {
    const second = now - last.at <= within && Math.hypot(x - last.x, y - last.y) <= apart;
    last = second ? { x: 0, y: 0, at: -Infinity } : { x, y, at: now };
    return second;
  };
}
