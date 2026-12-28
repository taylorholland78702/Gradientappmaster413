import { IS_PLUGIN } from '../utils/pluginHost';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { CaretDown, Equalizer, Plus, Shuffle, X } from '@phosphor-icons/react';
import { AudioSource } from './AudioSource';
import { findSource, sourcesOf, paramGroups, bindingLabel } from '../constants/modulationTree';
import { AudioParamPicker } from './AudioParamPicker';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { BandMeter } from './BandMeter';
import { choice, ChoiceChips } from './choice';
import { Switch } from './Switch';
import { SliderRow } from './SliderRow';
import { MOTION_LEVELS, motionSettings, setMotionSettings, audioMotion, type MotionLevel } from '../utils/audioMotion';
import { Meters } from './Meters';
import { setMetersOn, useMetersOn } from '../hooks/useMeters';
import { MacroControls } from './MacroControls';
import { useLearn, bindingColor, bindingLabel as sourceName } from './LearnContext';
import { randomBindings } from '../utils/randomBindings';
import { firstReaction } from '../utils/firstReaction';
import { usePitchMode, PITCH_MODES, audioPitch, type PitchMode } from '../utils/audioPitch';
import { isMoveBand } from '../utils/sliderMoves';
import { amountToPercent, modLevel } from '../utils/modSources';
import { useMidiState, enableMidi, disableMidi } from '../utils/midiBus';
import { useAudioSync, AUDIO_SYNC_MAX_MS } from '../hooks/useAudioSync';
import { useNoiseFloor } from '../hooks/useNoiseFloor';

// Beat controls: off is a quiet outline, on is filled with the same purple as the top of the level meters, so a lit
// control stands out without a wall of white blocks.
const toggle = (on: boolean, layout = '') =>
  `wav-choice px-1.5 text-[10px] transition-all ${layout} ${on ? 'wav-on' : 'bg-wav-field text-wav-text-2 hover:bg-wav-hover hover:text-white'}`.replace(/\s+/g, ' ').trim();

export interface AudioPanelState {
  isMicActive: boolean;
  micError: string | null;
  audioInputDevices: MediaDeviceInfo[];
  selectedAudioDeviceId: string;
  isAudioControlsOpen: boolean;
  masterSensitivity: number;
  audioHueDrift: number;
  reactionSmoothing: number;
  autoGainEnabled: boolean;
  depthLayerEnabled: boolean;
  depthLayerStrength: number;
  bassMultiplier: number;
  midsMultiplier: number;
  trebleMultiplier: number;
  bassBeatSync: boolean;
  midsBeatSync: boolean;
  trebleBeatSync: boolean;
  liveBassLevel: number;
  liveMidsLevel: number;
  liveTrebleLevel: number;
  audioFileName: string | null;
  /** The picture follows the loaded song. */
  isTrackOn: boolean;
  audioRef: { current: HTMLAudioElement | null };
  subBassMultiplier: number;
  subBassBeatSync: boolean;
  liveSubBassLevel: number;
  zoomBeatEnabled: boolean;
  reduceFlash: boolean;
  shakeBeatEnabled: boolean;
  contrastBeatEnabled: boolean;
  paletteBeatEnabled: boolean;
  audioBindings: AudioBinding[];
  gradientType: string | null;
  activeEffects: readonly string[];
}

export interface AudioPanelActions {
  setAudioBindings: (updater: (prev: AudioBinding[]) => AudioBinding[]) => void;
  setMicError: (v: string | null) => void;
  setSelectedAudioDeviceId: (id: string) => void;
  setIsAudioControlsOpen: (open: boolean) => void;
  setMasterSensitivity: (v: number) => void;
  setReactionSmoothing: (v: number) => void;
  setAutoGainEnabled: (v: boolean) => void;
  setDepthLayerEnabled: (v: boolean) => void;
  setDepthLayerStrength: (v: number) => void;
  setBassMultiplier: (v: number) => void;
  setMidsMultiplier: (v: number) => void;
  setTrebleMultiplier: (v: number) => void;
  setSubBassMultiplier: (v: number) => void;
  setSubBassBeatSync: (v: boolean) => void;
  setBassBeatSync: (v: boolean) => void;
  setMidsBeatSync: (v: boolean) => void;
  setTrebleBeatSync: (v: boolean) => void;
  startMicVisualization: (deviceId?: string) => void;
  turnSoundOff: () => void;
  playSong: () => void;
  onAudioFileClick: () => void;
  toggleTimeline: () => void;
  setZoomBeatEnabled: (v: boolean) => void;
  setReduceFlash: (v: boolean) => void;
  setAudioHueDrift: (v: number) => void;
  setShakeBeatEnabled: (v: boolean) => void;
  setContrastBeatEnabled: (v: boolean) => void;
  setPaletteBeatEnabled: (v: boolean) => void;
}

interface AudioPanelProps {
  state: AudioPanelState;
  actions: AudioPanelActions;
}

// How far a row's setting is being moved right now, drawn straight to the page so the panel is not rebuilt for it.
function LiveBar({ band, color, name }: { band: string; color: string; name: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const levels = useRef({ sub: 0, mids: 0, treble: 0, energy: 0 });
  levels.current = useContext(BandLevels);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.max(0, modLevel(band, levels.current, performance.now() / 1000)))})`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [band]);
  return <div className="h-1 bg-wav-hover overflow-hidden" role="img" aria-label={`${name}, live`}><div ref={bar} className="h-full origin-left" style={{ background: color, transform: 'scaleX(0)' }} /></div>;
}
const BandLevels = createContext({ sub: 0, mids: 0, treble: 0, energy: 0 });

// Every slider something moves, whichever panel it is in. A row opens the same reaction panel as the button beside the slider.
function Reacting({ gradientType, activeEffects }: { gradientType: string | null; activeEffects: readonly string[] }) {
  const learn = useLearn();
  const [adding, setAdding] = useState(false);
  const firstKey = () => { const src = findSource('gradient', gradientType ?? '') ?? sourcesOf('gradient')[0]; return paramGroups(src)[0].params[0].param.key; };
  if (!learn) return null;
  const { bindings } = learn;
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-1 pb-1">
        <h3 className="text-[11px] text-white font-semibold">What moves</h3>
        <span className="flex">
          <button
            type="button" onClick={() => learn.setAll(() => randomBindings(gradientType, activeEffects))}
            title="Shuffle what moves: starts again with a random set for the gradient and effects that are on" aria-label="Shuffle what moves"
            className="wav-tap w-7 h-6 flex items-center justify-center text-wav-text-2 hover:text-white hover:bg-wav-hover"
          ><Shuffle className="w-3.5 h-3.5" /></button>
          <button
            type="button" onClick={() => setAdding(a => !a)} aria-expanded={adding} title="Add a slider by name" aria-label="Add a slider that moves"
            className="wav-tap w-7 h-6 flex items-center justify-center text-wav-text-2 hover:text-white hover:bg-wav-hover"
          ><Plus weight="bold" className={`w-3.5 h-3.5 transition-transform ${adding ? 'rotate-45' : ''}`} /></button>
        </span>
      </div>
      {adding && <div className="pb-2"><AudioParamPicker startOpen value={firstKey()} gradientType={gradientType} activeEffects={activeEffects} onChange={(param) => { setAdding(false); learn.setAll(prev => (prev.some(b => b.param === param) ? prev : [...prev, firstReaction(param)])); learn.setOpen({ param, name: bindingLabel(param) }); }} /></div>}
      {bindings.length === 0 && !adding && <p className="text-[10px] text-wav-text-3">Only the movement above. Tap <Equalizer weight="regular" className="inline w-3.5 h-3.5 align-text-bottom" aria-label="the bars" /> beside any slider in Gradient or Effects to make it move with the sound.</p>}
      {bindings.map(b => {
        const name = bindingLabel(b.param), color = bindingColor(b.band);
        return (
          <div key={b.id} className="group flex items-center border-t border-wav-line">
            <button
              type="button" onClick={(e) => learn.setOpen({ param: b.param, name, row: e.currentTarget.getBoundingClientRect() })}
              aria-label={`${name} follows ${sourceName(b.band)}. Change it`} title={isMoveBand(b.band) ? undefined : `By ${amountToPercent(b.param, b.amount)}%`}
              className="wav-tap flex-1 min-w-0 min-h-8 grid items-center gap-2 text-left hover:bg-wav-hover" style={{ gridTemplateColumns: 'minmax(0,1fr) 52px 34px' }}
            >
              <span className="text-[10px] leading-tight text-white break-words">{name}</span>
              <span className="truncate text-[10px] text-wav-text-2">{sourceName(b.band)}</span>
              <LiveBar band={b.band} color={color} name={name} />
            </button>
            <button type="button" onClick={() => learn.setAll(prev => prev.filter(x => x.id !== b.id))} title="Stop it" aria-label={`Stop ${name} moving`} className="wav-tap w-6 h-8 shrink-0 flex items-center justify-center text-wav-text-3 hover:text-white"><X weight="bold" className="w-2.5 h-2.5" /></button>
          </div>
        );
      })}
    </div>
  );
}

const AudioPanelInner: React.FC<AudioPanelProps> = ({ state, actions }) => {
  const [syncMs, setSyncMs] = useAudioSync();
  const [noiseFloor, setNoiseFloorValue] = useNoiseFloor();
  const {
    isMicActive, micError, audioInputDevices, selectedAudioDeviceId,
    autoGainEnabled, audioHueDrift, depthLayerEnabled, depthLayerStrength, bassMultiplier, midsMultiplier, trebleMultiplier,
    bassBeatSync, midsBeatSync, trebleBeatSync,
    liveBassLevel, liveMidsLevel, liveTrebleLevel,
    audioFileName, isTrackOn, audioRef,
    subBassMultiplier, subBassBeatSync, liveSubBassLevel,
    gradientType, activeEffects,
    zoomBeatEnabled, shakeBeatEnabled, contrastBeatEnabled, paletteBeatEnabled, reduceFlash,
  } = state;

  // The finer controls stay folded away until they are wanted.
  const isMetering = useMetersOn();
  const [showMore, setShowMore] = useState(false);

  const {
    setSelectedAudioDeviceId, setMicError,
    setAutoGainEnabled, setDepthLayerEnabled, setDepthLayerStrength, setBassMultiplier, setMidsMultiplier, setTrebleMultiplier,
    setSubBassMultiplier, setSubBassBeatSync,
    setBassBeatSync, setMidsBeatSync, setTrebleBeatSync,
    startMicVisualization, turnSoundOff, playSong, onAudioFileClick, toggleTimeline,
    setZoomBeatEnabled, setShakeBeatEnabled, setContrastBeatEnabled, setPaletteBeatEnabled, setReduceFlash, setAudioHueDrift,
  } = actions;

  const BANDS = [
    { key: 'sub', label: 'Sub', hint: '~20-60Hz — kick drum fundamental', level: liveSubBassLevel, gain: subBassMultiplier, setGain: setSubBassMultiplier, beat: subBassBeatSync, setBeat: setSubBassBeatSync },
    { key: 'bass', label: 'Bass', hint: '~60-250Hz', level: liveBassLevel, gain: bassMultiplier, setGain: setBassMultiplier, beat: bassBeatSync, setBeat: setBassBeatSync },
    { key: 'mids', label: 'Mids', hint: '~250Hz-2kHz', level: liveMidsLevel, gain: midsMultiplier, setGain: setMidsMultiplier, beat: midsBeatSync, setBeat: setMidsBeatSync },
    { key: 'treble', label: 'Treble', hint: '~2-8kHz — hi-hats, snare crack, presence', level: liveTrebleLevel, gain: trebleMultiplier, setGain: setTrebleMultiplier, beat: trebleBeatSync, setBeat: setTrebleBeatSync },
  ];
  const anyBeat = BANDS.some(b => b.beat);
  const levels = { sub: liveSubBassLevel, mids: liveMidsLevel, treble: liveTrebleLevel, energy: Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel) };

  const hasBeatFx = zoomBeatEnabled || shakeBeatEnabled || contrastBeatEnabled || paletteBeatEnabled;
  // A reaction needs a beat to answer: turning on the first one also picks the kick.
  const beatFx = [
    { label: 'Zoom', hint: 'Pulse zoom on the beat', on: zoomBeatEnabled, set: setZoomBeatEnabled },
    { label: 'Shake', hint: 'Shake on the beat', on: shakeBeatEnabled, set: setShakeBeatEnabled },
    { label: 'Contrast', hint: 'Pulse contrast on the beat', on: contrastBeatEnabled, set: setContrastBeatEnabled },
    { label: 'Palette', hint: 'Shift the palette on the beat', on: paletteBeatEnabled, set: setPaletteBeatEnabled },
  ];

  return (
    <div className="flex flex-col gap-4 px-1.5 pt-3 pb-2">
      <AudioSource
        isMicActive={isMicActive} isTrackOn={isTrackOn} songName={audioFileName} audioRef={audioRef} devices={audioInputDevices} deviceId={selectedAudioDeviceId}
        setDeviceId={setSelectedAudioDeviceId} listen={startMicVisualization} stop={turnSoundOff} playSong={playSong} chooseSong={onAudioFileClick} toggleTimeline={toggleTimeline}
      />
      {/* Mic errors (permission denied, no device, etc.) surfaced inline
          instead of a native alert() — consistent with every other error
          surface in the app (e.g. PresetsPanel's authError). */}
      {micError && (
        <div className="w-full flex items-start justify-between gap-2 bg-wav-error-fill border border-wav-error-line px-2 py-1.5">
          <p className="text-[10px] text-wav-error leading-snug">{micError}</p>
          <button
            onClick={() => setMicError(null)}
            className="relative wav-hit text-wav-error opacity-70 hover:opacity-100 transition-colors flex-shrink-0"
            title="Dismiss"
            aria-label="Dismiss"
          >
            <X weight="bold" className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* The bar is both the live level and how strongly that band counts: drag it to change that. */}
      <div role="group" aria-label="Levels" className="flex gap-1.5">
        {BANDS.map(b => (
          <div key={b.key} data-drag-row className="flex-1 min-w-0 flex flex-col gap-1">
            <BandMeter label={b.label} level={b.level} value={b.gain} onChange={b.setGain} height={64} />
            <span className="flex justify-between gap-1 text-[9px]" title={b.hint}><span className="text-white">{b.label}</span><span className="text-wav-text-3 tabular-nums">{b.gain.toFixed(1)}×</span></span>
          </div>
        ))}
      </div>

      <MotionControls />

      <BandLevels.Provider value={levels}><Reacting gradientType={gradientType} activeEffects={activeEffects} /></BandLevels.Provider>

      <div className="flex flex-col gap-2">
        <h3 className="text-[11px] text-white font-semibold">On the beat</h3>
        <div role="group" aria-label="What happens on the beat" className="flex gap-1">
          {beatFx.map(f => (
            <button key={f.label} type="button" onClick={() => { if (!f.on && !anyBeat) setSubBassBeatSync(true); f.set(!f.on); }} title={f.hint} aria-pressed={f.on} className={toggle(f.on, 'flex-1 !px-0')}>{f.label}</button>
          ))}
        </div>
        {(hasBeatFx || anyBeat) && (<>
          <span className="text-[10px] text-wav-text-2">Beats from</span>
          <div role="group" aria-label="Which beats count" className="flex gap-1">
            {BANDS.map(b => (
              <button key={b.key} type="button" onClick={() => b.setBeat(!b.beat)} aria-pressed={b.beat} title={`Pulse the picture on ${b.label.toLowerCase()} beats`} className={toggle(b.beat, 'flex-1 !px-0')}>{b.label}</button>
            ))}
          </div>
        </>)}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-wav-text-2" title="Mutes shake, palette snaps, treble color flips, and softens and slows the contrast and zoom pulses">Reduce flashing</span>
          <Switch on={reduceFlash} onChange={setReduceFlash} label="Reduce flashing" />
        </div>
      </div>

      {IS_PLUGIN && <MacroControls />}

      <button type="button" onClick={() => setShowMore(!showMore)} aria-expanded={showMore} className="wav-tap flex items-center justify-between w-full pt-3 pb-1 border-t border-wav-line text-left">
        <span className="text-[11px] text-white font-semibold">Tempo, meters and MIDI</span>
        <CaretDown className={`w-3.5 h-3.5 text-wav-text-2 transition-transform shrink-0 ${showMore ? 'rotate-180' : ''}`} />
      </button>
      {showMore && (<>
        <TempoLock />
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-wav-text-2" title="Level, loudness and stereo of what is playing">Show meters</span>
            <Switch on={isMetering} onChange={setMetersOn} label="Show meters" />
          </div>
          {isMetering && <Meters />}
        </div>
        <PitchControls />
        <MidiControls />
        <div className="flex flex-col gap-2.5">
              <SliderRow label="Color drift" title="While sound plays, the palette slowly turns through the hues. Turn it down to keep your colors exactly as you chose them." value={audioHueDrift} onChange={setAudioHueDrift} min={0} max={1} step={0.01} />
              <SliderRow rest={0} label="Noise floor" title="Steady background sound (room tone, a fan, a hissy mic) is ignored, so the picture settles in quiet passages and still moves on music, beats and voices. Raise it until a quiet room goes still." value={noiseFloor} onChange={setNoiseFloorValue} min={0} max={1} step={0.01} />
              <SliderRow rest={0} label="Sync delay" title="If the picture moves before you hear the sound (Bluetooth speakers or headphones, a TV, AirPlay), raise this until they line up. It can only delay the picture, never move it earlier." value={syncMs} onChange={setSyncMs} min={0} max={AUDIO_SYNC_MAX_MS} step={10} />
              </div>
      </>)}
    </div>
  );
};

export const AudioPanel = React.memo(AudioPanelInner);


// How much the picture moves with whatever sound arrives, and what the engine hears.
function MotionControls() {
  const [level, setLevel] = useState<MotionLevel>(motionSettings.level);
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick(n => n + 1), 250); return () => window.clearInterval(id); }, []);
  const m = audioMotion, lock = motionSettings.tempoLock;
  const readout = level === 'off' ? ''
    : !m.active ? 'Waiting for sound'
    : lock && m.bpm > 0 ? `${Math.round(m.bpm)} BPM${m.locked ? '' : '?'}`
    : lock ? 'Finding the beat' : 'Moving';
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[11px] text-white font-semibold" title="Whenever sound is playing, the picture swells on the beat and speeds up with the energy">How much it moves</h3>
        <span className="text-[10px] text-wav-text-2 tabular-nums">{readout}</span>
      </div>
      <ChoiceChips
        ariaLabel="How much it moves"
        options={MOTION_LEVELS.map(l => ({ id: l.id, label: l.label, title: l.id === 'off' ? 'No audio motion' : `${l.label} motion` }))}
        value={level}
        onChange={(v: MotionLevel) => { setLevel(v); setMotionSettings({ level: v }); }}
      />
    </div>
  );
}

function TempoLock() {
  const [lock, setLock] = useState(motionSettings.tempoLock);
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-wav-text-2" title="Finds the tempo and keeps the motion in time with it, even between hits">Tempo lock</span>
      <Switch on={lock} onChange={(v: boolean) => { setLock(v); setMotionSettings({ tempoLock: v }); }} label="Tempo lock" />
    </div>
  );
}


// Follow the note: the picture's colour and size answer the pitch of what is being sung or played.
function PitchControls() {
  const [mode, setMode] = usePitchMode();
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick(n => n + 1), 250); return () => window.clearInterval(id); }, []);
  const readout = mode === 'off' ? ''
    : audioPitch.active ? `Hearing ${audioPitch.note}`
    : 'Listening for a clear note (works best with one voice or instrument)';
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] text-wav-text-2 font-medium" title="Sing or play a note and the picture follows it: each note has its own color, and low notes make the picture bigger">Follow the note</span>
      <ChoiceChips
        ariaLabel="Follow the note"
        options={PITCH_MODES.map(m => ({ id: m.id, label: m.label, title: m.hint }))}
        value={mode}
        onChange={(v: PitchMode) => setMode(v)}
      />
      {readout && <p className="text-[10px] text-wav-text-3">{readout}</p>}
    </div>
  );
}


// Turns MIDI input on and says what it can hear.
function MidiControls() {
  const midi = useMidiState();
  const on = midi.status === 'ready';
  const note = midi.status === 'unsupported' ? 'This browser has no MIDI. Use Chrome or Edge on a computer or Android phone.'
    : midi.status === 'denied' ? 'MIDI was blocked. Allow it for this site in the browser, then try again.'
    : on ? (midi.devices.length ? `Hearing ${midi.devices.join(', ')}` : 'On. Plug in a controller.')
    : 'Plug in a controller, turn on, then pick MIDI for any slider and press Learn.';
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[10px] text-wav-text-2 font-medium" title="Use knobs, faders and keys on a MIDI controller to move any slider">MIDI input</label>
        <Switch on={on} onChange={(v: boolean) => { if (v) void enableMidi(); else disableMidi(); }} label="MIDI input" />
      </div>
      <p className="text-[10px] text-wav-text-3">{note}</p>
    </div>
  );
}
