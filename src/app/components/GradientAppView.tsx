import type { FeaturePlace } from '../constants/features';
import type { TabId } from '../constants/lookRows';
import { ListenChip } from './ListenChip';
import { loadModelFile } from './ModelRows';
import { isModelName } from '../utils/meshFile';
import { MODEL_GRADIENTS } from '../utils/layers';
import { ShowControls } from './ShowControls';
import { IS_PLUGIN } from '../utils/pluginHost';
import { openOnVideo, openSaveOn } from './ExportPopout';
import type { BlendPanelProps } from './BlendPanel';
import type { RecentLook } from '../utils/recentLooks';
import type { HandoffLook } from '../utils/handoff';
import { useFitBesidePanel } from '../hooks/useFitBesidePanel';
import { useKeepAwakeLock } from '../hooks/useKeepAwake';
import { FlashWarning } from './FlashWarning';
import { IS_EMBED } from '../constants/displayMode';
import React from 'react';
import { VideoResultDialog, type VideoResult } from './VideoResultDialog';
import type { ChangeEvent, ComponentProps, MouseEvent as ReactMouseEvent, MutableRefObject, SetStateAction, TouchEvent, WheelEvent } from 'react';
import { ControlDrawer, DESKTOP_DRAWER_SCALED_W } from './ControlDrawer';
import type { SongTimelineProps } from './SongTimeline';
import type { PopoverMode } from '../hooks/usePopoutAnchor';
import type { SheetHeights } from '../utils/sheet';
import { MobileBar, WavButton, WAV_STRIP_H } from './MobileBar';
import { ControlRail } from './ControlRail';
import { NoticeToast } from './NoticeToast';
import { RailPopouts } from './RailPopouts';
import { WavHint } from './WavHint';
import { AboutPanel } from './AboutPanel';

// Loaded when it is first opened: it knows the address of every moving preview.
const SongTimeline = React.lazy(() => import('./SongTimeline'));
const SceneBrowser = React.lazy(() => import('./SceneBrowser'));
import type { ExportAspect, ExportSize } from '../constants/exportOptions';

// The app's markup: the full-bleed canvas, the dock (control rail and drawer), hidden file inputs, hint, popouts and About. All state and handlers come in as props. Moved out of InteractiveGradient unchanged.
export interface GradientAppViewParams {
  aboutDialogRef: MutableRefObject<HTMLDivElement>;
  activeTab: TabId;
  audioFile: string;
  audioPanelActions: ComponentProps<typeof ControlDrawer>['audioActions'];
  audioPanelState: ComponentProps<typeof ControlDrawer>['audioState'];
  audioRef: MutableRefObject<HTMLAudioElement>;
  autoShuffleIntervalSec: number;
  autoShufflePopoverAnchor: { top?: number; bottom?: number; left: number; width: number; height?: number; };
  autoShufflePopoverRef: MutableRefObject<HTMLDivElement>;
  timeline: Omit<SongTimelineProps, 'left'> | null;
  canvasRef: MutableRefObject<HTMLCanvasElement>;
  containerRef: MutableRefObject<HTMLDivElement>;
  shuffleOne: ComponentProps<typeof ControlDrawer>['shuffleOne'];
  controlDrawerTabProps: Omit<ComponentProps<typeof ControlDrawer>['tabProps'], 'combine' | 'openFullSize'>;
  controlRailProps: Omit<ComponentProps<typeof ControlRail>, 'ref'>;
  openMorePopover: (triggerEl?: HTMLElement | null) => void;
  pickRecentLook: (look: RecentLook) => void;
  makeVariations: () => void;
  blendProps: Omit<BlendPanelProps, 'openRecord' | 'isTaking'>;
  pickVariation: (index: number) => void;
  openGesturesPopover: () => void;
  copiedKey: string;
  copyText: (key: string, text: string) => Promise<void>;
  currentPlayerUrl: () => string;
  getHandoffLook: () => HandoffLook;
  dismissWavHint: () => void;
  drawerRef: MutableRefObject<HTMLDivElement>;
  exportAsPNG: (mode?: "download" | "preview") => Promise<void>;
  saveWallpaper: () => Promise<void>;
  exportAspect: "screen" | "1:1" | "4:5" | "16:9" | "9:16";
  exportSize: "screen" | "1080" | "4k" | "8k";
  videoSize: "4k" | "8k";
  setVideoSize: (v: "4k" | "8k") => void;
  videoTarget: "screen" | "ig-square" | "ig-portrait" | "reel";
  setVideoTarget: (v: "screen" | "ig-square" | "ig-portrait" | "reel") => void;
  takeLength: 0 | 15 | 30 | 60 | 90;
  setTakeLength: (v: 0 | 15 | 30 | 60 | 90) => void;
  audioHasSource: boolean;
  fadeIn: number; setFadeIn: (v: number) => void; fadeOut: number; setFadeOut: (v: number) => void;
  startTrackTake: () => Promise<void>; hasTrackFile: boolean;
  getAudioAnalyser: () => AnalyserNode | null;
  audioOffset: number;
  setAudioOffset: (v: number) => void;
  fileInputRef: MutableRefObject<HTMLInputElement>;
  handleFileUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  handleMouseDown: (e: ReactMouseEvent<HTMLCanvasElement>) => void;
  handleMouseMove: (e: ReactMouseEvent<HTMLCanvasElement>) => void;
  handleMouseUp: () => void;
  handlePhotoFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleTouchCancel: () => void;
  handleTouchEnd: (e: TouchEvent<HTMLCanvasElement>) => void;
  handleTouchMove: (e: TouchEvent<HTMLCanvasElement>) => void;
  handleTouchStart: (e: TouchEvent<HTMLCanvasElement>) => void;
  handleWheel: (e: WheelEvent<HTMLCanvasElement>) => void;
  hasRevealed: boolean;
  isAboutOpen: boolean;
  isAutoShuffleOn: boolean;
  isControlsVisible: boolean;
  showControls: () => void;
  isDisplayLinkCopied: boolean;
  isMobile: boolean;
  isRecording: boolean;
  sheet: SheetHeights;
  motionDenied: boolean;
  panelRef: MutableRefObject<HTMLElement>;
  photoInputRef: MutableRefObject<HTMLInputElement>;
  popoverMode: PopoverMode;
  railRect: { top: number; left: number; right: number; bottom: number; width: number; height: number; };
  savePreview: { url: string; blob: Blob; name: string; };
  videoResult: VideoResult | null;
  reduceFlash: boolean;
  setReduceFlash: (on: boolean) => void;
  loadAudioFile: (file: File) => void;
  clearVideoResult: () => void;
  setAutoShuffleIntervalSec: (sec: number) => void;
  setAutoShufflePopoverAnchor: (value: SetStateAction<{ top?: number; bottom?: number; left: number; width: number; height?: number; }>) => void;
  setExportAspect: (v: ExportAspect) => void;
  setExportSize: (v: ExportSize) => void;
  setIsAboutOpen: (value: SetStateAction<boolean>) => void;
  setIsAutoShuffleOn: (value: SetStateAction<boolean>) => void;
  setSavePreview: (value: SetStateAction<{ url: string; blob: Blob; name: string; }>) => void;
  shakeEnabled: boolean;
  shakeWrapperRef: MutableRefObject<HTMLDivElement>;
  showWavHint: boolean;
  startVideoTake: () => Promise<void>;
  tiltEnabled: boolean;
  toggleMotion: (kind: "shake" | "tilt") => Promise<void>;
}

export function GradientAppView(p: GradientAppViewParams) {
  useKeepAwakeLock();
  const { saveWallpaper, aboutDialogRef, activeTab, audioFile, audioPanelActions, audioPanelState, audioRef, autoShuffleIntervalSec, autoShufflePopoverAnchor, autoShufflePopoverRef, canvasRef, containerRef, controlDrawerTabProps, controlRailProps, openMorePopover, pickRecentLook, makeVariations, pickVariation, blendProps, openGesturesPopover, copiedKey, copyText, currentPlayerUrl, getHandoffLook, dismissWavHint, drawerRef, exportAsPNG, exportAspect, exportSize, videoSize, setVideoSize, videoTarget, setVideoTarget, takeLength, setTakeLength, audioOffset, setAudioOffset, fadeIn, setFadeIn, fadeOut, setFadeOut, startTrackTake, hasTrackFile, audioHasSource, getAudioAnalyser, fileInputRef, handleFileUpload, handleMouseDown, handleMouseMove, handleMouseUp, handlePhotoFileChange, handleTouchCancel, handleTouchEnd, handleTouchMove, handleTouchStart, handleWheel, hasRevealed, isAboutOpen, isAutoShuffleOn, showControls, isControlsVisible, isDisplayLinkCopied, isMobile, isRecording, sheet, motionDenied, panelRef, photoInputRef, popoverMode, railRect, savePreview, videoResult, clearVideoResult, reduceFlash, setReduceFlash, loadAudioFile, setAutoShuffleIntervalSec, setAutoShufflePopoverAnchor, setExportAspect, setExportSize, setIsAboutOpen, setIsAutoShuffleOn, setSavePreview, shakeEnabled, shakeWrapperRef, showWavHint, startVideoTake, tiltEnabled, toggleMotion } = p;
  // Dropping an audio file anywhere on the page loads it and starts the music. A 3D model becomes the picture.
  const [isDraggingAudio, setIsDraggingAudio] = React.useState(false);
  const dragDepth = React.useRef(0);
  const hasAudioFile = (e: React.DragEvent) => [...e.dataTransfer.items].some(i => i.kind === 'file' && (i.type === '' || i.type.startsWith('audio/') || i.type.startsWith('model/')));
  const dropHandlers = {
    onDragEnter: (e: React.DragEvent) => { if (!hasAudioFile(e)) return; e.preventDefault(); dragDepth.current += 1; setIsDraggingAudio(true); },
    onDragOver: (e: React.DragEvent) => { if (hasAudioFile(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } },
    onDragLeave: () => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (dragDepth.current === 0) setIsDraggingAudio(false); },
    onDrop: (e: React.DragEvent) => {
      dragDepth.current = 0; setIsDraggingAudio(false);
      const model = [...e.dataTransfer.files].find(f => isModelName(f.name)), tabs = controlDrawerTabProps;
      if (model) {
        e.preventDefault();
        void loadModelFile(model, tabs).then(worked => { if (worked && !MODEL_GRADIENTS.includes(tabs.gradientType)) tabs.setGradientType('model3d'); });
        return;
      }
      const file = [...e.dataTransfer.files].find(f => f.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|aif|aiff)$/i.test(f.name));
      if (!file) return;
      e.preventDefault();
      loadAudioFile(file);
    },
  };

  // Titles are placed on the whole picture, so Layers shows all of it.
  useFitBesidePanel(activeTab === 'layers' && isControlsVisible, isMobile, shakeWrapperRef, containerRef);

  // The places Find and "Every feature" can go to that aren't in the panel.
  const leave = (place: FeaturePlace) => {
    const r = controlRailProps;
    if (place === 'saveImage' || place === 'saveVideo' || place === 'saveShare') { openSaveOn(place === 'saveImage' ? 'image' : place === 'saveVideo' ? 'video' : 'share'); r.openExportPopover(); }
    else if (place === 'auto') r.openAutoShufflePopover();
    else if (place === 'about') r.onWordmarkClick?.();
    else if (place === 'fullSize') r.toggleBrowse?.();
    else if (place === 'timeline') r.toggleTimeline?.();
    else if (place === 'fullscreen') r.toggleFullscreenMode();
    else if (place === 'shuffle') r.handleWavClick();
  };

  const dock = (
    <div
      data-role="dock"
      className={isMobile ? 'relative flex-shrink-0 w-full flex flex-col' : 'flex-shrink-0 h-full flex flex-row'}
    >
      {!isMobile && (
        <ControlRail ref={panelRef} {...controlRailProps} />
      )}

      <ControlDrawer
        ref={drawerRef}
        activeTab={activeTab}
        isMobile={isMobile}
        sheet={sheet}
        onClose={() => controlRailProps.setActiveTab(null)}
        onOpenRow={controlRailProps.setActiveTab}
        onLeave={leave}
        shuffleOne={p.shuffleOne}
        tabProps={{
          ...controlDrawerTabProps, openFullSize: controlRailProps.toggleBrowse,
          combine: { blendProps, openRecord: () => { openOnVideo(); controlRailProps.openExportPopover(); }, makeVariations, pickVariation, isTaking: controlRailProps.isRecording || controlRailProps.isRecordingGif },
        }}
        audioState={audioPanelState}
        audioActions={audioPanelActions}
      />

      {/* An open sheet sits right on the bar, so the strip steps aside for it. */}
      {isMobile && !activeTab && !IS_EMBED && !autoShufflePopoverAnchor && !isAboutOpen && <WavButton onOpen={openMorePopover} />}

      {isMobile && (
        <MobileBar
          ref={panelRef} {...controlRailProps}
          openPopout={autoShufflePopoverAnchor ? popoverMode : null}
        />
      )}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 overflow-hidden flex ${IS_EMBED ? 'pointer-events-none' : 'bg-black'}`}
      {...dropHandlers}
      style={{ flexDirection: isMobile ? 'column' : 'row' }}
      ref={containerRef}
    >
      {/* Canvas renders full-bleed behind the dock (fixed, out of flex flow)
          so the dock's translucent background genuinely shows the gradient
          through it, instead of just the root's opaque black. */}
      <main ref={shakeWrapperRef} className="fixed inset-0 z-0" aria-label="Gradient canvas">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Animated gradient artwork"
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchCancel}
          onTouchMove={handleTouchMove}
          onWheel={handleWheel}
          className="w-full h-full"
          style={{ touchAction: IS_EMBED ? 'auto' : 'none', opacity: hasRevealed ? 1 : 0, transition: 'opacity 900ms ease-out' }}
        />
      </main>
      {!isMobile && isControlsVisible && <div className="relative z-10 flex-shrink-0">{dock}</div>}
      {/* Pure flex spacer — no content, so it must not intercept pointer
          events. Without pointer-events-none, this (relative, DOM-order
          after the canvas's fixed z-0 wrapper) painted above the canvas
          across the entire non-dock area and silently swallowed every
          click/drag meant for it in desktop layout. */}
      <div className="relative flex-1 min-w-0 min-h-0 pointer-events-none" />
      {isMobile && isControlsVisible && <div className="relative z-10 flex-shrink-0">{dock}</div>}

      {/* Upper Right Controls */}
      <div className={`absolute top-4 right-4 flex flex-col gap-2 pointer-events-auto transition-opacity duration-300 ${isControlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*,video/*"
          onChange={handlePhotoFileChange}
          className="hidden"
        />
      </div>

      
      {/* First-run hint — floats near wherever the rail currently is
          (railRect), same content/dismiss logic as before, just
          repositioned now that it can't sit inline under the wordmark
          inside a card anymore (the rail is a slim strip with no room for
          it). Hidden while a drawer is open so it can't overlap one. */}
      {!IS_EMBED && <FlashWarning reduceFlash={reduceFlash} setReduceFlash={setReduceFlash} />}
      {isDraggingAudio && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center pointer-events-none" style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)' }} aria-hidden="true">
          <div className="px-5 py-3 text-[15px] font-semibold text-white border border-wav-line-strong bg-wav-surface">Drop to use it</div>
        </div>
      )}
      {videoResult && <VideoResultDialog result={videoResult} onClose={clearVideoResult} />}

      {savePreview && (
        <div
          role="dialog"
          aria-label="Save image"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.86)' }}
          onClick={() => { URL.revokeObjectURL(savePreview.url); setSavePreview(null); }}
        >
          <img
            src={savePreview.url}
            alt="Your artwork. Press and hold to save it to Photos."
            className="max-w-full object-contain shadow-2xl"
            style={{ maxHeight: 'calc(100% - 120px)' }}
            onClick={(e) => e.stopPropagation()}
          />
          <p className="text-[13px] text-white text-center">Press and hold the image, then tap <span className="font-semibold">Add to Photos</span></p>
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                className="px-4 py-2 text-[13px] font-semibold bg-wav-hover text-white"
                onClick={async () => {
                  const file = new File([savePreview.blob], savePreview.name, { type: 'image/png' });
                  try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }); } catch { /* closed or unsupported */ }
                }}
              >Share…</button>
            )}
            <button
              className="px-4 py-2 text-[13px] font-semibold bg-wav-hover text-white"
              onClick={() => {
                const link = document.createElement('a');
                link.href = savePreview.url;
                link.download = savePreview.name;
                link.click();
              }}
            >Download</button>
            <button
              className="px-4 py-2 text-[13px] font-semibold bg-white text-black"
              onClick={() => { URL.revokeObjectURL(savePreview.url); setSavePreview(null); }}
            >Done</button>
          </div>
        </div>
      )}

      {!IS_EMBED && isControlsVisible && !autoShufflePopoverAnchor && !(isMobile && activeTab) && (
        <ListenChip onOpen={() => controlRailProps.openAutoShufflePopover()} left={isMobile ? 8 : (railRect?.right ?? 73) + (activeTab ? DESKTOP_DRAWER_SCALED_W : 0) + 16} bottom={isMobile ? 62 + WAV_STRIP_H : 16} />
      )}

      {/* First-run pointer to the wāv button, where the full gesture guide lives. */}
      {showWavHint && isControlsVisible && !activeTab && !autoShufflePopoverAnchor && !isAboutOpen && railRect && (
        <WavHint isMobile={isMobile} railRect={railRect} onDismiss={dismissWavHint} />
      )}


      {audioFile && (
        <audio
          ref={audioRef}
          src={audioFile}
        />
      )}

      {/* Auto Shuffle interval popover — single render call site so opening
          it from either trigger (collapsed cluster or expanded top row,
          only one of which is ever mounted+clickable at a time) never
          produces two portaled copies. */}
      <RailPopouts
        mode={popoverMode} anchor={autoShufflePopoverAnchor} popoverRef={autoShufflePopoverRef} isMobile={isMobile}
        setAnchor={setAutoShufflePopoverAnchor}
        exportProps={{ isRecording: controlRailProps.isRecording, isEncoding: controlRailProps.isEncoding, isRecordingGif: controlRailProps.isRecordingGif, isFinalizingGif: controlRailProps.isFinalizingGif, recordVideo: controlRailProps.recordVideo, toggleGifRecording: controlRailProps.toggleGifRecording, copiedKey, copyText, currentPlayerUrl, getHandoffLook, saveWallpaper, videoSize, setVideoSize, videoTarget, setVideoTarget, takeLength, setTakeLength, audioOffset, setAudioOffset, fadeIn, setFadeIn, fadeOut, setFadeOut, startTrackTake, hasTrackFile, audioHasSource, getAudioAnalyser }}
        autoShuffleProps={{
          isAutoShuffleOn, setIsAutoShuffleOn, autoShuffleIntervalSec, setAutoShuffleIntervalSec,
          source: {
            isMicActive: audioPanelState.isMicActive, isTrackOn: audioPanelState.isTrackOn, songName: audioPanelState.audioFileName, audioRef: audioPanelState.audioRef, devices: audioPanelState.audioInputDevices, deviceId: audioPanelState.selectedAudioDeviceId,
            setDeviceId: audioPanelActions.setSelectedAudioDeviceId, listen: audioPanelActions.startMicVisualization, stop: audioPanelActions.turnSoundOff, playSong: audioPanelActions.playSong, chooseSong: audioPanelActions.onAudioFileClick, toggleTimeline: audioPanelActions.toggleTimeline,
          },
        }}
        moreProps={{
          pickRecentLook,
          openAutoShuffle: () => controlRailProps.openAutoShufflePopover(),
          toggleFullscreen: () => { setAutoShufflePopoverAnchor(null); controlRailProps.toggleFullscreenMode(); },
          openGestures: openGesturesPopover, openAbout: () => controlRailProps.onWordmarkClick?.(),
          isAutoShuffleOn, autoShuffleIntervalSec,
        }}
      />

      {p.timeline && (
        <React.Suspense fallback={null}>
          <SongTimeline {...p.timeline} left={isMobile ? 0 : (railRect?.right ?? 0) + (activeTab ? DESKTOP_DRAWER_SCALED_W : 0)} />
        </React.Suspense>
      )}

      {controlRailProps.isBrowseOpen && (
        <React.Suspense fallback={null}>
          <SceneBrowser {...controlDrawerTabProps} inPanel={false} isMobile={isMobile} left={railRect?.right ?? 0} onClose={controlRailProps.toggleBrowse} />
        </React.Suspense>
      )}

      <NoticeToast />
      {IS_PLUGIN && !isControlsVisible && <ShowControls onShow={showControls} />}

      {/* Display-link-copied toast — brief confirmation for Shift+P */}
      {isDisplayLinkCopied && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none bg-wav-surface backdrop-blur-sm text-white text-xs px-4 py-2 rounded-full shadow-lg z-50">
          Display link copied — open it in a new tab/window for live output
        </div>
      )}

      {/* About panel. Mobile: a centered floating card, same as any other
          modal — the rail there is a bottom bar, not a side column, so
          there's no "attached to the panel" edge to dock against. Desktop:
          fastened flush against the rail's right edge (no gap), square
          corners (a docked extension of the rail rather than a floating
          card), and stretches from the rail's own top down to the bottom
          of the viewport — same footprint the canvas itself has. The
          click-catcher behind it stays unblurred so the gradient result
          underneath isn't blurred out; only the card itself keeps its own
          surface. */}
      {isAboutOpen && (
        <AboutPanel
          isMobile={isMobile} railRect={railRect} dialogRef={aboutDialogRef} onClose={() => setIsAboutOpen(false)}
          onOpenFeatures={() => { setIsAboutOpen(false); controlRailProps.setActiveTab('features'); }}
          reduceFlash={reduceFlash} setReduceFlash={setReduceFlash}
          shakeEnabled={shakeEnabled} tiltEnabled={tiltEnabled} toggleMotion={toggleMotion} motionDenied={motionDenied}
        />
      )}

    </div>
  );
}
