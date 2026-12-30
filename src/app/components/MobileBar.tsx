import { useIsListening } from '../utils/listen/listenState';
import { forwardRef, type ReactNode } from 'react';
import { Shuffle, SpeakerHigh, StackSimple, FloppyDisk, Camera, LockSimple, Stop } from '@phosphor-icons/react';
import { captureName, type ControlRailProps } from './ControlRail';
import { isInLook } from '../constants/lookRows';
import { holdsLabel, useHolds } from '../utils/shuffleHolds';
import type { PopoverMode } from '../hooks/usePopoutAnchor';

export type MobileBarProps = ControlRailProps & {
  /** The popout that is open, or null. */
  openPopout: PopoverMode | null;
};

/** The phone's bottom bar: the same places as desktop's rail, with Shuffle in the middle. The rest is behind the wāv mark on the strip above it (WavButton). */
export const MobileBar = forwardRef<HTMLElement, MobileBarProps>(function MobileBar(p, ref) {
  const { activeTab, setActiveTab } = p;
  const isHearing = Math.max(p.liveSubBassLevel, p.liveBassLevel, p.liveMidsLevel, p.liveTrebleLevel, p.audioEnergy) > 0.04;
  const holds = useHolds(), isListenOn = useIsListening();
  const isLookOpen = isInLook(activeTab);
  const isTaking = p.isRecording || p.isRecordingGif, isBusy = p.isEncoding || p.isFinalizingGif;
  const icon = 'w-[22px] h-[22px]';
  const item = (text: string, name: string, on: boolean, glyph: ReactNode, onClick: (e: React.MouseEvent<HTMLButtonElement>) => void, disabled = false) => (
    <button
      type="button" onClick={onClick} aria-label={name} aria-pressed={on} disabled={disabled}
      className={`relative h-[52px] min-w-0 flex flex-col items-center justify-center gap-0.5 transition-colors ${on ? 'wav-on' : 'text-white active:bg-wav-hover'}`}
    >{glyph}<span className="text-[9px] leading-none">{text}</span></button>
  );
  return (
    <nav
      ref={ref}
      data-role="panel"
      aria-label="wāv controls"
      className="wav-mobile flex-shrink-0 w-full pointer-events-auto bg-wav-surface grid grid-cols-5"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {item('Presets', 'Presets tab', activeTab === 'presets' || p.isBrowseOpen, <FloppyDisk className={icon} />, () => setActiveTab(activeTab === 'presets' ? null : 'presets'))}
      {item('Look', 'Look tab', isLookOpen, <StackSimple className={icon} />, () => setActiveTab(activeTab === 'look' ? null : 'look'))}
      <button
        type="button" onClick={p.handleWavClick}
        aria-label={`${holds.size ? `Shuffle, keeping ${holdsLabel(holds)}` : 'Shuffle to a new look'}${p.isAutoShuffleOn ? ' (Auto Shuffle is on)' : isListenOn ? ' (Listen is on)' : ''}`}
        className={`relative h-[52px] flex items-center justify-center text-black transition-colors ${p.isWavPressed ? 'bg-wav-text-2' : 'bg-white active:bg-wav-text-2'}`}
      >
        <Shuffle className="w-7 h-7" />
        {holds.size > 0 && <LockSimple aria-hidden="true" weight="fill" className="absolute top-1.5 right-1.5 w-3.5 h-3.5" />}
        {(p.isAutoShuffleOn || isListenOn) && <span aria-hidden="true" className="absolute top-2 left-2 w-2 h-2 rounded-full bg-black" />}
      </button>
      {/* While the microphone is on: green when it hears something, red when it doesn't. */}
      {item('Audio', 'Audio tab', activeTab === 'audio', <SpeakerHigh className={`${icon} transition-colors ${p.isMicActive ? (isHearing ? 'text-wav-ok' : 'text-wav-recording') : ''}`} />, () => setActiveTab(activeTab === 'audio' ? null : 'audio'))}
      {/* While a video or GIF is being recorded this is the stop button. */}
      {item(isBusy ? 'Saving' : isTaking ? 'Stop' : 'Save', captureName(p), p.openPopout === 'export',
        p.isEncoding ? <span className="h-[22px] flex items-center text-[12px] font-semibold tabular-nums">{p.encodingProgress}%</span>
          : p.isFinalizingGif ? <span className="w-5 h-5 rounded-full border-2 border-wav-line-strong border-t-white animate-spin" />
          : isTaking ? <Stop weight="fill" className={`${icon} text-wav-recording`} />
          : <Camera className={icon} />,
        e => { if (p.isRecording) p.recordVideo(); else if (p.isRecordingGif) p.toggleGifRecording(); else p.openExportPopover(e.currentTarget); }, isBusy)}
    </nav>
  );
});

/** How far the wāv strip stands above the phone's bar. Things that float over the bar start above it. */
export const WAV_STRIP_H = 30;

/**
 * A black strip on top of the phone's bar with the wāv mark in the middle: recent looks, Auto Shuffle, fullscreen and help.
 * It hangs over the picture from a box with no height, so the bar, its sheets and its popouts stay where they are.
 * The button is taller than the strip, so there is a full 44px to press.
 */
export function WavButton({ onOpen }: { onOpen: (el: HTMLElement) => void }) {
  return (
    <div className="wav-mobile relative h-0 w-full">
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 pointer-events-auto bg-wav-surface border-b border-wav-line-strong" style={{ height: WAV_STRIP_H, touchAction: 'none' }} />
      <button
        type="button" onClick={e => onOpen(e.currentTarget)} aria-label="wāv menu: recent looks, Auto Shuffle, fullscreen and help"
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[88px] h-11 pb-1.5 flex items-end justify-center text-white font-black leading-none pointer-events-auto active:opacity-70"
        style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 19 }}
      >wāv</button>
    </div>
  );
}
