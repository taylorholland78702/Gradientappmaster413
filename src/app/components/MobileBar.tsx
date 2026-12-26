import React, { forwardRef } from 'react';
import { Shuffle, Gradient, MagicWand, SpeakerHigh, Palette, DotsThree, Camera, LockSimple, Stop } from '@phosphor-icons/react';
import type { ControlRailProps } from './ControlRail';
import { holdsLabel, useHolds } from '../utils/shuffleHolds';
import type { PopoverMode } from '../hooks/usePopoutAnchor';

export type MobileBarProps = ControlRailProps & {
  /** The popout that is open, or null. */
  openPopout: PopoverMode | null;
  isAboutOpen: boolean;
  openMorePopover: (triggerEl?: HTMLElement | null) => void;
};

/** What lives behind More: while any of it is open, More is the highlighted button. */
const MORE_POPOUTS: readonly (PopoverMode | null)[] = ['more', 'autoShuffle', 'intensity', 'refine', 'gestures'];

/** The phone's bottom bar: six labelled buttons across the full width. Everything the desktop rail has beyond these is
 *  in More, or behind the capture button over the picture. */
export const MobileBar = forwardRef<HTMLElement, MobileBarProps>(function MobileBar(p, ref) {
  const { activeTab, setActiveTab, openPopout } = p;
  const isMoreOpen = MORE_POPOUTS.includes(openPopout) || activeTab === 'presets' || p.isAboutOpen;
  const hearing = Math.max(p.liveSubBassLevel, p.liveBassLevel, p.liveMidsLevel, p.liveTrebleLevel, p.audioEnergy) > 0.04;
  const holds = useHolds();
  const icon = 'w-[22px] h-[22px]';
  const btn = (active: boolean) =>
    `relative h-[52px] min-w-0 flex flex-col items-center justify-center gap-0.5 transition-colors ${active ? 'bg-white text-black font-bold' : 'text-white active:bg-wav-hover'}`;
  const label = (text: string) => <span className="text-[9px] leading-none">{text}</span>;
  const tab = (id: 'gradients' | 'effects' | 'color' | 'audio', text: string, glyph: React.ReactNode) => (
    <button onClick={() => setActiveTab(activeTab === id ? null : id)} aria-label={`${text} tab`} aria-pressed={activeTab === id} className={btn(activeTab === id)}>
      {glyph}{label(text)}
    </button>
  );
  return (
    <nav
      ref={ref}
      data-role="panel"
      aria-label="wāv controls"
      className="wav-mobile flex-shrink-0 w-full pointer-events-auto bg-black grid grid-cols-6"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <button onClick={p.handleWavClick} aria-label={holds.size ? `Shuffle, keeping ${holdsLabel(holds)}` : 'Shuffle to a new look'} className={btn(p.isWavPressed)}>
        <Shuffle weight="regular" className={icon} />{label('Shuffle')}
        {holds.size > 0 && <LockSimple aria-hidden="true" weight="fill" className="absolute top-1.5 right-2.5 w-3 h-3" />}
      </button>
      {tab('gradients', 'Gradient', <Gradient weight="regular" className={icon} />)}
      {tab('effects', 'Effects', <MagicWand weight="regular" className={icon} />)}
      {tab('color', 'Color', <Palette weight="regular" className={icon} />)}
      {/* While the microphone is on: green when it hears something, red when it doesn't. */}
      {tab('audio', 'Audio', <SpeakerHigh weight="regular" className={`${icon} transition-colors ${p.isMicActive ? (hearing ? 'text-wav-ok' : 'text-wav-recording') : ''}`} />)}
      <button
        onClick={(e) => p.openMorePopover(e.currentTarget)}
        aria-label={p.isAutoShuffleOn ? 'More (Auto Shuffle is on)' : 'More'}
        aria-pressed={isMoreOpen}
        className={btn(isMoreOpen)}
      >
        <DotsThree weight="bold" className={icon} />{label('More')}
        {p.isAutoShuffleOn && <span aria-hidden="true" className={`absolute top-2 right-3 w-1.5 h-1.5 rounded-full ${isMoreOpen ? 'bg-black' : 'bg-white'}`} />}
      </button>
    </nav>
  );
});

/** The round button over the picture. It opens Save & share; while a video or GIF is being recorded it is the stop button. */
export function CaptureButton({ isRecording, isEncoding, encodingProgress, isRecordingGif, isFinalizingGif, recordVideo, toggleGifRecording, openExportPopover }: Pick<ControlRailProps,
  'isRecording' | 'isEncoding' | 'encodingProgress' | 'isRecordingGif' | 'isFinalizingGif' | 'recordVideo' | 'toggleGifRecording' | 'openExportPopover'>) {
  const isTaking = isRecording || isRecordingGif;
  const isBusy = isEncoding || isFinalizingGif;
  const name = isEncoding ? `Encoding, ${encodingProgress} percent` : isFinalizingGif ? 'Finalizing GIF' : isRecording ? 'Stop recording' : isRecordingGif ? 'Stop GIF recording' : 'Save or record';
  return (
    <button
      onClick={(e) => { if (isRecording) recordVideo(); else if (isRecordingGif) toggleGifRecording(); else openExportPopover(e.currentTarget); }}
      disabled={isBusy}
      aria-label={name}
      className={`absolute right-4 bottom-full mb-4 w-[52px] h-[52px] rounded-full border-2 border-white flex items-center justify-center pointer-events-auto text-white ${isTaking || isBusy ? '' : 'wav-capture-idle'} ${isTaking && !isBusy ? 'bg-wav-recording' : 'bg-wav-surface'}`}
    >
      {isEncoding ? <span className="text-[12px] font-semibold tabular-nums">{encodingProgress}%</span>
        : isFinalizingGif ? <span className="w-5 h-5 rounded-full border-2 border-wav-line-strong border-t-white animate-spin" />
        : isTaking ? <Stop weight="fill" className="w-6 h-6" />
        : <Camera weight="regular" className="w-6 h-6" />}
    </button>
  );
}
