import { Fragment, type ReactNode } from 'react';
import { ArrowsOut, CaretRight, FloppyDisk, Funnel, Gauge, HandSwipeLeft, Infinity as InfinityIcon, Info, SquaresFour, StackSimple, Waveform } from '@phosphor-icons/react';
import { holdsLabel, useHolds } from '../utils/shuffleHolds';
import type { RecentLook } from '../utils/recentLooks';
import { RecentStrip } from './RecentStrip';
import { TOUCH_GESTURES } from '../constants/gestureGuide';
import { formatAutoShuffleInterval } from '../utils/autoShuffle';

export interface MorePopoutProps {
  pickRecentLook: (look: RecentLook) => void;
  openBrowse: () => void;
  openTimeline: () => void;
  openLayers: () => void;
  openPresets: () => void;
  openIntensity: () => void;
  openRefine: () => void;
  openAutoShuffle: () => void;
  toggleFullscreen: () => void;
  openGestures: () => void;
  openAbout: () => void;
  shuffleIntensity: number;
  isAutoShuffleOn: boolean;
  autoShuffleIntervalSec: number;
}

/** The phone's More list: everything that isn't on the bottom bar. */
export function MorePopout(p: MorePopoutProps) {
  const holds = useHolds();
  const cls = 'w-5 h-5 shrink-0';
  const rows: { label: string; note: string; icon: ReactNode; onClick: () => void }[] = [
    { label: 'Browse', note: 'Every scene, moving', icon: <SquaresFour className={cls} />, onClick: p.openBrowse },
    { label: 'Song timeline', note: 'Looks and curves over a track', icon: <Waveform className={cls} />, onClick: p.openTimeline },
    { label: 'Layers', note: 'Second scene, text, logo', icon: <StackSimple className={cls} />, onClick: p.openLayers },
    { label: 'Presets', note: 'Looks, packs and shows', icon: <FloppyDisk className={cls} />, onClick: p.openPresets },
    { label: 'Refine', note: holds.size ? `Keeping ${holdsLabel(holds)}` : 'Small steps, blends', icon: <Funnel className={cls} />, onClick: p.openRefine },
    { label: 'Intensity', note: `${Math.round(p.shuffleIntensity * 100)}%`, icon: <Gauge className={cls} />, onClick: p.openIntensity },
    { label: 'Auto Shuffle', note: p.isAutoShuffleOn ? `Every ${formatAutoShuffleInterval(p.autoShuffleIntervalSec)}` : 'Off', icon: <InfinityIcon className={cls} />, onClick: p.openAutoShuffle },
    { label: 'Fullscreen', note: 'Hold to come back', icon: <ArrowsOut className={cls} />, onClick: p.toggleFullscreen },
    { label: 'Gestures', note: 'Flick, pinch, hold', icon: <HandSwipeLeft className={cls} />, onClick: p.openGestures },
    { label: 'About wāv', note: '', icon: <Info className={cls} />, onClick: p.openAbout },
  ];
  return (
    <div className="flex flex-col -my-3">
      <RecentStrip onPick={p.pickRecentLook} tile="w-[84px]" className="min-w-0 pt-3 pb-3 border-b border-wav-line" />
      {rows.map(r => (
        <button key={r.label} onClick={r.onClick} className="flex items-center gap-3 min-h-[48px] text-left text-white border-b border-wav-line last:border-0 active:bg-wav-hover">
          {r.icon}
          <span className="text-[14px] font-semibold whitespace-nowrap">{r.label}</span>
          <span className="text-[12px] text-wav-text-2 ml-auto min-w-0 truncate">{r.note}</span>
          <CaretRight className="w-4 h-4 shrink-0 text-wav-text-3" />
        </button>
      ))}
    </div>
  );
}

/** The touch gestures on their own, so they aren't only found halfway down About. */
export function GesturesPopout() {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px] text-wav-text-2 leading-snug">
      {TOUCH_GESTURES.map(([k, v]) => (
        <Fragment key={k}>
          <span className="text-white font-medium whitespace-nowrap">{k}</span>
          <span>{v.replace('turn on below', 'turn on in About')}</span>
        </Fragment>
      ))}
    </div>
  );
}
