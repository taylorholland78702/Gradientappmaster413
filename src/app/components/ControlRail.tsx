import { IS_PLUGIN } from '../utils/pluginHost';
import { forwardRef, useRef } from 'react';
import { ArrowUUpLeft, Camera, Infinity as InfinityIcon, LockSimple, Shuffle, Stop, SpeakerHigh, StackSimple, FloppyDisk, ArrowsOut } from '@phosphor-icons/react';
import { isLookRow, type LookRow } from '../constants/lookRows';
import { holdsLabel, useHolds } from '../utils/shuffleHolds';

type TabId = 'gradients' | 'effects' | 'layers' | 'audio' | 'color' | 'presets';

export interface ControlRailProps {
  // Wordmark — click opens About. No drag handle any more: the rail is a
  // fixed docked sidebar on the left edge (phones have MobileBar instead),
  // not a repositionable floating panel.
  onWordmarkClick?: () => void;

  // Shuffle / Auto Shuffle
  handleWavClick: () => void;
  isWavPressed: boolean;
  isAutoShuffleOn: boolean;
  isNewPresetPending: boolean;
  autoShuffleIntervalSec: number;
  formatAutoShuffleInterval: (sec: number) => string;
  openAutoShufflePopover: (triggerEl?: HTMLElement | null) => void;
  /** Presets at full size: every gradient, effect and look, moving. */
  toggleBrowse: () => void;
  isBrowseOpen: boolean;
  toggleTimeline: () => void;
  openExportPopover: (triggerEl?: HTMLElement | null) => void;

  // Export
  toggleGifRecording: () => void;
  toggleFullscreenMode: () => void;
  isFinalizingGif: boolean;
  isRecordingGif: boolean;

  // Undo has a rail button; Redo is ⌘⇧Z only.
  undoLastChange: () => void;
  redoLastChange: () => void;
  /** The place of the last saved step: -1 when there is nothing to undo. */
  undoDepth: number;
  redoDepth: number;

  // Panel tabs
  activeTab: TabId | null;
  setActiveTab: (tab: TabId | null) => void;
  isMicActive: boolean;
  liveSubBassLevel: number;
  liveBassLevel: number;
  liveMidsLevel: number;
  liveTrebleLevel: number;
  audioEnergy: number;

  // Video recording
  isRecording: boolean;
  isEncoding: boolean;
  encodingProgress: number;
  // Starts a 4K take, or stops the one running.
  recordVideo: () => void;
}

/** What the one Save button does right now, for its label. */
export const captureName = (p: Pick<ControlRailProps, 'isRecording' | 'isEncoding' | 'encodingProgress' | 'isRecordingGif' | 'isFinalizingGif'>): string =>
  p.isEncoding ? `Encoding, ${p.encodingProgress} percent` : p.isFinalizingGif ? 'Finalizing GIF' : p.isRecording ? 'Stop recording' : p.isRecordingGif ? 'Stop GIF recording' : 'Save or record';

// Rendered at natural size, then enlarged as a whole by one number. The transform doesn't affect layout, so the <nav> gets the
// scaled width itself: that is what makes the picture's area start where the rail ends.
const DESKTOP_RAIL_SCALE = 1.3;
const DESKTOP_RAIL_CONTENT_W = 56;
const DESKTOP_RAIL_SCALED_W = Math.round(DESKTOP_RAIL_CONTENT_W * DESKTOP_RAIL_SCALE);

/**
 * Desktop's rail, everything together from the top: a new look (Shuffle, Auto Shuffle, Undo), the places to go (Presets, Look,
 * Audio), then Save and Fullscreen. Phones have MobileBar.
 */
export const ControlRail = forwardRef<HTMLElement, ControlRailProps>(function ControlRail(props, ref) {
  const {
    onWordmarkClick, handleWavClick, undoLastChange, undoDepth, isAutoShuffleOn, isNewPresetPending, autoShuffleIntervalSec, formatAutoShuffleInterval,
    openAutoShufflePopover, openExportPopover, isBrowseOpen, toggleGifRecording, toggleFullscreenMode, isFinalizingGif, isRecordingGif,
    activeTab, setActiveTab, isMicActive, liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel, audioEnergy,
    isRecording, isEncoding, encodingProgress, recordVideo,
  } = props;
  const isTaking = isRecording || isRecordingGif, saveName = captureName(props);
  const holds = useHolds();
  const isLookOpen = isLookRow(activeTab);
  // Look opens on the row it was last on.
  const lastRow = useRef<LookRow>('gradients');
  if (isLookRow(activeTab)) lastRow.current = activeTab;

  const iconCls = 'w-[19px] h-[19px]';
  const btn = (on: boolean) => `w-full h-[49px] flex flex-col items-center justify-center gap-1 flex-shrink-0 transition-colors disabled:text-wav-text-3 ${on ? 'wav-on' : 'text-white enabled:hover:bg-wav-hover'}`;
  const label = (text: string) => <span className="text-[9px] leading-none">{text}</span>;
  const isHearing = Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel, audioEnergy) > 0.04;

  const divider = <span aria-hidden="true" className="w-8 h-px my-1 bg-wav-line-strong flex-shrink-0" />;
  const every = isAutoShuffleOn ? formatAutoShuffleInterval(autoShuffleIntervalSec) : '';

  // InteractiveGradient doesn't mount this while the controls are hidden (H), so there is no collapsed state.
  return (
    <nav
      ref={ref}
      data-role="panel"
      aria-label="wāv controls"
      style={{ width: DESKTOP_RAIL_SCALED_W }}
      // Docked flush to the left edge, full height; scrolls inside itself on a short window.
      className="flex-shrink-0 h-full pointer-events-auto bg-wav-surface border-r border-wav-line-strong overflow-y-auto overflow-x-hidden"
    >
    <div
      className="flex flex-col items-center origin-top-left"
      style={{ transform: `scale(${DESKTOP_RAIL_SCALE})`, width: DESKTOP_RAIL_CONTENT_W, minHeight: `${100 / DESKTOP_RAIL_SCALE}%` }}
    >
      {/* Wordmark: click opens About. Each letter drops in in turn (.wav-letter-reveal in index.css). */}
      <button
        onClick={onWordmarkClick}
        className="wav-wordmark w-full h-[52px] flex items-center justify-center flex-shrink-0 text-white font-black select-none leading-none"
        style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20 }}
        title="About wāv"
        aria-label="About wāv"
      >
        {['w', 'ā', 'v'].map((letter, i) => (
          <span key={letter} className="wav-letter-reveal" style={{ display: 'inline-block', animationDelay: `${i * 80}ms` }}>{letter}</span>
        ))}
      </button>

      <button
        onClick={handleWavClick} className={`${btn(false)} relative`}
        title={holds.size ? `Shuffle, keeping ${holdsLabel(holds)} (Shift+W)` : 'Shuffle (Shift+W)'}
        aria-label={holds.size ? `Shuffle, keeping ${holdsLabel(holds)}` : 'Shuffle to a new look'}
      >
        <Shuffle className={iconCls} />{label('Shuffle')}
        {holds.size > 0 && <LockSimple aria-hidden="true" weight="fill" className="absolute top-1.5 right-2.5 w-2.5 h-2.5" />}
      </button>
      <button
        onClick={e => openAutoShufflePopover(e.currentTarget)} aria-pressed={isAutoShuffleOn} disabled={isNewPresetPending} className={btn(isAutoShuffleOn)}
        title={isAutoShuffleOn ? `Auto Shuffle: a new look every ${every} (⌥⇧W turns it off)` : 'Auto Shuffle: a new look on a timer (⌥⇧W), and what Shuffle keeps'}
        aria-label="Auto Shuffle settings"
      >
        <InfinityIcon className={iconCls} />{label(isAutoShuffleOn ? every : 'Auto')}
      </button>
      <button onClick={undoLastChange} disabled={undoDepth < 0} title="Undo (⌘Z)" aria-label="Undo" className={btn(false)}>
        <ArrowUUpLeft className={iconCls} />{label('Undo')}
      </button>
      {divider}

      <button onClick={() => setActiveTab(activeTab === 'presets' ? null : 'presets')} aria-pressed={activeTab === 'presets' || isBrowseOpen} title="Presets: your looks, ready-made looks and blends (P)" aria-label="Presets tab" className={btn(activeTab === 'presets' || isBrowseOpen)}>
        <FloppyDisk className={iconCls} />{label('Presets')}
      </button>
      <button onClick={() => setActiveTab(isLookOpen ? null : lastRow.current)} aria-pressed={isLookOpen} title="Look: the gradient (G), its color (C), effects (F) and layers (Y)" aria-label="Look tab" className={btn(isLookOpen)}>
        <StackSimple className={iconCls} />{label('Look')}
      </button>
      <button onClick={() => setActiveTab(activeTab === 'audio' ? null : 'audio')} aria-pressed={activeTab === 'audio'} title="Audio (A)" aria-label="Audio tab" className={btn(activeTab === 'audio')}>
        {/* While the microphone is on: green when it hears something, red when it doesn't. */}
        <SpeakerHigh className={`${iconCls} transition-colors ${isMicActive ? (isHearing ? 'text-wav-ok' : 'text-wav-recording') : ''}`} />{label('Audio')}
      </button>

      {divider}

      {/* One way to save. While a video or GIF is being recorded it is the stop button. */}
      <button
        onClick={(e) => { if (isRecording) recordVideo(); else if (isRecordingGif) toggleGifRecording(); else openExportPopover(e.currentTarget); }}
        disabled={isEncoding || isFinalizingGif}
        className={btn(false)}
        title={isEncoding || isFinalizingGif || isTaking ? saveName : 'Save & share: image, video, GIF or link (S saves an image right away, V records)'}
        aria-label={saveName}
      >
        {isEncoding ? <span className="h-[19px] flex items-center text-[11px] font-semibold tabular-nums">{encodingProgress}%</span>
          : isFinalizingGif ? <span className="w-[19px] h-[19px] rounded-full border-2 border-wav-line-strong border-t-white animate-spin" />
          : isTaking ? <Stop weight="fill" className={`${iconCls} text-wav-recording`} />
          : <Camera className={iconCls} />}
        {label(isEncoding || isFinalizingGif ? 'Saving' : isTaking ? 'Stop' : 'Save')}
      </button>
      <button
        onClick={toggleFullscreenMode}
        className={btn(false)}
        title={IS_PLUGIN ? 'Hide the controls (move the pointer to bring them back)' : 'Fullscreen — hide the controls and fill the screen (Shift+H; Esc to come back)'}
        aria-label="Fullscreen"
      >
        <ArrowsOut className={iconCls} />{label(IS_PLUGIN ? 'Hide' : 'Fullscreen')}
      </button>
    </div>
    </nav>
  );
});
