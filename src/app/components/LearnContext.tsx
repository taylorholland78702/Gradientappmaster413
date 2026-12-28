import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { isMoveBand, moveBand, type SliderMove } from '../utils/sliderMoves';
import { isAudioBand, isLfoBand } from '../utils/modSources';
import { newBinding } from '../utils/firstReaction';
import { eqLabel, parseEq } from '../utils/eqReact';
import { isMacroBand, macroLabel } from '../utils/macros';
import { isMidiBand, midiLabel } from '../utils/midiBus';
import { isCameraBand, CAMERA_BAND_LABELS, type CameraBand } from '../utils/cameraSignals';

// What moves the sliders. The drawer owns this, so it carries across tabs; sliders and the reaction panel read it through useLearn().
export type SourceKind = 'sound' | 'lfo' | 'midi' | 'camera' | 'move' | 'macro';
export const SOURCE_LABELS: Record<SourceKind, string> = { sound: 'Sound', lfo: 'LFO', midi: 'MIDI', camera: 'Camera', move: 'Move', macro: 'Macro' };
// One color per source, on a slider's button and in the reaction panel.
export const SOURCE_COLORS: Record<SourceKind, string> = { sound: '#a855f7', lfo: '#34d399', midi: '#fb923c', camera: '#94a3b8', move: '#f87171', macro: '#38bdf8' };
export const sourceKind = (band: string): SourceKind =>
  isMoveBand(band) ? 'move' : isMacroBand(band) ? 'macro' : isLfoBand(band) ? 'lfo' : isMidiBand(band) ? 'midi' : isCameraBand(band) ? 'camera' : 'sound';
export const bindingColor = (band: string): string => SOURCE_COLORS[sourceKind(band)];
const WHOLE_BANDS: Record<string, string> = { sub: 'Sub', mids: 'Mids', treble: 'Treble', energy: 'Loudness' };
/** What a slider follows, in a few words. */
export const bindingLabel = (band: string): string => {
  const eq = parseEq(band), kind = sourceKind(band);
  return eq ? `${eqLabel(eq)}, ${eq.follow === 'hit' ? 'each hit' : 'the level'}`
    : isAudioBand(band) ? WHOLE_BANDS[band]
    : kind === 'camera' ? CAMERA_BAND_LABELS[band as CameraBand] ?? 'Camera'
    : kind === 'macro' ? macroLabel(band)
    : kind === 'midi' ? midiLabel(band) : kind === 'move' ? 'Your move' : SOURCE_LABELS[kind];
};

/** The slider whose reaction panel is open. `row` is where it sits, so the panel can open beside it. */
export interface OpenReaction { param: string; name: string; row?: DOMRect }

interface LearnValue {
  bindings: AudioBinding[];
  // Replaces the whole list from the previous one.
  setAll: (updater: (prev: AudioBinding[]) => AudioBinding[]) => void;
  open: OpenReaction | null;
  setOpen: (o: OpenReaction | null) => void;
  /** The next slider held and moved is recorded. */
  recording: boolean;
  setRecording: (on: boolean) => void;
  /** Makes a setting repeat a movement; a setting has one at most. Ends recording. */
  addMove: (param: string, move: SliderMove) => void;
  stopMove: (param: string) => void;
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
  const [recording, setRecording] = useState(false);
  const [open, setOpen] = useState<OpenReaction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stopMove = useCallback((param: string) => setBindings(prev => prev.filter(x => !(x.param === param && isMoveBand(x.band)))), [setBindings]);
  const addMove = useCallback((param: string, move: SliderMove) => {
    setBindings(prev => [...prev.filter(x => !(x.param === param && isMoveBand(x.band))), newBinding(param, moveBand(move), 1)]);
    setRecording(false);
  }, [setBindings]);

  // Escape ends recording, or closes the reaction panel and leaves the drawer behind it open.
  useEffect(() => {
    if (!recording && !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (open) e.stopPropagation();
      setRecording(false); setOpen(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recording, open]);

  // A notice fades after a moment.
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const value = useMemo(() => ({ bindings, setAll: setBindings, open, setOpen, recording, setRecording, addMove, stopMove, notice, setNotice }), [bindings, setBindings, open, recording, addMove, stopMove, notice]);
  return <LearnCtx.Provider value={value}>{children}</LearnCtx.Provider>;
}
