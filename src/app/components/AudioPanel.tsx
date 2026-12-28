import { IS_PLUGIN } from '../utils/pluginHost';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { CaretDown, Equalizer, Plus, Microphone, MicrophoneSlash, Shuffle, Gauge, Waveform, X } from '@phosphor-icons/react';
import { findSource, sourcesOf, paramGroups, bindingLabel } from '../constants/modulationTree';
import { AudioParamPicker } from './AudioParamPicker';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { BandMeter } from './BandMeter';
import { choice, ChoiceChips } from './choice';
import { Switch } from './Switch';
import { SliderRow } from './SliderRow';
import { MOTION_LEVELS, motionSettings, setMotionSettings, audioMotion, type MotionLevel } from '../utils/audioMotion';
import { TAB_AUDIO_ID } from '../constants/audioInput';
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
  waveformData: number[];
  audioFileMetadata: { sampleRate: number; duration: number } | null;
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
  stopMicVisualization: () => void;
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
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-wav-text-2 font-medium">Reacting</span>
        <button
          onClick={() => learn.setAll(() => randomBindings(gradientType, activeEffects))}
          title="Starts again with a random set for the gradient and effects that are on" aria-label="Shuffle what reacts"
          className={choice(false, 'flex items-center gap-1 shrink-0')}
        ><Shuffle weight="regular" className="w-3.5 h-3.5" /><span>Shuffle</span></button>
      </div>
      {bindings.length === 0 && <p className="text-[10px] text-wav-text-3">Nothing yet. Tap <Equalizer weight="regular" className="inline w-3.5 h-3.5 align-text-bottom" aria-label="the bars" /> beside any slider in Gradient or Effects to make it move with the sound.</p>}
      {bindings.length > 0 && (
        <div className="flex flex-col gap-1">
          {bindings.map(b => {
            const name = bindingLabel(b.param), color = bindingColor(b.band);
            return (
              <div key={b.id} className="flex items-stretch bg-wav-field">
                <button
                  onClick={(e) => learn.setOpen({ param: b.param, name, row: e.currentTarget.getBoundingClientRect() })}
                  aria-label={`${name} follows ${sourceName(b.band)}. Change it`}
                  className="flex-1 min-w-0 flex flex-col gap-1 px-2 py-1.5 text-left hover:bg-wav-hover"
                >
                  <span className="text-[10px] text-white break-words">{name}</span>
                  <span className="flex justify-between gap-2 text-[9px] text-wav-text-2"><span className="min-w-0 truncate" style={{ color }}>{sourceName(b.band)}</span>{!isMoveBand(b.band) && <span className="shrink-0 tabular-nums">{amountToPercent(b.param, b.amount)}%</span>}</span>
                  <LiveBar band={b.band} color={color} name={name} />
                </button>
                <button onClick={() => learn.setAll(prev => prev.filter(x => x.id !== b.id))} title="Stop it" aria-label={`Stop ${name} reacting`} className="wav-tap w-7 shrink-0 flex items-center justify-center text-wav-text-3 hover:text-white"><X weight="bold" className="w-3 h-3" /></button>
              </div>
            );
          })}
        </div>
      )}
      {adding
        ? <AudioParamPicker startOpen value={firstKey()} gradientType={gradientType} activeEffects={activeEffects} onChange={(param) => { setAdding(false); learn.setAll(prev => (prev.some(b => b.param === param) ? prev : [...prev, firstReaction(param)])); learn.setOpen({ param, name: bindingLabel(param) }); }} />
        : <button onClick={() => setAdding(true)} className={choice(false, 'flex items-center justify-center gap-1')}><Plus weight="bold" className="w-3 h-3" /><span>Add a slider by name</span></button>}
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
    audioFileName, waveformData, audioFileMetadata,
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
    startMicVisualization, stopMicVisualization, onAudioFileClick, toggleTimeline,
    setZoomBeatEnabled, setShakeBeatEnabled, setContrastBeatEnabled, setPaletteBeatEnabled, setReduceFlash, setAudioHueDrift,
  } = actions;

  const BANDS = [
    { key: 'sub', label: 'Sub', hint: '~20-60Hz — kick drum fundamental', level: liveSubBassLevel, gain: subBassMultiplier, setGain: setSubBassMultiplier, beat: subBassBeatSync, setBeat: setSubBassBeatSync },
    { key: 'bass', label: 'Bass', hint: '~60-250Hz', level: liveBassLevel, gain: bassMultiplier, setGain: setBassMultiplier, beat: bassBeatSync, setBeat: setBassBeatSync },
    { key: 'mids', label: 'Mids', hint: '~250Hz-2kHz', level: liveMidsLevel, gain: midsMultiplier, setGain: setMidsMultiplier, beat: midsBeatSync, setBeat: setMidsBeatSync },
    { key: 'treble', label: 'Treble', hint: '~2-8kHz — hi-hats, snare crack, presence', level: liveTrebleLevel, gain: trebleMultiplier, setGain: setTrebleMultiplier, beat: trebleBeatSync, setBeat: setTrebleBeatSync },
  ];
  const anyBeat = BANDS.some(b => b.beat);
  // Sharing a tab's or the screen's sound needs a desktop browser (phones have no screen-share API).
  const canShareTabAudio = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function';
  const levels = { sub: liveSubBassLevel, mids: liveMidsLevel, treble: liveTrebleLevel, energy: Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel) };

  return (
    <>
      {/* Audiovisuals Section — single pill */}
      <div className="w-full flex mt-2.5">
        <div className="flex items-center justify-between flex-1 overflow-hidden">
          {/* Mic toggle, device select, upload, parameters — a flat row of 4
              equal-width segments with matching dividers between all of
              them. Previously the mic+device pair was nested in its own
              flex-[2] wrapper (mic and its chevron splitting that wrapper's
              2 units 50/50) while Upload and Parameters each sat at the
              outer level as flex-1 — same math on paper, but the nesting
              gave the mic/chevron pair its own separate padding box, which
              read as visually tighter/closer together than the other two.
              Flattening to one level removes that discrepancy. */}
          <button
            onClick={() => isMicActive ? stopMicVisualization() : startMicVisualization(selectedAudioDeviceId)}
            className="wav-choice flex-1 px-2 py-1.5 text-xs font-semibold transition-all text-white hover:bg-wav-hover flex items-center justify-center"
            title={IS_PLUGIN ? (isMicActive ? 'Stop listening to the track' : 'Listen to the track') : isMicActive ? 'Turn Mic Off' : 'Turn Mic On (A)'}
            aria-label={IS_PLUGIN ? (isMicActive ? 'Stop listening to the track' : 'Listen to the track') : isMicActive ? 'Turn Mic Off' : 'Turn Mic On'}
          >
            {isMicActive
              // Green while actual signal is coming through, so the mic
              // button doubles as a live "is it working" indicator instead
              // of only showing on/off state.
              ? <Microphone weight="regular" className={`w-4 h-4 transition-colors ${Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel) > 0.04 ? 'text-wav-ok' : ''}`} />
              : <MicrophoneSlash weight="regular" className="w-4 h-4" />}
          </button>
          {!IS_PLUGIN && (<>
          <div className="w-px h-4 bg-wav-line-strong flex-shrink-0" />
          {/* Device select — a Microphone icon alongside the caret ties this
              dropdown visually to the mic toggle next to it (previously
              just an unlabeled caret, easy to miss that it's an input-
              device picker rather than some other menu). */}
          <div className={`wav-tap relative flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-white transition-all ${isMicActive ? 'hover:bg-wav-hover' : 'opacity-40'}`}>
            {(isMicActive || canShareTabAudio) && (
              <select
                aria-label="Audio input device"
                value={selectedAudioDeviceId}
                onChange={(e) => {
                  setSelectedAudioDeviceId(e.target.value);
                  // startMicVisualization swaps devices in place (new
                  // stream acquired before the old one is torn down) — no
                  // separate stop+timeout step, which was flipping
                  // isMicActive off with no guarantee the restart landed.
                  startMicVisualization(e.target.value);
                }}
                title={selectedAudioDeviceId === TAB_AUDIO_ID ? 'Listening to a tab or screen. Pick an input.' : 'Select audio input'}
                className="absolute inset-0 opacity-0 cursor-pointer w-full"
              >
                {audioInputDevices.length === 0 && selectedAudioDeviceId !== TAB_AUDIO_ID && <option value="default">Default microphone</option>}
                {audioInputDevices.map(d => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Microphone ${d.deviceId.slice(0, 6)}`}
                  </option>
                ))}
                {canShareTabAudio && <option value={TAB_AUDIO_ID}>Tab or screen audio…</option>}
              </select>
            )}
            <span className="text-xs font-semibold whitespace-nowrap pointer-events-none">Input</span>
            <CaretDown weight="regular" className="w-4 h-4 pointer-events-none" />
          </div>
          </>)}
          <div className="w-px h-4 bg-wav-line-strong flex-shrink-0" />
          {/* Upload — labeled now (was a bare + with only a hover title),
              since a plus on its own next to a mic icon and a device
              dropdown read as another mic-related control rather than a
              separate "load a file instead" action. */}
          <button
            onClick={onAudioFileClick}
            className="wav-choice flex-1 px-2 py-1.5 text-xs font-semibold transition-all text-white hover:bg-wav-hover flex items-center justify-center gap-1"
            title="Load Audio File"
            aria-label="Load Audio File"
          >
            <span className="whitespace-nowrap">Upload</span>
            <Plus weight="regular" className="w-4 h-4 flex-shrink-0" />
          </button>
        </div>
      </div>

      <div className="px-3 pb-2 flex gap-1">
        <button onClick={toggleTimeline} className={choice(false, 'flex-1 flex items-center justify-center gap-1.5')} title="Looks and slider curves that follow a song (T)">
          <Waveform className="w-4 h-4" />Song timeline
        </button>
        <button onClick={() => setMetersOn(!isMetering)} aria-pressed={isMetering} className={choice(isMetering, 'flex-1 flex items-center justify-center gap-1.5')} title="Level, loudness and stereo of what is playing">
          <Gauge className="w-4 h-4" />Meters
        </button>
      </div>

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

      {/* Always open now — was gated behind its own dropdown toggle
          (Parameters button), which just added an extra click to reach
          the panel's main controls every time. */}
      <div className="w-full px-3 py-4 border-t border-wav-line-strong">
          <div className="flex flex-col gap-5">

                        {/* Auto Gain and Depth Layer have no UI controls — always on
                (see useAudioReactivity.ts's defaults and useSnapshot.ts,
                which now force both true regardless of what a saved
                snapshot/preset says). */}

            {/* Motion: the simple way. Whenever sound is arriving the picture moves with it, with no other switch to set. The faders and
                FX below are the finer controls on top of this. */}
            {isMetering && <Meters />}
            <BandLevels.Provider value={levels}><Reacting gradientType={gradientType} activeEffects={activeEffects} /></BandLevels.Provider>
            {IS_PLUGIN && <MacroControls />}
            <MotionControls />

            {/* Four bands. The bar is both the live level and the gain: drag it to set how hard the band reacts. */}
            <div className="flex gap-2.5 items-start overflow-hidden">
              {BANDS.map(b => (
                <div key={b.key} data-drag-row className="flex flex-col items-center gap-2 w-0 flex-1 min-w-0 px-2 pt-2.5 pb-3 bg-wav-field">
                  <div className="flex flex-col items-center leading-tight" title={b.hint}>
                    <span className="text-[10px] text-wav-text-2 font-medium">{b.label}</span>
                    <span className="text-[9px] text-wav-text-3 tabular-nums">{b.gain.toFixed(1)}×</span>
                  </div>
                  <BandMeter label={b.label} level={b.level} value={b.gain} onChange={b.setGain} height={92} />
                  <button onClick={() => b.setBeat(!b.beat)} aria-pressed={b.beat} title={`Pulse the picture on ${b.label.toLowerCase()} beats`} className={toggle(b.beat, 'w-full text-[9px] tracking-wide')}>BEAT</button>
                </div>
              ))}
            </div>

            {/* FX on Beat — previously only settable via Style Presets and
                Shuffle, with no manual control. Label sits on its own line
                (same pattern as the SUB/BASS/MIDS/TREBLE column headers
                above) so all four buttons get the full row width instead of
                splitting it with an inline label — "Contrast"/"Palette"
                were getting squeezed to the point of near-illegibility. */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <label className="text-[10px] text-wav-text-2 font-medium">FX on Beat</label>
                {!anyBeat && <span className="text-[9px] text-wav-text-3">Turn on BEAT for a band to use these</span>}
              </div>
              <div className={`flex gap-2 transition-opacity ${anyBeat ? '' : 'opacity-50'}`}>
                <button onClick={() => setZoomBeatEnabled(!zoomBeatEnabled)} title="Pulse zoom on beat" aria-pressed={zoomBeatEnabled} className={toggle(zoomBeatEnabled, 'flex-1')}>Zoom</button>
                <button onClick={() => setShakeBeatEnabled(!shakeBeatEnabled)} title="Shake on beat" aria-pressed={shakeBeatEnabled} className={toggle(shakeBeatEnabled, 'flex-1')}>Shake</button>
                <button onClick={() => setContrastBeatEnabled(!contrastBeatEnabled)} title="Pulse contrast on beat" aria-pressed={contrastBeatEnabled} className={toggle(contrastBeatEnabled, 'flex-1')}>Contrast</button>
                <button onClick={() => setPaletteBeatEnabled(!paletteBeatEnabled)} title="Shift palette on beat" aria-pressed={paletteBeatEnabled} className={toggle(paletteBeatEnabled, 'flex-1')}>Palette</button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="text-[10px] text-wav-text-2" title="Mutes shake, palette snaps, treble color flips, and softens and slows the contrast and zoom pulses">Reduce flashing</label>
                <Switch on={reduceFlash} onChange={setReduceFlash} label="Reduce flashing" />
              </div>
            </div>

            <button
              onClick={() => setShowMore(!showMore)} aria-expanded={showMore}
              className="flex items-center justify-between w-full pt-4 pb-1 border-t border-wav-line text-left"
            >
              <span className="text-[10px] text-wav-text-2 font-medium">More</span>
              <CaretDown weight="regular" className={`w-4 h-4 text-wav-text-3 transition-transform shrink-0 ${showMore ? 'rotate-180' : ''}`} />
            </button>
            {showMore && (<>
              <PitchControls />
              <MidiControls />
              <div className="flex flex-col gap-2.5">
              <SliderRow label="Color drift" title="While sound plays, the palette slowly turns through the hues. Turn it down to keep your colors exactly as you chose them." value={audioHueDrift} onChange={setAudioHueDrift} min={0} max={1} step={0.01} />
              <SliderRow rest={0} label="Noise floor" title="Steady background sound (room tone, a fan, a hissy mic) is ignored, so the picture settles in quiet passages and still moves on music, beats and voices. Raise it until a quiet room goes still." value={noiseFloor} onChange={setNoiseFloorValue} min={0} max={1} step={0.01} />
              <SliderRow rest={0} label="Sync delay" title="If the picture moves before you hear the sound (Bluetooth speakers or headphones, a TV, AirPlay), raise this until they line up. It can only delay the picture, never move it earlier." value={syncMs} onChange={setSyncMs} min={0} max={AUDIO_SYNC_MAX_MS} step={10} />
              </div>
            </>)}

          </div>
      </div>

      {/* Audio Waveform Display */}
      {audioFileName && waveformData.length > 0 && (
        <div className="w-full px-3 py-3 border-t border-wav-line-strong">
          <div className="w-full h-5 mb-1.5 flex items-center justify-between gap-0.5 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full h-px bg-wav-active"></div>
            </div>
            {waveformData.map((amplitude, index) => {
              const height = Math.max(1, amplitude * 17.5);
              const hue = (index / waveformData.length) * 360;
              return (
                <div key={index} className="flex-1 relative flex items-center justify-center">
                  <div
                    className="w-full rounded-sm"
                    style={{
                      height: `${height}px`,
                      background: `linear-gradient(to top, hsl(${hue}, 80%, 60%), hsl(${hue}, 90%, 70%))`,
                      opacity: 0.8
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-1">
            <div className="flex-1 min-w-0">
              <div className="text-white text-[9px] font-semibold truncate leading-tight">{audioFileName}</div>
              {audioFileMetadata && (
                <div className="text-wav-text-2 text-[8px] leading-tight">
                  {(audioFileMetadata.sampleRate / 1000).toFixed(1)} kHz • {Math.floor(audioFileMetadata.duration / 60)}:{String(Math.floor(audioFileMetadata.duration % 60)).padStart(2, '0')}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const AudioPanel = React.memo(AudioPanelInner);


// Motion level and tempo lock, with a live readout of what the engine hears.
function MotionControls() {
  const [level, setLevel] = useState<MotionLevel>(motionSettings.level);
  const [lock, setLock] = useState(motionSettings.tempoLock);
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick(n => n + 1), 250); return () => window.clearInterval(id); }, []);
  const m = audioMotion;
  const readout = level === 'off' ? 'Motion is off.'
    : !m.active ? 'Waiting for sound.'
    : lock && m.locked ? `${Math.round(m.bpm)} BPM, locked to the beat`
    : lock && m.bpm > 0 ? `${Math.round(m.bpm)} BPM, still finding the beat`
    : lock ? 'Listening for the tempo' : 'Moving with the energy';
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] text-wav-text-2 font-medium" title="Whenever sound is playing, the picture swells on the beat and speeds up with the energy">Motion</span>
      <ChoiceChips
        ariaLabel="Motion"
        options={MOTION_LEVELS.map(l => ({ id: l.id, label: l.label, title: l.id === 'off' ? 'No audio motion' : `${l.label} motion` }))}
        value={level}
        onChange={(v: MotionLevel) => { setLevel(v); setMotionSettings({ level: v }); }}
      />
      <div className="flex items-center justify-between gap-2">
        <label className="text-[10px] text-wav-text-2" title="Finds the tempo and keeps the motion in time with it, even between hits">Tempo lock</label>
        <Switch on={lock} onChange={(v: boolean) => { setLock(v); setMotionSettings({ tempoLock: v }); }} label="Tempo lock" />
      </div>
      <p className="text-[10px] text-wav-text-3">{readout}</p>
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
