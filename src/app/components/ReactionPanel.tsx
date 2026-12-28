import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { POPOVER_SCALE } from '../constants/autoShuffle';
import { ChoiceChips, choice } from './choice';
import { SliderRow } from './SliderRow';
import { ReactionTrail, SpectrumWindow } from './SpectrumWindow';
import { NEW_AMOUNT, newBinding } from '../utils/firstReaction';
import { SOURCE_COLORS, SOURCE_LABELS, bindingLabel, sourceKind, useLearn, type SourceKind } from './LearnContext';
import { ATTACK_MAX_MS, EQ_SPOTS, NEW_REACTION, RELEASE_MAX_MS, RELEASE_MIN_MS, eqBand, hzLabel, parseEq, spotOf, type EqFollow, type EqReaction } from '../utils/eqReact';
import { amountToPercent, percentToAmount, isAudioBand, LFO_MAX_HZ, LFO_MIN_HZ, LFO_SHAPES, LFO_SYNC_RATES, lfoBand, lfoSyncBand, parseLfo } from '../utils/modSources';
import { MOVE_ENDS, moveBand, parseMove, type MoveEnd } from '../utils/sliderMoves';
import { armMidiLearn, cancelMidiLearn, enableMidi, midiBand, midiLabel, parseMidi, useMidiState } from '../utils/midiBus';
import { CAMERA_BANDS, CAMERA_BAND_LABELS, useCameraActive, type CameraBand } from '../utils/cameraSignals';
import { MACRO_BANDS, macroIndex, macroLabel } from '../utils/macros';
import { IS_PLUGIN } from '../utils/pluginHost';
import { MacroSlider } from './MacroControls';
import { audioSpectrum } from '../utils/audioSpectrum';

const WIDTH = 260;

// The older looks follow one of four whole bands. They open as the window that hears the same, and become one when changed.
const WHOLE_BANDS: Record<string, EqReaction> = {
  sub: { lo: 20, hi: 60, follow: 'level', attack: 20, release: 200 }, mids: { lo: 250, hi: 2000, follow: 'level', attack: 20, release: 200 },
  treble: { lo: 2000, hi: 8000, follow: 'level', attack: 20, release: 200 }, energy: { lo: 20, hi: 20000, follow: 'level', attack: 20, release: 200 },
};

/** Whether any sound is arriving, looked at a few times a second. */
function useHearing(): boolean {
  const [on, setOn] = useState(audioSpectrum.active);
  useEffect(() => { const id = window.setInterval(() => setOn(audioSpectrum.active), 300); return () => window.clearInterval(id); }, []);
  return on;
}

type Change = (band: string) => void;

function SoundTab({ band, onChange, onListen, onFile }: { band: string; onChange: Change; onListen: () => void; onFile: () => void }) {
  const hearing = useHearing();
  const r = parseEq(band) ?? WHOLE_BANDS[band] ?? NEW_REACTION;
  const set = (part: Partial<EqReaction>) => onChange(eqBand({ ...r, ...part }));
  return (<>
    {!hearing && (
      <div className="flex items-center gap-1">
        <span className="flex-1 min-w-0 text-[10px] text-wav-text-2">No sound yet</span>
        <button onClick={onListen} className={choice(false, 'shrink-0')}>Turn mic on</button>
        <button onClick={onFile} className={choice(false, 'shrink-0')}>Choose a song</button>
      </div>
    )}
    <SpectrumWindow lo={r.lo} hi={r.hi} color={SOURCE_COLORS.sound} onChange={(lo, hi) => set({ lo, hi })} />
    <ChoiceChips ariaLabel="Part of the track" options={EQ_SPOTS.map(s => ({ id: s.id, label: s.label, title: `${hzLabel(s.lo)} to ${hzLabel(s.hi)}` }))} value={spotOf(r) ?? ''}
      onChange={(id) => { const s = EQ_SPOTS.find(x => x.id === id)!; set({ lo: s.lo, hi: s.hi }); }} />
    <ReactionTrail band={isAudioBand(band) ? eqBand(r) : band} color={SOURCE_COLORS.sound} />
    <ChoiceChips ariaLabel="Moves with" value={r.follow} onChange={(follow: EqFollow) => set({ follow })} options={[
      { id: 'hit', label: 'Each hit', title: 'Jumps on every hit in the window, then falls back' },
      { id: 'level', label: 'The level', title: 'Rises and falls with how loud the window is' },
    ]} />
    <SliderRow label="Attack ms:" title="How long it takes to get there. 0 is instant." rest={NEW_REACTION.attack} value={r.attack} onChange={(attack) => set({ attack })} min={0} max={ATTACK_MAX_MS} step={5} />
    <SliderRow label="Release ms:" title="How long it takes to fall back" rest={NEW_REACTION.release} value={r.release} onChange={(release) => set({ release })} min={RELEASE_MIN_MS} max={RELEASE_MAX_MS} step={10} />
  </>);
}

const SHAPE_PATHS: Record<string, string> = {
  sine: 'M1 6C4-1 7-1 10 6S16 13 19 6', tri: 'M1 10L5.5 2L10 10L14.5 2L19 10', saw: 'M1 10L10 2V10L19 2V10', fall: 'M1 10V2L10 10V2L19 10',
  square: 'M1 10V2H7V10H13V2H19V10', steps: 'M1 8H5V3H9V10H13V5H19',
};
function LfoTab({ band, onChange }: { band: string; onChange: Change }) {
  const l = parseLfo(band)!;
  const both = !!l.both;
  const write = (p: { shape?: typeof l.shape; hz?: number; sync?: number | null; both?: boolean }) => {
    const shape = p.shape ?? l.shape, sync = p.sync === undefined ? l.sync : p.sync, way = p.both ?? both;
    onChange(sync ? lfoSyncBand(shape, sync, way) : lfoBand(shape, p.hz ?? (l.hz || 0.25), way));
  };
  const span = Math.log(LFO_MAX_HZ / LFO_MIN_HZ);
  return (<>
    <ChoiceChips ariaLabel="LFO shape" value={l.shape} onChange={(shape) => write({ shape })} options={LFO_SHAPES.map(s => ({
      id: s.id, title: s.label,
      label: <svg viewBox="0 0 20 12" className="w-5 h-3 mx-auto" role="img" aria-label={s.label}><path d={SHAPE_PATHS[s.id]} fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>,
    }))} />
    <ReactionTrail band={band} color={SOURCE_COLORS.lfo} />
    <ChoiceChips ariaLabel="LFO speed" value={l.sync ? 'tempo' : 'free'} onChange={(v) => write({ sync: v === 'tempo' ? 1 : null })} options={[
      { id: 'tempo', label: 'With the tempo', title: "Locks to the music's tempo. 120 BPM until one is heard" }, { id: 'free', label: 'Any speed' },
    ]} />
    {l.sync
      ? <ChoiceChips ariaLabel="One cycle takes" value={l.sync} onChange={(sync) => write({ sync })} options={LFO_SYNC_RATES.map(r => ({ id: r.cycles, label: r.label }))} />
      : <SliderRow label="Speed:" title={`${l.hz} times a second`} value={Math.log(l.hz / LFO_MIN_HZ) / span} onChange={(v) => write({ hz: LFO_MIN_HZ * Math.exp(v * span) })} min={0} max={1} step={0.01} />}
    <ChoiceChips ariaLabel="Direction" value={both ? 'both' : 'one'} onChange={(v) => write({ both: v === 'both' })} options={[
      { id: 'one', label: 'One way', title: 'Moves away from where the slider is, and back' }, { id: 'both', label: 'Both ways', title: 'Swings to either side of where the slider is' },
    ]} />
  </>);
}

function MidiTab({ band, onChange }: { band: string; onChange: Change }) {
  const midi = useMidiState();
  const [armed, setArmed] = useState(false);
  useEffect(() => () => { if (armed) cancelMidiLearn(); }, [armed]);
  const set = parseMidi(band)?.num != null || band === 'midi:bend';
  const note = midi.status === 'unsupported' ? 'This browser has no MIDI. Use Chrome or Edge on a computer or Android phone.'
    : midi.status === 'denied' ? 'MIDI was blocked. Allow it for this site in the browser, then try again.'
    : armed ? 'Now move a knob or press a key on your controller.' : set ? `Follows ${midiLabel(band)}.` : 'Press Learn, then move a knob or press a key.';
  const start = async () => {
    if (armed) { cancelMidiLearn(); setArmed(false); return; }
    if (midi.status !== 'ready') await enableMidi();
    setArmed(true);
    armMidiLearn((t) => { setArmed(false); onChange(midiBand(t.kind, t.num)); });
  };
  return (<>
    <ReactionTrail band={band} color={SOURCE_COLORS.midi} />
    <div className="flex items-center gap-2">
      <p className="flex-1 min-w-0 text-[10px] text-wav-text-2">{note}</p>
      <button onClick={start} aria-pressed={armed} className={choice(armed, 'shrink-0')}>{armed ? 'Listening…' : 'Learn'}</button>
    </div>
  </>);
}

function CameraTab({ band, onChange }: { band: string; onChange: Change }) {
  const on = useCameraActive();
  return (<>
    <ChoiceChips ariaLabel="What the camera sees" value={band as CameraBand} onChange={(b) => onChange(b)} options={CAMERA_BANDS.map(b => ({ id: b, label: CAMERA_BAND_LABELS[b].replace(/^Camera /, '').replace(/^./, c => c.toUpperCase()) }))} />
    <ReactionTrail band={band} color={SOURCE_COLORS.camera} />
    {!on && <p className="text-[10px] text-wav-text-2">Turn on Use camera in Effects, Photo.</p>}
  </>);
}

function MacroTab({ band, onChange }: { band: string; onChange: Change }) {
  return (<>
    <ChoiceChips ariaLabel="Which macro" value={band} onChange={onChange} options={MACRO_BANDS.map((b, i) => ({ id: b, label: String(i + 1), title: macroLabel(b) }))} />
    <ReactionTrail band={band} color={SOURCE_COLORS.macro} />
    {IS_PLUGIN && macroIndex(band) >= 0
      ? <MacroSlider index={macroIndex(band)} />
      : <p className="text-[10px] text-wav-text-2">Macros move only in the WĀV plugin, where your music program drives them.</p>}
  </>);
}

// In the plugin the music program handles MIDI, and it reaches the picture through the macros. A look that already uses the other one keeps it in the list.
const SOURCES: SourceKind[] = ['sound', 'lfo', IS_PLUGIN ? 'macro' : 'midi', 'camera', 'move'];
const sourcesFor = (kind: SourceKind | 'off'): SourceKind[] => (kind === 'off' || SOURCES.includes(kind) ? SOURCES : [...SOURCES, kind]);

function MoveTab({ band, onChange }: { band: string | null; onChange: Change }) {
  const learn = useLearn()!;
  const m = band ? parseMove(band) : null;
  const record = () => { learn.setOpen(null); learn.setRecording(true); };
  return (<>
    {m && band && (<>
      <ReactionTrail band={band} color={SOURCE_COLORS.move} />
      <ChoiceChips ariaLabel="How the move repeats" value={m.end} onChange={(end: MoveEnd) => onChange(moveBand({ ...m, end }))} options={MOVE_ENDS} />
      <SliderRow label="Seconds:" title="How long the move takes. More is slower." value={Math.round(m.seconds)} onChange={(seconds) => onChange(moveBand({ ...m, seconds }))} min={1} max={60} step={1} />
    </>)}
    <div className="flex items-center gap-2">
      <p className="flex-1 min-w-0 text-[10px] text-wav-text-2">{m ? 'Move the slider by hand to stop.' : 'Hold the slider, move it and let go. It repeats what you did.'}</p>
      <button onClick={record} className={choice(false, 'shrink-0')}>{m ? 'Record again' : 'Record a move'}</button>
    </div>
  </>);
}

const FIRST_BAND: Record<Exclude<SourceKind, 'move'>, string> = { sound: eqBand(NEW_REACTION), lfo: lfoBand('sine', 0.25), midi: midiBand('cc', null), camera: CAMERA_BANDS[0], macro: MACRO_BANDS[0] };

/** What moves one slider, and how. Opened from the button beside the slider: next to the drawer on a computer, over it on a phone. */
export function ReactionPanel({ isMobile, drawerRef, onListen, onFile }: { isMobile: boolean; drawerRef: RefObject<HTMLDivElement | null>; onListen: () => void; onFile: () => void }) {
  const learn = useLearn();
  const open = learn?.open ?? null, param = open?.param;
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<React.CSSProperties>({ visibility: 'hidden' });
  const [picked, setPicked] = useState<string | null>(null);
  // The Move tab with nothing recorded yet; it is not something the slider can follow until it is.
  const [wantsMove, setWantsMove] = useState(false);
  // As tall as the tallest tab opened so far, so the tabs stay under the pointer; and each tab's settings, to come back to.
  const [tall, setTall] = useState(0);
  const kept = useRef<Partial<Record<SourceKind, string>>>({});
  useEffect(() => { setPicked(null); setWantsMove(false); setTall(0); kept.current = {}; }, [param]);
  const rowTop = open?.row?.top;
  useLayoutEffect(() => {
    const el = panel.current;
    if (!param || !el) return;
    const put = () => {
      const d = drawerRef.current?.getBoundingClientRect();
      setTall(t => Math.max(t, el.offsetHeight));
      if (!d) return;
      if (isMobile) { setPlace({ left: d.left, width: d.width, bottom: window.innerHeight - d.bottom, maxHeight: '70%' }); return; }
      const w = WIDTH * POPOVER_SCALE, h = el.offsetHeight;
      setPlace({ width: w, left: Math.min(d.right + 8, window.innerWidth - w - 8), top: Math.max(8, Math.min((rowTop ?? d.top) - 40, window.innerHeight - h - 8)), maxHeight: 'calc(100vh - 16px)' });
    };
    put();
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(put);
    watch?.observe(el);
    if (drawerRef.current) watch?.observe(drawerRef.current);
    window.addEventListener('resize', put);
    return () => { watch?.disconnect(); window.removeEventListener('resize', put); };
  }, [param, rowTop, isMobile, drawerRef]);
  useEffect(() => {
    if (!param) return;
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    return () => { if (opener && document.contains(opener)) opener.focus({ preventScroll: true }); };
  }, [param]);
  if (!learn || !open || !param) return null;

  const mine = learn.bindings.filter(b => b.param === param);
  const b = mine.find(x => x.id === picked) ?? mine[0];
  const kind: SourceKind | 'off' = wantsMove ? 'move' : b ? sourceKind(b.band) : 'off';
  const edit = (part: Partial<AudioBinding>) => { if (b) learn.setAll(prev => prev.map(x => (x.id === b.id ? { ...x, ...part } : x))); };
  const change: Change = (band) => edit({ band });
  const choose = (k: SourceKind | 'off') => {
    setWantsMove(k === 'move' && kind !== 'move');
    if (b) kept.current[sourceKind(b.band)] = b.band;
    if (k === kind || k === 'move') return;
    if (k === 'off') { if (b) learn.setAll(prev => prev.filter(x => x.id !== b.id)); return; }
    // A macro nothing uses yet, so giving it a job here does not add to another.
    const free = MACRO_BANDS.find(m => !learn.bindings.some(x => x.band === m));
    const band = kept.current[k] ?? (k === 'macro' && free ? free : FIRST_BAND[k]), amount = percentToAmount(param, NEW_AMOUNT);
    // The swing stays as it was set; a recorded move measures it differently, so what follows one starts fresh.
    if (b) edit({ band, amount: sourceKind(b.band) === 'move' ? amount : b.amount });
    else learn.setAll(prev => [...prev, newBinding(param, band, amount)]);
  };
  const percent = b ? Math.min(100, Math.max(-100, amountToPercent(param, b.amount))) : 0;
  return createPortal(
    <div
      ref={panel} role="dialog" aria-label={`What moves ${open.name}`} tabIndex={-1} data-reaction-panel
      className={`fixed z-50 overflow-y-auto bg-wav-surface border border-wav-line outline-none ${isMobile ? 'wav-mobile wav-reaction' : ''}`}
      style={{ ...place, minHeight: tall || undefined }}
    >
      <div style={isMobile ? undefined : { zoom: POPOVER_SCALE }}>
        <div className="relative flex items-center justify-center h-9 border-b border-wav-line">
          <span className="text-white font-semibold text-[13px] truncate px-10">{open.name}</span>
          <button onClick={() => learn.setOpen(null)} aria-label="Close" className="absolute right-0 top-0 w-11 h-full flex items-center justify-center text-white"><X weight="bold" className="w-3.5 h-3.5" /></button>
        </div>
        <div className="flex flex-col gap-2 p-2">
          <ChoiceChips ariaLabel="What moves it" value={kind} onChange={choose} options={[{ id: 'off' as const, label: 'Off' }, ...sourcesFor(kind).map(k => ({ id: k, label: SOURCE_LABELS[k] }))]} />
          {mine.length > 1 && <ChoiceChips ariaLabel="It follows more than one thing. Pick one to change" value={b!.id} onChange={(id) => { setPicked(id); setWantsMove(false); }} options={mine.map(x => ({ id: x.id, label: bindingLabel(x.band) }))} />}
          {kind === 'off' && <p className="text-[10px] text-wav-text-2">Nothing moves this slider. Pick what it should follow.</p>}
          {kind === 'sound' && <SoundTab band={b!.band} onChange={change} onListen={onListen} onFile={onFile} />}
          {kind === 'lfo' && <LfoTab band={b!.band} onChange={change} />}
          {kind === 'midi' && <MidiTab band={b!.band} onChange={change} />}
          {kind === 'macro' && <MacroTab band={b!.band} onChange={change} />}
          {kind === 'camera' && <CameraTab band={b!.band} onChange={change} />}
          {kind === 'move' && <MoveTab band={b && sourceKind(b.band) === 'move' ? b.band : null} onChange={change} />}
          {kind !== 'off' && kind !== 'move' && (
            <SliderRow label="Amount %:" title="How far it moves, as a share of the slider. Below zero it moves the other way." rest={NEW_AMOUNT} value={percent} onChange={(v) => edit({ amount: percentToAmount(param, v) })} min={-100} max={100} step={1} />
          )}
          {kind === 'sound' && (() => { const r = parseEq(b!.band) ?? WHOLE_BANDS[b!.band]; return r && <p className="text-[10px] text-wav-text-3">Hears {hzLabel(r.lo)} to {hzLabel(r.hi)}. Drag the window, or an edge to resize it.</p>; })()}
        </div>
      </div>
    </div>, document.body);
}
