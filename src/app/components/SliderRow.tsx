import { isMoveBand } from '../utils/sliderMoves';
import { useSliderMove } from '../hooks/useSliderMove';
import { useContext, type ReactNode } from 'react';
import { useLearn, ModCategoryCtx, BAND_LABELS, bindingColor, bindingLabel } from './LearnContext';
import { resolveParam } from '../utils/modResolve';
import { percentRange, toPercent, fromPercent } from '../utils/sliderScale';

// One slider row for every panel: a fixed label column, a flexible track and a fixed value box, so
// tracks start at the same x and end at the same x whichever tab the row is in.
// A slider that moves in fractions shows 0-100 (see utils/sliderScale.ts); the value it reads and writes keeps its real units.
// Sizes: label 4.75rem (a long label wraps to two lines), value 3rem. Mobile sizing comes from .wav-mobile rules in index.css.
export function SliderRow({ label, title, param: paramProp, value, onChange, onNumberChange, min, max, step, convert, children }: {
  label: ReactNode;
  title?: string;
  // The audio setting this slider drives, when its label cannot say so (the styled gradients' two shape sliders).
  param?: string;
  value: number;
  onChange: (value: number) => void;
  // For rows whose typed value is handled differently from a drag (clamped, or falling back to a default).
  onNumberChange?: (value: number) => void;
  // For a slider whose places are not the setting's own values: how to get from one to the other.
  convert?: { toReal: (shown: number) => number; fromReal: (value: number) => number };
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
  // Audio "learn" binding: while a band is being learned, touching this row binds its setting to the band.
  const learn = useLearn();
  const categories = useContext(ModCategoryCtx);
  const param = learn ? (paramProp ?? resolveParam(label, categories)) : null;
  const bound = param && learn ? learn.bindings.filter(b => b.param === param) : [];
  const learning = !!learn?.band;
  const name = typeof label === 'string' ? label.replace(/:$/, '') : 'This control';
  // Recording a move: hold the slider, move it, let go. A slider that repeats a move stops when it is moved by hand.
  const recording = learn?.band === 'move';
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
  const showing = move.shown() ?? shown;
  const change = (v: number, set: (v: number) => void) => {
    if (recording) move.add(real(v));
    else if (playing) learn!.stopMove(param!);
    set(v);
  };
  const onLearnTap = (e: React.SyntheticEvent) => {
    if (!learn || !learn.band) return;
    if (learn.band === 'move' && param) { if ((e.target as HTMLInputElement).type === 'range') move.begin(); return; }
    e.preventDefault(); e.stopPropagation();
    if (!param) { learn.setNotice(learn.band === 'move' ? `${name} can't be recorded` : `${name} can't follow audio`); return; }
    const r = learn.toggle(param);
    const src = BAND_LABELS[learn.band];
    learn.setNotice(r === 'listening' ? `Move a knob or press a key for ${name}`
      : r === 'added' ? (learn.band === 'lfo' ? `${name} now has an LFO` : `${name} now follows ${src}`)
      : learn.band === 'lfo' ? `${name} no longer has an LFO` : `${name} no longer follows ${src}`);
  };
  return (
    <div
      onPointerDownCapture={learning ? onLearnTap : playing ? move.hold : undefined}
      onClickCapture={learning && !(recording && param) ? (e) => { e.preventDefault(); e.stopPropagation(); } : undefined}
      data-slider-row
      data-param={learn ? param ?? '' : undefined}
      className={`grid ${children ? 'grid-cols-[4.75rem_minmax(0,1fr)_3rem_auto]' : 'grid-cols-[4.75rem_minmax(0,1fr)_3rem]'} items-center gap-1 ${learning ? `cursor-pointer ${param ? 'outline outline-1 outline-[#a855f7]' : 'opacity-50'}` : ''}`} title={title}>
      <label className="text-[10px] text-white leading-[1.15]">
        {bound.map(b => <span key={b.id} aria-label={`Follows ${bindingLabel(b.band)}`} title={`Follows ${bindingLabel(b.band)}`} className="inline-block w-1.5 h-1.5 rounded-full mr-0.5 align-middle" style={{ background: bindingColor(b.band) }} />)}
        {label}
      </label>
      <input
        ref={move.range}
        type="range" min={bounds.min} max={bounds.max} step={bounds.step} value={showing}
        onChange={(e) => change(fromShown(Number(e.target.value)), onChange)}
        aria-label={typeof label === 'string' ? label.replace(/:$/, '') : undefined}
        className="w-full min-w-0"
      />
      <input
        ref={move.number}
        type="number" min={bounds.min} max={bounds.max} step={bounds.step} value={showing}
        title={pct ? `Actual value ${Number(value.toFixed(4))}` : undefined}
        aria-label={typeof label === 'string' ? `${label.replace(/:$/, '')} value` : undefined}
        onChange={(e) => change(fromShown(Number(e.target.value)), onNumberChange ?? onChange)}
        className="wav-slider-value text-[10px] text-white w-full min-w-0 text-right bg-wav-field border border-wav-line rounded px-1"
      />
      {children}
    </div>
  );
}
