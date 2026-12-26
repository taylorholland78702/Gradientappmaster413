import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { isMoveBand, moveBand, type SliderMove } from '../utils/sliderMoves';
import { isLfoBand, lfoBand } from '../utils/modSources';
import { isMidiBand, midiBand, midiLabel, armMidiLearn, cancelMidiLearn } from '../utils/midiBus';
import { isCameraBand, CAMERA_BAND_LABELS, type CameraBand } from '../utils/cameraSignals';

// "Learn" binding: pick a band, then touch any slider in the app and it is bound to that band. The drawer owns the
// state so it carries across tabs; sliders read it through useLearn().
// What a touch binds to: one of the four audio bands, a fresh LFO, or a MIDI control (touch the slider, then move a knob).
export type LearnBand = 'sub' | 'mids' | 'treble' | 'energy' | 'lfo' | 'midi' | 'move';
// The sources the Audio panel offers. A move is recorded from the button in a panel's title instead.
export const AUDIO_PANEL_SOURCES: LearnBand[] = ['sub', 'mids', 'treble', 'energy', 'lfo', 'midi'];
export const NEW_BINDING_AMOUNT = 1;
export const BAND_LABELS: Record<LearnBand, string> = { sub: 'Sub', mids: 'Mids', treble: 'Treble', energy: 'Energy', lfo: 'LFO', midi: 'MIDI', move: 'Your move' };
// One colour per source, shared by the Learn chips and the dot a bound slider shows.
export const BAND_COLORS: Record<LearnBand, string> = { sub: '#eab308', mids: '#a855f7', treble: '#22d3ee', energy: '#f472b6', lfo: '#34d399', midi: '#fb923c', move: '#f87171' };
const CAMERA_COLOR = '#94a3b8';
// Which Learn chip a saved binding belongs to (camera sources have no chip, so they get their own grey).
export const bindingKind = (band: string): LearnBand | 'camera' =>
  isMoveBand(band) ? 'move' : isLfoBand(band) ? 'lfo' : isMidiBand(band) ? 'midi' : isCameraBand(band) ? 'camera' : (band as LearnBand);
export const bindingColor = (band: string): string => { const k = bindingKind(band); return k === 'camera' ? CAMERA_COLOR : BAND_COLORS[k] ?? CAMERA_COLOR; };
export const bindingLabel = (band: string): string => {
  const k = bindingKind(band);
  return k === 'camera' ? CAMERA_BAND_LABELS[band as CameraBand] ?? 'Camera' : k === 'midi' ? midiLabel(band) : BAND_LABELS[k] ?? band;
};

interface LearnValue {
  band: LearnBand | null;
  setBand: (b: LearnBand | null) => void;
  bindings: AudioBinding[];
  // Binds (or, if already bound to this source, unbinds) a setting. Returns what happened; 'listening' means a MIDI
  // binding was started and is waiting for a knob or key.
  toggle: (param: string) => 'added' | 'removed' | 'listening' | null;
  /** Makes a setting repeat a movement; a setting has one at most. Ends recording. */
  addMove: (param: string, move: SliderMove) => void;
  stopMove: (param: string) => void;
  // True while a MIDI binding waits for the controller.
  waiting: boolean;
  // Replaces the whole list from the previous one (used by templates that add several bindings at once).
  setAll: (updater: (prev: AudioBinding[]) => AudioBinding[]) => void;
  notice: string | null;
  setNotice: (n: string | null) => void;
}

const LearnCtx = createContext<LearnValue | null>(null);
export const useLearn = () => useContext(LearnCtx);

// The audio categories the sliders below belong to (set by a gradient panel or an effect section).
export const ModCategoryCtx = createContext<readonly string[]>([]);

export function LearnProvider({ bindings, setBindings, children }: {
  bindings: AudioBinding[];
  setBindings: (updater: (prev: AudioBinding[]) => AudioBinding[]) => void;
  children: React.ReactNode;
}) {
  const [band, setBand] = useState<LearnBand | null>(null);
  const [waiting, setWaiting] = useState(false);
  const pendingRef = useRef<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const bandRef = useRef(band); bandRef.current = band;
  const bindingsRef = useRef(bindings); bindingsRef.current = bindings;

  // Drops a MIDI binding that never heard from the controller.
  const cancelPending = useCallback(() => {
    const id = pendingRef.current;
    if (!id) return;
    pendingRef.current = null; setWaiting(false);
    cancelMidiLearn();
    setBindings(prev => prev.filter(x => !(x.id === id && x.band === midiBand('cc', null))));
  }, [setBindings]);

  const toggle = useCallback((param: string) => {
    const b = bandRef.current;
    if (!b || b === 'move') return null;
    const same = (x: AudioBinding) => x.param === param && (b === 'lfo' ? isLfoBand(x.band) : b === 'midi' ? isMidiBand(x.band) : x.band === b);
    const existing = bindingsRef.current.find(same);
    if (existing) {
      if (existing.id === pendingRef.current) { pendingRef.current = null; setWaiting(false); cancelMidiLearn(); }
      setBindings(prev => prev.filter(x => x.id !== existing.id));
      return 'removed' as const;
    }
    const id = `${Date.now()}-${Math.random()}`;
    if (b === 'midi') {
      cancelPending();
      pendingRef.current = id; setWaiting(true);
      setBindings(prev => [...prev, { id, param, band: midiBand('cc', null), amount: NEW_BINDING_AMOUNT }]);
      armMidiLearn((t) => {
        pendingRef.current = null; setWaiting(false);
        setBindings(prev => prev.map(x => x.id === id ? { ...x, band: midiBand(t.kind, t.num) } : x));
      });
      return 'listening' as const;
    }
    setBindings(prev => [...prev, { id, param, band: b === 'lfo' ? lfoBand('sine', 0.25) : b, amount: NEW_BINDING_AMOUNT }]);
    return 'added' as const;
  }, [setBindings, cancelPending]);

  const stopMove = useCallback((param: string) => setBindings(prev => prev.filter(x => !(x.param === param && isMoveBand(x.band)))), [setBindings]);
  const addMove = useCallback((param: string, move: SliderMove) => {
    setBindings(prev => [...prev.filter(x => !(x.param === param && isMoveBand(x.band))), { id: `${Date.now()}-${Math.random()}`, param, band: moveBand(move), amount: 1 }]);
    setBand(null);
  }, [setBindings]);

  // Leaving MIDI learning (another chip, Done, Escape, closing the drawer) drops a binding still waiting for a knob.
  useEffect(() => {
    if (band !== 'midi') cancelPending();
  }, [band, cancelPending]);
  useEffect(() => cancelPending, [cancelPending]);

  // Escape ends learning.
  useEffect(() => {
    if (!band) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setBand(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [band]);

  // A notice fades after a moment.
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const value = useMemo(() => ({ band, setBand, bindings, toggle, addMove, stopMove, waiting, setAll: setBindings, notice, setNotice }), [band, bindings, toggle, addMove, stopMove, waiting, setBindings, notice]);
  return <LearnCtx.Provider value={value}>{children}</LearnCtx.Provider>;
}
