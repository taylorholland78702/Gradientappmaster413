import React, { useEffect, useState } from 'react';
import { CaretDown, Plus, Microphone, MicrophoneSlash, Shuffle, X } from '@phosphor-icons/react';
import { findSource, sourcesOf, paramGroups, bindingLabel } from '../constants/modulationTree';
import { AudioParamPicker } from './AudioParamPicker';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { BandMeter } from './BandMeter';
import { AmountScrub } from './AmountScrub';
import { choice } from './choice';
import { Switch } from './Switch';
import { SliderRow } from './SliderRow';
import { ChoiceChips } from './choice';
import { MOTION_LEVELS, motionSettings, setMotionSettings, audioMotion, type MotionLevel } from '../utils/audioMotion';
import { TAB_AUDIO_ID } from '../constants/audioInput';
import { useLearn, AUDIO_PANEL_SOURCES, type LearnBand, BAND_LABELS as LEARN_LABELS, BAND_COLORS, NEW_BINDING_AMOUNT } from './LearnContext';
import { randomBindings } from '../utils/randomBindings';
import { usePitchMode, PITCH_MODES, audioPitch, type PitchMode } from '../utils/audioPitch';
import { MOVE_ENDS, isMoveBand, moveBand, parseMove, type MoveEnd } from '../utils/sliderMoves';
import { LFO_SHAPES, LFO_MIN_HZ, LFO_MAX_HZ, LFO_SYNC_RATES, parseLfo, lfoBand, lfoSyncBand, modLevel, roundHz, isLfoBand, type LfoShape } from '../utils/modSources';
import { getMidiValue, isMidiBand, useMidiState, enableMidi, disableMidi, armMidiLearn, cancelMidiLearn, parseMidi, midiBand, midiLabel } from '../utils/midiBus';
import { CAMERA_BANDS, CAMERA_BAND_LABELS, isCameraBand, getCameraValue, useCameraActive } from '../utils/cameraSignals';
import { useAudioSync, AUDIO_SYNC_MAX_MS } from '../hooks/useAudioSync';
import { useNoiseFloor } from '../hooks/useNoiseFloor';

const BAND_LABELS: Record<AudioBinding['band'], string> = {
  sub: 'Sub', mids: 'Mids', treble: 'Treble', energy: 'Energy',
};

// The source choices in the pickers: four audio bands, an LFO, or a MIDI control. A MIDI choice starts unset and is learned.
const sourceValue = (band: string): string => {
  if (isLfoBand(band)) return 'lfo';
  if (isMoveBand(band)) return 'move';
  const m = parseMidi(band);
  return m ? `midi-${m.kind}` : band;
};
const bandForSource = (value: string): string =>
  value === 'lfo' ? lfoBand('sine', 0.25)
    : value === 'midi-cc' ? midiBand('cc', null) : value === 'midi-note' ? midiBand('note', null) : value === 'midi-bend' ? midiBand('bend', null)
    : value;
const SourceOptions = () => (<>
  {Object.keys(BAND_LABELS).map(band => (<option key={band} value={band}>{BAND_LABELS[band as keyof typeof BAND_LABELS]}</option>))}
  <option value="lfo">LFO</option>
  <option value="midi-cc">MIDI knob</option>
  <option value="midi-note">MIDI key</option>
  <option value="midi-bend">MIDI pitch wheel</option>
  {CAMERA_BANDS.map(b => (<option key={b} value={b}>{CAMERA_BAND_LABELS[b]}</option>))}
</>);

// Beat controls: off is a quiet outline, on is filled with the same purple as the top of the level meters, so a lit
// control stands out without a wall of white blocks.
const toggle = (on: boolean, layout = '') =>
  `wav-choice px-1.5 text-[10px] transition-all ${layout} ${on ? 'bg-[#a855f7] text-white font-bold' : 'border border-wav-line bg-transparent text-wav-text-2 hover:bg-wav-hover'}`.replace(/\s+/g, ' ').trim();

// One-tap bindings for the active gradient's shared Scale / Speed.
const QUICK_BINDS: { label: string; target: 'scale' | 'speed'; band: AudioBinding['band']; amount: number }[] = [
  { label: 'Scale ← Bass', target: 'scale', band: 'sub', amount: 0.6 },
  { label: 'Scale ← Energy', target: 'scale', band: 'energy', amount: 0.5 },
  { label: 'Speed ← Mids', target: 'speed', band: 'mids', amount: 1 },
  { label: 'Speed ← Treble', target: 'speed', band: 'treble', amount: 1.2 },
];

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
  // The active gradient's own Scale/Speed modulation keys (styled gradients), for the quick-bind chips.
  quickBindKeys: { scale: string; speed: string } | null;
  gradientType: string | null;
  activeEffects: readonly string[];
}

export interface AudioPanelActions {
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
  setZoomBeatEnabled: (v: boolean) => void;
  setReduceFlash: (v: boolean) => void;
  setAudioHueDrift: (v: number) => void;
  setShakeBeatEnabled: (v: boolean) => void;
  setContrastBeatEnabled: (v: boolean) => void;
  setPaletteBeatEnabled: (v: boolean) => void;
  setAudioBindings: (updater: AudioBinding[] | ((prev: AudioBinding[]) => AudioBinding[])) => void;
}

interface AudioPanelProps {
  state: AudioPanelState;
  actions: AudioPanelActions;
}

// "Bind a slider": choosing a band starts learning; every slider in the app then binds to it with a touch (see
// LearnContext.tsx). Chips use the band's colour while learning, the same colour a bound slider's dot shows.
function LearnRow() {
  const learn = useLearn();
  const midi = useMidiState();
  if (!learn) return null;
  const pick = (band: LearnBand, on: boolean) => {
    if (!on && band === 'midi' && midi.status !== 'ready') void enableMidi();
    learn.setBand(on ? null : band);
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-[10px] text-wav-text-2 font-medium">Bind a slider</label>
        <span className="text-[9px] text-wav-text-3">{learn.band ? 'Now touch any slider' : 'Pick a source, then touch a slider'}</span>
      </div>
      <div className="flex gap-2" role="group" aria-label="Source to learn">
        {AUDIO_PANEL_SOURCES.map(band => {
          const on = learn.band === band;
          return (
            <button
              key={band}
              onClick={() => pick(band, on)}
              aria-pressed={on}
              className={`wav-choice flex-1 px-1.5 text-[10px] transition-all ${on ? 'text-black font-bold' : 'border border-wav-line bg-transparent text-wav-text-2 hover:bg-wav-hover'}`}
              style={on ? { background: BAND_COLORS[band] } : { boxShadow: `inset 0 -2px 0 ${BAND_COLORS[band]}` }}
            >{LEARN_LABELS[band]}</button>
          );
        })}
      </div>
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
    audioBindings, quickBindKeys, gradientType, activeEffects,
    zoomBeatEnabled, shakeBeatEnabled, contrastBeatEnabled, paletteBeatEnabled, reduceFlash,
  } = state;

  // The setting the next binding will drive (see AudioParamPicker); opens on the first setting of the gradient on screen.
  const [modParam, setModParam] = useState(() => {
    const src = findSource('gradient', gradientType ?? '') ?? sourcesOf('gradient')[0];
    return paramGroups(src)[0].params[0].param.key;
  });
  // The field follows the gradient on screen until a setting is picked by hand.
  useEffect(() => {
    const src = findSource('gradient', gradientType ?? '');
    if (src) setModParam(paramGroups(src)[0].params[0].param.key);
  }, [gradientType]);
  const [modBand, setModBand] = useState<AudioBinding['band']>('mids');
  // Modulation (the only thing behind this toggle) opens by default now —
  // the toggle itself stays, just for collapsing it back once open.
  const [showAdvanced, setShowAdvanced] = useState(true);

  const {
    setSelectedAudioDeviceId, setMicError,
    setAutoGainEnabled, setDepthLayerEnabled, setDepthLayerStrength, setBassMultiplier, setMidsMultiplier, setTrebleMultiplier,
    setSubBassMultiplier, setSubBassBeatSync, setAudioBindings,
    setBassBeatSync, setMidsBeatSync, setTrebleBeatSync,
    startMicVisualization, stopMicVisualization, onAudioFileClick,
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
  // The live level of whatever band a binding listens to, for the bar on its row.
  const hasLfo = audioBindings.some(b => isLfoBand(b.band) || isMoveBand(b.band) || isMidiBand(b.band) || isCameraBand(b.band));
  const cameraActive = useCameraActive();
  const [, lfoTick] = useState(0);
  useEffect(() => { if (!hasLfo) return; const id = window.setInterval(() => lfoTick(n => n + 1), 100); return () => window.clearInterval(id); }, [hasLfo]);
  const bandLevel = (band: AudioBinding['band']) =>
    isLfoBand(band) || isMoveBand(band) ? modLevel(band, { sub: 0, mids: 0, treble: 0, energy: 0 }, performance.now() / 1000) : isMidiBand(band) ? getMidiValue(band) : isCameraBand(band) ? getCameraValue(band) :
    band === 'sub' ? liveSubBassLevel : band === 'mids' ? liveMidsLevel : band === 'treble' ? liveTrebleLevel
      : Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel);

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
            title={isMicActive ? 'Turn Mic Off' : 'Turn Mic On (A)'}
            aria-label={isMicActive ? 'Turn Mic Off' : 'Turn Mic On'}
          >
            {isMicActive
              // Green while actual signal is coming through, so the mic
              // button doubles as a live "is it working" indicator instead
              // of only showing on/off state.
              ? <Microphone weight="regular" className={`w-4 h-4 transition-colors ${Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel) > 0.04 ? 'text-wav-ok' : ''}`} />
              : <MicrophoneSlash weight="regular" className="w-4 h-4" />}
          </button>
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
            <MotionControls />
            <PitchControls />
            <MidiControls />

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
              <SliderRow label="Color drift" title="While sound plays, the palette slowly turns through the hues. Turn it down to keep your colors exactly as you chose them." value={audioHueDrift} onChange={setAudioHueDrift} min={0} max={1} step={0.01} />
              <SliderRow label="Noise floor" title="Steady background sound (room tone, a fan, a hissy mic) is ignored, so the picture settles in quiet passages and still moves on music, beats and voices. Raise it until a quiet room goes still." value={noiseFloor} onChange={setNoiseFloorValue} min={0} max={1} step={0.01} />
              <SliderRow label="Sync delay" title="If the picture moves before you hear the sound (Bluetooth speakers or headphones, a TV, AirPlay), raise this until they line up. It can only delay the picture, never move it earlier." value={syncMs} onChange={setSyncMs} min={0} max={AUDIO_SYNC_MAX_MS} step={10} />
            </div>

            {/* Learn: pick a band, then touch any slider in the app to bind it. */}
            <LearnRow />

            {/* Advanced — Modulation (bind any slider to an audio band) is
                the most powerful and least-needed-by-default section, so
                it's opt-in rather than always taking up space. */}
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center justify-between w-full pt-4 pb-1 border-t border-wav-line text-left bg-transparent outline-none hover:bg-transparent active:bg-transparent focus:outline-none appearance-none"
            >
              <span className="text-[10px] text-wav-text-2 font-medium">Advanced</span>
              <CaretDown weight="regular" className={`w-4 h-4 text-wav-text-3 transition-transform shrink-0 ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>

            {showAdvanced && (
              /* Modulation — bind any slider in the app to an audio band.
                 Applied generically by param key in useCanvasDraw.ts, so
                 every entry in MODULATABLE_PARAMS works without a bind-icon
                 on each individual slider row. */
              <div className="flex flex-col gap-3">
                {/* Shuffle: a fresh random set of bindings, drawn only from the gradient and effects that are on. */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-wav-text-2">Bindings</span>
                  <button
                    onClick={() => setAudioBindings(randomBindings(gradientType, activeEffects))}
                    title="Replace the bindings with a random set for the gradient and effects that are on"
                    aria-label="Shuffle bindings"
                    className={`${toggle(false)} gap-1 shrink-0`}
                  >
                    <Shuffle weight="regular" className="w-3.5 h-3.5" />
                    <span>Shuffle</span>
                  </button>
                </div>
                {quickBindKeys && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] text-wav-text-2">Quick bind for this gradient</span>
                    <div className="flex flex-wrap gap-1">
                      {QUICK_BINDS.map(q => {
                        const param = quickBindKeys[q.target];
                        const existing = audioBindings.find(b => b.param === param && b.band === q.band);
                        return (
                          <button
                            key={q.label}
                            onClick={() => setAudioBindings(prev => existing
                              ? prev.filter(x => x.id !== existing.id)
                              : [...prev, { id: `${Date.now()}-${Math.random()}`, param, band: q.band, amount: q.amount }])}
                            aria-pressed={!!existing}
                            title={`${existing ? 'Remove' : 'Add'} a binding: ${q.label}`}
                            className={choice(!!existing)}
                          >
                            {q.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {audioBindings.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    {audioBindings.map((b) => {
                      const bindingName = bindingLabel(b.param);
                      return (
                        <div key={b.id} data-drag-row className="flex flex-col gap-2 bg-wav-field px-2 py-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[10px] text-white min-w-0 break-words">{bindingName}</span>
                            <button
                              onClick={() => setAudioBindings(prev => prev.filter(x => x.id !== b.id))}
                              className="relative wav-hit text-wav-text-3 hover:text-white transition-all shrink-0"
                              title="Remove binding"
                              aria-label="Remove binding"
                            >
                              <X weight="bold" className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Source for ${bindingName}`}
                            value={sourceValue(b.band)}
                            onChange={(e) => e.target.value !== 'move' && setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, band: bandForSource(e.target.value) } : x))}
                            className="text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-0.5 flex-shrink-0"
                          >
                            {isMoveBand(b.band) && <option value="move">Your move</option>}
                            <SourceOptions />
                          </select>
                          {isCameraBand(b.band) && !cameraActive && (
                            <span className="text-[10px] text-wav-text-3">Turn on Use camera in Effects, Photo.</span>
                          )}
                          {parseMidi(b.band) && parseMidi(b.band)!.kind !== 'bend' && (
                            <MidiLearnButton band={b.band} onLearned={(band) => setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, band } : x))} />
                          )}
                          {parseMove(b.band) && (() => {
                            const m = parseMove(b.band)!;
                            const set = (change: Partial<typeof m>) => setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, band: moveBand({ ...m, ...change }) } : x));
                            return (<>
                              <select aria-label={`How the move for ${bindingName} repeats`} value={m.end} onChange={(e) => set({ end: e.target.value as MoveEnd })} className="text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-0.5 flex-shrink-0">
                                {MOVE_ENDS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                              </select>
                              <input
                                type="number" min={0.3} max={60} step={0.5} value={m.seconds} aria-label={`Seconds the move for ${bindingName} takes`} title="How many seconds the move takes. More is slower."
                                onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 0.3) set({ seconds: v }); }}
                                className="w-12 text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-0.5 flex-shrink-0"
                              />
                            </>);
                          })()}
                          {parseLfo(b.band) && (() => {
                            const l = parseLfo(b.band)!;
                            return (<>
                              <select
                                aria-label={`LFO shape for ${bindingName}`}
                                value={l.shape}
                                onChange={(e) => setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, band: l.sync ? lfoSyncBand(e.target.value as LfoShape, l.sync) : lfoBand(e.target.value as LfoShape, l.hz) } : x))}
                                className="text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-0.5 flex-shrink-0"
                              >
                                {LFO_SHAPES.map(sh => <option key={sh.id} value={sh.id}>{sh.label}</option>)}
                              </select>
                              <select
                                aria-label={`LFO rate mode for ${bindingName}`}
                                value={l.sync ? String(l.sync) : 'free'}
                                title="Free runs at a set speed; the others lock to the music's tempo and make one cycle in that length of time (120 BPM until a tempo is heard)"
                                onChange={(e) => setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, band: e.target.value === 'free' ? lfoBand(l.shape, l.hz || 0.25) : lfoSyncBand(l.shape, Number(e.target.value)) } : x))}
                                className="text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-0.5 flex-shrink-0"
                              >
                                <option value="free">Hz</option>
                                {LFO_SYNC_RATES.map(r => <option key={r.cycles} value={String(r.cycles)}>{r.label}</option>)}
                              </select>
                              {!l.sync && (
                                <input
                                  type="number" min={LFO_MIN_HZ} max={LFO_MAX_HZ} step={0.05} value={l.hz}
                                  aria-label={`LFO rate in hertz for ${bindingName}`}
                                  title="How many times a second the LFO repeats"
                                  onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, band: lfoBand(l.shape, roundHz(v)) } : x)); }}
                                  className="w-12 text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-0.5 flex-shrink-0"
                                />
                              )}
                            </>);
                          })()}
                          {/* What it is doing right now: the band's live level times the amount. */}
                          <div className="flex-1 min-w-[48px] h-1.5 bg-wav-hover overflow-hidden" role="img" aria-label={`${bindingName} live drive`} title="Live drive: the band's level times the amount">
                            <div className={`h-full ${b.amount < 0 ? 'bg-wav-recording' : 'bg-wav-ok'}`} style={{ width: `${Math.min(100, bandLevel(b.band) * Math.abs(b.amount) * 100)}%` }} />
                          </div>
                          <AmountScrub value={b.amount} label={`Amount for ${bindingName}`} onChange={(v) => setAudioBindings(prev => prev.map(x => x.id === b.id ? { ...x, amount: v } : x))} title="Amount — multiplies the band's live level before adding it to the control's base value. Drag sideways to change." />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <AudioParamPicker value={modParam} onChange={setModParam} gradientType={gradientType} activeEffects={activeEffects} />
                <div className="flex items-center gap-1">
                  <select
                    aria-label="Modulation source"
                    value={sourceValue(modBand)}
                    onChange={(e) => setModBand(bandForSource(e.target.value))}
                    className="wav-tap text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-1 flex-shrink-0"
                  >
                    <SourceOptions />
                  </select>
                  <button
                    onClick={() => setAudioBindings(prev => [...prev, { id: `${Date.now()}-${Math.random()}`, param: modParam, band: modBand, amount: NEW_BINDING_AMOUNT }])}
                    className="relative wav-hit p-1 bg-wav-field text-white hover:bg-wav-hover transition-all flex-shrink-0"
                    title="Add modulation binding"
                    aria-label="Add modulation binding"
                  >
                    <Plus weight="bold" className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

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


// Learn button for a MIDI binding: press it, then move a knob or press a key on the controller. Shows what it is set to.
function MidiLearnButton({ band, onLearned }: { band: string; onLearned: (band: string) => void }) {
  const midi = useMidiState();
  const [armed, setArmed] = useState(false);
  useEffect(() => () => { if (armed) cancelMidiLearn(); }, [armed]);
  const m = parseMidi(band)!;
  const set = m.num !== null;
  const start = async () => {
    if (armed) { cancelMidiLearn(); setArmed(false); return; }
    if (midi.status !== 'ready') await enableMidi();
    setArmed(true);
    armMidiLearn((t) => { setArmed(false); onLearned(midiBand(m.kind === 'bend' ? t.kind : m.kind === 'note' ? 'note' : 'cc', t.num)); });
  };
  return (
    <button
      onClick={start}
      className={`text-[10px] px-1.5 py-0.5 border flex-shrink-0 transition-all ${armed ? 'bg-[#a855f7] border-[#a855f7] text-white animate-pulse' : 'border-wav-line text-white hover:bg-wav-hover'}`}
      title={m.kind === 'cc' ? 'Press, then move a knob or fader on your controller' : 'Press, then press a key on your controller'}
      aria-label={armed ? 'Listening for MIDI, press to cancel' : `Learn MIDI control (${midiLabel(band)})`}
    >{armed ? 'Listening…' : set ? midiLabel(band).replace('MIDI ', '') : 'Learn'}</button>
  );
}

// Turns MIDI input on and says what it can hear.
function MidiControls() {
  const midi = useMidiState();
  const on = midi.status === 'ready';
  const note = midi.status === 'unsupported' ? 'This browser has no MIDI. Use Chrome or Edge on a computer or Android phone.'
    : midi.status === 'denied' ? 'MIDI was blocked. Allow it for this site in the browser, then try again.'
    : on ? (midi.devices.length ? `Hearing ${midi.devices.join(', ')}` : 'On. Plug in a controller.')
    : 'Plug in a controller, turn on, then add a binding with the MIDI source and press Learn.';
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
