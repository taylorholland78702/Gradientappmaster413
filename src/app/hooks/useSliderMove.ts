import { useEffect, useRef } from 'react';
import { fillSlider } from './useSliderFill';
import { lastMove } from '../utils/modSources';
import type { AudioBinding } from './state/useAudioBindingsState';
import { MOVE_MAX_SEC, moveClock, moveValue, parseMove, recordMove, type SliderMove } from '../utils/sliderMoves';

/**
 * The recording and playing side of one slider. While `armed`, holding the slider records what it does; letting go hands the movement to
 * `onRecorded` (null when it hardly moved). While `playing` is set, the slider and its number follow the movement on screen.
 */
export function useSliderMove({ armed, playing, value, whole, show, onStart, onRecorded }: {
  armed: boolean;
  playing: AudioBinding | undefined;
  /** The setting's real value. */
  value: number;
  whole: boolean;
  /** Real value to what the slider shows. */
  show: (value: number) => number;
  onStart: () => void;
  onRecorded: (move: SliderMove | null) => void;
}) {
  const range = useRef<HTMLInputElement>(null), number = useRef<HTMLInputElement>(null);
  const samples = useRef<{ t: number; v: number }[] | null>(null);
  const stop = useRef<((keep: boolean) => void) | null>(null);
  const held = useRef(false);
  const now = useRef({ value, show, whole, onRecorded });
  now.current = { value, show, whole, onRecorded };

  const begin = () => {
    if (!armed || samples.current) return;
    const from = performance.now() / 1000;
    samples.current = [{ t: 0, v: now.current.value }];
    onStart();
    const end = (keep: boolean) => {
      window.clearTimeout(limit);
      for (const [name, f] of [['pointerup', done], ['touchend', done], ['touchcancel', drop]] as const) window.removeEventListener(name, f);
      const taken = samples.current ?? [];
      samples.current = null; stop.current = null;
      if (keep) now.current.onRecorded(recordMove(taken, performance.now() / 1000 - from, now.current.whole, moveClock()));
    };
    const done = () => end(true), drop = () => end(false);
    const limit = window.setTimeout(done, MOVE_MAX_SEC * 1000);
    window.addEventListener('pointerup', done); window.addEventListener('touchend', done); window.addEventListener('touchcancel', drop);
    stop.current = end;
    began.current = from;
  };
  const began = useRef(0);
  const add = (v: number) => { samples.current?.push({ t: performance.now() / 1000 - began.current, v }); };
  useEffect(() => () => stop.current?.(false), []);

  // What the slider shows while it plays, so drawing the panel again does not put it back at its resting place.
  const shown = useRef<number | null>(null);
  const band = playing?.band, amount = playing?.amount ?? 1;
  useEffect(() => {
    const move = band ? parseMove(band) : null;
    if (!move) return;
    let raf = 0, last = 0;
    const put = (v: number) => { const text = String(now.current.show(v)); for (const el of [range.current, number.current]) if (el && document.activeElement !== number.current && el.value !== text) el.value = text; if (range.current) fillSlider(range.current); };
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (held.current || t - last < 50) return;
      last = t;
      const own = now.current.value;
      shown.current = own + (moveValue(move, lastMove.clock) - own) * amount;
      put(shown.current);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); held.current = false; shown.current = null; put(now.current.value); };
  }, [band, amount]);

  /** For the slider while it plays: it stands still under the finger. */
  const hold = () => {
    held.current = true;
    const free = () => { held.current = false; window.removeEventListener('pointerup', free); window.removeEventListener('touchend', free); };
    window.addEventListener('pointerup', free); window.addEventListener('touchend', free);
  };
  return { range, number, begin, add, hold, shown: () => (playing && shown.current !== null ? show(shown.current) : null) };
}
