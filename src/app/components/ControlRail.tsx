import { IS_PLUGIN } from '../utils/pluginHost';
import React, { forwardRef } from 'react';
import { Camera, Stop, Gradient, MagicWand, SpeakerHigh, Palette, StackSimple, FloppyDisk, ArrowsOut } from '@phosphor-icons/react';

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

  // Undo / Redo — reachable via ⌘Z/⌘⇧Z only, not a rail button.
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

// Short centered hairline between rail groups.
const RailSep = () => <div className="w-5 h-px bg-wav-line-strong my-0.5 flex-shrink-0" />;

const railBtnBase = 'w-[30px] h-[30px] rounded-[8px] flex items-center justify-center flex-shrink-0 transition-all';

// Desktop rail is rendered at its normal (mobile-matching) size, then
// visually scaled up 30% as a whole via CSS transform — a single knob
// that enlarges every button/icon/gap uniformly without needing to hand-
// tune a second set of size classes throughout this file. The transform
// doesn't affect layout sizing on its own
// (a scaled element keeps contributing its original box to its parent's
// layout), so the outer <nav> gets an explicit width equal to the scaled
// footprint instead of relying on auto-sizing — that's what makes the
// canvas area actually reflow to the enlarged rail's real visual size.
const DESKTOP_RAIL_SCALE = 1.3;
const DESKTOP_RAIL_CONTENT_W = 38; // px-1 (8px) + one 30px button
const DESKTOP_RAIL_SCALED_W = Math.round(DESKTOP_RAIL_CONTENT_W * DESKTOP_RAIL_SCALE);
// Desktop wordmark box height (pre-scale px) — also used by ControlDrawer's
// header row so the two share this exact number and their vertical centers
// land at the same Y (see the wordmark button's own comment for why).
export const WORDMARK_BOX_H = 91;

/**
 * The left-edge icon rail replacing the old draggable 3-row card. Every
 * panel is here, then Save and Fullscreen. Shuffle is over the picture
 * (ShuffleDock). Desktop only: phones have the six-button MobileBar.
 */
export const ControlRail = forwardRef<HTMLElement, ControlRailProps>(function ControlRail(props, ref) {
  const {
    onWordmarkClick,
    openExportPopover, isBrowseOpen, toggleGifRecording, toggleFullscreenMode, isFinalizingGif, isRecordingGif,
    activeTab, setActiveTab, isMicActive, liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel, audioEnergy,
    isRecording, isEncoding, encodingProgress, recordVideo,
  } = props;

  const tabBtnClass = (tab: TabId) =>
    `${railBtnBase} ${activeTab === tab ? 'bg-wav-active text-white' : 'text-white hover:bg-wav-hover hover:text-white'}`;

  const iconCls = 'w-[19px] h-[19px]';
  const isTaking = isRecording || isRecordingGif, saveName = captureName(props);

  // No collapsed state any more — InteractiveGradient.tsx doesn't mount
  // ControlRail/ControlDrawer at all while isControlsVisible is false, so
  // pressing H hides the entire dock (rail + drawer) outright, handing
  // that full width/height back to the canvas. No in-rail button for this
  // any more either (H is the only way, both to hide and to bring it
  // back) — see the InteractiveGradient.tsx keydown handler.
  return (
    <nav
      ref={ref}
      data-role="panel"
      aria-label="wāv controls"
      style={{ width: DESKTOP_RAIL_SCALED_W }}
      // Docked flush to the left edge, full height; scrolls inside itself on a short window.
      className="flex-shrink-0 h-full pointer-events-auto bg-wav-surface overflow-y-auto overflow-x-hidden"
    >
    {/* 1.3x scale wrapper — see DESKTOP_RAIL_SCALE comment
        above. Rendered at natural size and blown up as a whole so every
        button/icon/gap enlarges uniformly. */}
    <div
      className="flex flex-col items-center gap-1.5 px-1 pt-0.5 pb-1.5 origin-top-left"
      style={{ transform: `scale(${DESKTOP_RAIL_SCALE})`, width: DESKTOP_RAIL_CONTENT_W }}
    >
      {/* Wordmark — click opens About. Stacked w/ā/v (rather than the
          single "w" this used to show) since the rail is a slim strip with
          more room to spare vertically than horizontally — the SVG
          wordmark still appears once, inside the About panel itself.
          Fixed height (WORDMARK_BOX_H, matching ControlDrawer's header)
          so its vertical center lines up with the drawer's own tab-label
          text next to it — both sit under the same top inset (this
          button under the rail's own py-2, the header under its own
          matching pt-2) and share this same box height, so their centers
          land at the same Y without needing to measure anything at
          runtime. */}
      <button
        onClick={onWordmarkClick}
        className="wav-wordmark rounded-[8px] flex flex-col items-center justify-center flex-shrink-0 text-white font-black select-none leading-none w-[30px] mb-0.5"
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 30,
          height: WORDMARK_BOX_H,
        } as React.CSSProperties}
        title="About wāv"
        aria-label="About wāv"
      >
        {/* Explicit lineHeight on each line (rather than relying on the
            font's own metrics) — "ā"'s macron gives it a taller natural
            glyph box than the plain "w"/"v", which without this made the
            3-line stack's spacing visibly uneven between rows. Leading is
            deliberately asymmetric: looser between w/ā, tighter between
            ā/v, rather than one uniform gap throughout. Each letter
            drops in in turn (.wav-letter-reveal in index.css). */}
        <>
          <span className="wav-letter-reveal" style={{ display: 'block', lineHeight: '29px', animationDelay: '0ms' }}>w</span>
          <span className="wav-letter-reveal" style={{ display: 'block', lineHeight: '29px', marginTop: -6, animationDelay: '80ms' }}>ā</span>
          <span className="wav-letter-reveal" style={{ display: 'block', lineHeight: '29px', marginTop: -11, animationDelay: '160ms' }}>v</span>
        </>
      </button>

      <button onClick={() => setActiveTab(activeTab === 'presets' ? null : 'presets')} title="Presets: scenes, saved looks and blends (P)" aria-label="Presets tab" className={`${railBtnBase} ${activeTab === 'presets' || isBrowseOpen ? 'bg-wav-active text-white' : 'text-white hover:bg-wav-hover'}`}>
        <FloppyDisk weight="regular" className={iconCls} />
      </button>
      <button onClick={() => setActiveTab(activeTab === 'gradients' ? null : 'gradients')} title="Gradient (G)" aria-label="Gradient tab" className={tabBtnClass('gradients')}>
        <Gradient weight="regular" className={iconCls} />
      </button>
      <button onClick={() => setActiveTab(activeTab === 'effects' ? null : 'effects')} title="Effects (F)" aria-label="Effects tab" className={tabBtnClass('effects')}>
        <MagicWand weight="regular" className={iconCls} />
      </button>
      <button onClick={() => setActiveTab(activeTab === 'layers' ? null : 'layers')} title="Layers: a second scene, text and a logo (Y)" aria-label="Layers tab" className={tabBtnClass('layers')}>
        <StackSimple weight="regular" className={iconCls} />
      </button>
      <button onClick={() => setActiveTab(activeTab === 'audio' ? null : 'audio')} title="Audio (A)" aria-label="Audio tab" className={tabBtnClass('audio')}>
        <SpeakerHigh
          weight="regular"
          // Was `wav-audio-signal-ok`/`-none` — those classes only ever
          // applied color via a `.control-panel` ancestor selector, and no
          // element in the tree carries that class any more (dropped along
          // with the old light-theme panel this component replaced), so
          // this silently did nothing. Plain Tailwind classes here instead.
          className={`${iconCls} transition-colors ${isMicActive
            ? (Math.max(liveSubBassLevel, liveBassLevel, liveMidsLevel, liveTrebleLevel, audioEnergy) > 0.04 ? 'text-wav-ok' : 'text-wav-recording')
            : ''}`}
        />
      </button>
      <button onClick={() => setActiveTab(activeTab === 'color' ? null : 'color')} title="Color (C)" aria-label="Color tab" className={tabBtnClass('color')}>
        <Palette weight="regular" className={iconCls} />
      </button>

      <RailSep />

      {/* One way to save. While a video or GIF is being recorded it is the stop button. */}
      <button
        onClick={(e) => { if (isRecording) recordVideo(); else if (isRecordingGif) toggleGifRecording(); else openExportPopover(e.currentTarget); }}
        disabled={isEncoding || isFinalizingGif}
        className={`${railBtnBase} text-white hover:bg-wav-hover`}
        title={isEncoding || isFinalizingGif || isTaking ? saveName : 'Save & share: image, video, GIF or link (S saves an image right away, V records)'}
        aria-label={saveName}
      >
        {isEncoding ? <span className="text-[9px] font-semibold tabular-nums">{encodingProgress}%</span>
          : isFinalizingGif ? <span className="w-4 h-4 rounded-full border-2 border-wav-line-strong border-t-white animate-spin" />
          : isTaking ? <Stop weight="fill" className={`${iconCls} text-wav-recording`} />
          : <Camera weight="regular" className={iconCls} />}
      </button>
      <button
        onClick={toggleFullscreenMode}
        className={`${railBtnBase} text-white hover:bg-wav-hover`}
        title={IS_PLUGIN ? 'Hide the controls (move the pointer to bring them back)' : 'Fullscreen — hide the controls and fill the screen (Shift+H; Esc to come back)'}
        aria-label="Fullscreen"
      >
        <ArrowsOut weight="regular" className={iconCls} />
      </button>
    </div>
    </nav>
  );
});
