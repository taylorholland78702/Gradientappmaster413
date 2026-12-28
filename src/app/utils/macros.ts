import { useSyncExternalStore } from 'react';

// Eight knobs that belong to the music program: the plugin lists them as parameters, so they can be drawn as curves on the song's
// timeline or put on a controller. A binding names one in its band, 'macro:1' to 'macro:8', and a macro can move any number of sliders.
// The music program keeps their values with the song; here they are only passed on. On the web they stay at 0.
export const MACRO_COUNT = 8;
export const MACRO_BANDS = Array.from({ length: MACRO_COUNT }, (_, i) => `macro:${i + 1}`);
export const isMacroBand = (band: string): boolean => band.startsWith('macro:');
export const macroIndex = (band: string): number => MACRO_BANDS.indexOf(band);
export const macroLabel = (band: string): string => `Macro ${macroIndex(band) + 1 || '?'}`;

let values: readonly number[] = new Array<number>(MACRO_COUNT).fill(0);
const listeners = new Set<() => void>();
const put = (next: readonly number[]) => { values = next; listeners.forEach(l => l()); };
const unit = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
export const getMacroValue = (band: string): number => values[macroIndex(band)] ?? 0;
export const useMacros = (): readonly number[] =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => values, () => values);

type Step = 'begin' | 'move' | 'end';
let send: (index: number, step: Step, value: number) => void = () => {};
export const onMacroMoved = (fn: typeof send): void => { send = fn; };

// A macro turned here is told to the music program as one gesture, from the first change until it has been let go, which is what
// lets it be recorded. Until a moment after that, what arrives is older than what is on screen and is left out.
const SETTLE_MS = 300;
const moving = new Map<number, number>();
const held = new Set<number>();
const settle = (i: number) => {
  window.clearTimeout(moving.get(i));
  moving.set(i, window.setTimeout(() => { if (held.has(i)) return; send(i, 'end', values[i]); moving.delete(i); }, SETTLE_MS));
};
export function turnMacro(i: number, value: number): void {
  const v = unit(value);
  if (!moving.has(i)) send(i, 'begin', v);
  put(values.map((x, n) => (n === i ? v : x)));
  send(i, 'move', v);
  settle(i);
}
/** While the pointer is down the gesture goes on, even if it is not moving. */
export function holdMacro(i: number, isDown: boolean): void {
  if (isDown) held.add(i); else held.delete(i);
  if (!isDown && moving.has(i)) settle(i);
}
/** What the music program says they are now. */
export function setMacrosFromHost(list: unknown): void {
  if (!Array.isArray(list)) return;
  const next = values.map((x, i) => (moving.has(i) ? x : unit(list[i])));
  if (next.some((v, i) => v !== values[i])) put(next);
}
