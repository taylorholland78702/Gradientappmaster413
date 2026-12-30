import { heldByHand, listenLive, takeByHand, useIsListening } from '../utils/listen/listenState';
import { resolveModulationKey } from '../constants/modulatableParams';
import type { DialId } from '../utils/dials';
import { isMoveBand } from '../utils/sliderMoves';
import { fillSlider } from '../hooks/useSliderFill';
import { useSliderMove } from '../hooks/useSliderMove';
import { useContext, useEffect, useRef, type ReactNode } from 'react';
import { Equalizer } from '@phosphor-icons/react';
import { useLearn, ModCategoryCtx, bindingColor, bindingLabel } from './LearnContext';
import { firstReaction } from '../utils/firstReaction';
import { boundNow } from '../utils/modSources';
import { createDoubleTap, restingValue } from '../utils/restingValues';
import { IS_PLUGIN } from '../utils/pluginHost';
import { resolveParam } from '../utils/modResolve';
import { percentRange, toPercent, fromPercent } from '../utils/sliderScale';

// One slider row for every panel: a fixed label column, a flexible track and a fixed value box, so
// tracks start at the same x and end at the same x whichever tab the row is in.
// A slider that moves in fractions shows 0-100 (see utils/sliderScale.ts); the value it reads and writes keeps its real units.
// Sizes: label 4.75rem (a long label wraps to two lines), value 3rem. Mobile sizing comes from .wav-mobile rules in index.css.
export function SliderRow({ label, name: nameProp, title, param: paramProp, value, onChange, onNumberChange, min, max, step, convert, rest: restProp, live, children }: {
  label: ReactNode;
  /** What it is called, when the label is more than words. */
  name?: string;
  title?: string;
  // The audio setting this slider drives, when its label cannot say so (the styled gradients' two shape sliders).
  param?: string;
  value: number;
  onChange: (value: number) => void;
  // For rows whose typed value is handled differently from a drag (clamped, or falling back to a default).
  onNumberChange?: (value: number) => void;
  // For a slider whose places are not the setting's own values: how to get from one to the other.
  convert?: { toReal: (shown: number) => number; fromReal: (value: number) => number };
  // Where a double-click puts it, for a row that is not one of the picture's settings (those are known already).
  rest?: number;
  /** Where Listen keeps this slider when it isn't one of the settings a sound can drive: Speed, and the simple sliders. */
  live?: string;
  // Extra control that sits after the value box (Duotone's randomise button).
  children?: ReactNode;
  min?: number | string;
  max?: number | string;
  step?: number | string;
}) {
  const pct = percentRange(min, max, step);
  const shown = pct ? toPercent(value, pct) : value;
  const bounds = pct ? { min: 0, max: 100, step: 1 } : { min, max, step };
  const fromShown = (n: number) => (pct ? fromPercent(n, pct) : n);
  // What moves this slider besides a hand (see ReactionPanel).
  const learn = useLearn();
  const categories = useContext(ModCategoryCtx);
  const param = learn ? (paramProp ?? resolveParam(label, categories)) : null;
  const bound = param && learn ? learn.bindings.filter(b => b.param === param) : [];
  const said = nameProp ?? (typeof label === 'string' ? label.replace(/:$/, '') : undefined), name = said ?? 'This control';
  // Recording a move: hold the slider, move it, let go. A slider that repeats a move stops when it is moved by hand.
  const recording = !!learn?.recording;
  const playing = bound.find(b => isMoveBand(b.band));
  const real = (v: number) => (convert ? convert.toReal(v) : v);
  const move = useSliderMove({
    armed: recording && !!param, playing, value: real(value), whole: Number.isInteger(Number(step ?? 1)),
    show: (v) => { const own = convert ? convert.fromReal(v) : v; return pct ? toPercent(own, pct) : Number(own.toFixed(2)); },
    onStart: () => learn?.setNotice('Recording. Let go to finish'),
    onRecorded: (m) => {
      if (!m) { learn?.setNotice('Hold the slider and move it, then let go'); return; }
      learn!.addMove(param!, m);
      learn!.setNotice(`${name} now repeats your move. Move it again to stop`);
    },
  });
  // While Listen has it, the handle goes where Listen does.
  const isListenOn = useIsListening(), liveKey = live ?? (param ? resolveModulationKey(param) : null);
  const liveNow = () => { const v = liveKey && !heldByHand.has(liveKey) ? listenLive.values[liveKey] ?? listenLive.dials[liveKey as DialId] : undefined; return v === undefined || !listenLive.on ? null : v; };
  const asShown = (v: number) => { const own = convert ? convert.fromReal(v) : v; return pct ? toPercent(own, pct) : Number(own.toFixed(2)); };
  const own = useRef({ liveNow, asShown });
  own.current = { liveNow, asShown };
  useEffect(() => {
    if (!isListenOn || !liveKey) return;
    let raf = 0, last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const v = own.current.liveNow(), el = move.range.current;
      if (v === null || t - last < 50 || !el || el.matches(':active') || document.activeElement === move.number.current) return;
      last = t;
      const text = String(own.current.asShown(v));
      for (const input of [el, move.number.current]) if (input && input.value !== text) input.value = text;
      fillSlider(el);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isListenOn, liveKey]);
  const liveAt = isListenOn ? liveNow() : null;
  const showing = move.shown() ?? (liveAt === null ? shown : asShown(liveAt));
  const change = (v: number, set: (v: number) => void) => {
    if (recording) move.add(real(v));
    else if (playing) learn!.stopMove(param!);
    takeByHand(liveKey);
    set(v);
  };
  // Double-click or double-tap the track or the name: back to where the setting starts. A small mark shows the place.
  const start = restingValue(param), rest = restProp ?? (start === undefined ? undefined : convert ? convert.fromReal(start) : start);
  const lo = Number(min ?? 0), hi = Number(max ?? 100);
  const restAt = rest === undefined || rest < lo || rest > hi || hi <= lo ? null : (rest - lo) / (hi - lo);
  const moved = restAt !== null && Math.abs(value - rest!) > (hi - lo) / 200;
  // Counted as it goes down and answered as it lifts, when the slider has already jumped to the finger. (A touched slider sends no click.)
  const isSecondTap = useRef(createDoubleTap()), again = useRef(false);
  const tap = restAt === null || recording ? {} : {
    onPointerDown: (e: React.PointerEvent) => { again.current = isSecondTap.current(e.clientX, e.clientY, e.timeStamp); },
    onPointerUp: () => { if (again.current) { again.current = false; change(rest!, onChange); } },
  };
  // While a move is being recorded, holding the slider starts it; one that can't be recorded says so.
  const onRecordTap = (e: React.SyntheticEvent) => {
    if (param) { if ((e.target as HTMLInputElement).type === 'range') move.begin(); return; }
    e.preventDefault(); e.stopPropagation();
    learn!.setNotice(`${name} can't be recorded`);
  };
  // Sliders in a gradient's or an effect's panel keep a place for the button, so their tracks line up when one has none.
  const reacts = !!learn && categories.length > 0;
  const row = useRef<HTMLDivElement>(null);
  const openReaction = () => {
    if (learn!.open?.param === param) { learn!.setOpen(null); return; }
    if (!bound.length) learn!.setAll(prev => [...prev, firstReaction(param!)]);
    learn!.setOpen({ param: param!, name, row: row.current?.getBoundingClientRect() });
  };
  // The dot on the track: where whatever moves the slider has it right now.
  const dot = useRef<HTMLSpanElement>(null);
  const follows = bound.length > 0 && !playing;
  const placeOf = useRef<(v: number) => number>(() => 0);
  placeOf.current = (v) => { const own = convert ? convert.fromReal(v) : v; return (own - Number(min)) / (Number(max) - Number(min)); };
  useEffect(() => {
    if (!follows || !param) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const at = boundNow[param];
      if (dot.current && typeof at === 'number') { dot.current.style.left = `${Math.min(1, Math.max(0, placeOf.current(at))) * 100}%`; dot.current.style.opacity = '1'; }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [follows, param]);
  return (
    <div
      ref={row}
      onPointerDownCapture={recording ? onRecordTap : playing ? move.hold : undefined}
      onClickCapture={recording && !param ? (e) => { e.preventDefault(); e.stopPropagation(); } : undefined}
      data-slider-row
      data-param={learn ? param ?? '' : undefined}
      className={`grid items-center gap-1 ${recording ? `cursor-pointer ${param ? 'outline outline-1 outline-[#f87171]' : 'opacity-50'}` : ''}`}
      style={{ gridTemplateColumns: `4.75rem minmax(0,1fr) 3rem${reacts ? ' 1.25rem' : ''}${children ? ' auto' : ''}` }} title={title ?? (restAt !== null ? 'Double-click to reset' : undefined)}>
      <label {...tap} className={`text-[10px] leading-[1.15] select-none ${moved ? 'text-white' : 'text-wav-text-2'}`}>
        {label}
      </label>
      <div className="relative flex items-center min-w-0" {...tap}>
        {restAt !== null && <span aria-hidden="true" className="wav-rest-track"><span style={{ left: `${restAt * 100}%` }} /></span>}
        <input
          ref={move.range}
          type="range" min={bounds.min} max={bounds.max} step={bounds.step} value={showing}
          onChange={(e) => change(fromShown(Number(e.target.value)), onChange)}
          aria-label={said}
          className="w-full min-w-0"
        />
        {follows && <span className="wav-live-track"><span ref={dot} style={{ background: bindingColor(bound[0].band), opacity: 0 }} /></span>}
      </div>
      <input
        ref={move.number}
        type="number" min={bounds.min} max={bounds.max} step={bounds.step} value={showing}
        title={pct ? `Actual value ${Number(value.toFixed(4))}` : undefined}
        aria-label={said ? `${said} value` : undefined}
        onChange={(e) => change(fromShown(Number(e.target.value)), onNumberChange ?? onChange)}
        className={`wav-slider-value text-[10px] w-full min-w-0 text-right tabular-nums px-1 ${moved ? 'text-white' : 'text-wav-text-2'}`}
      />
      {reacts && (param ? (
        <button
          onClick={openReaction} aria-pressed={bound.length > 0} aria-expanded={learn!.open?.param === param}
          aria-label={bound.length ? `${name} follows ${bound.map(b => bindingLabel(b.band)).join(' and ')}. Change it` : `Make ${name} react`}
          title={bound.length ? `Follows ${bound.map(b => bindingLabel(b.band)).join(' and ')}` : `Make ${name} react to sound, an LFO, ${IS_PLUGIN ? 'a macro' : 'MIDI'} or the camera`}
          className={`relative wav-hit h-5 flex items-center justify-center ${learn!.open?.param === param ? 'bg-wav-active' : 'hover:bg-wav-hover'} ${bound.length ? '' : 'text-wav-text-3'}`}
          style={bound.length ? { color: bindingColor(bound[0].band) } : undefined}
        ><Equalizer weight={bound.length ? 'fill' : 'regular'} className="w-4 h-4" /></button>
      ) : <span />)}
      {children}
    </div>
  );
}
