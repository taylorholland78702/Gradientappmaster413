import { ArrowUUpLeft, Infinity as InfinityIcon, LockSimple, Shuffle } from '@phosphor-icons/react';
import type { ControlRailProps } from './ControlRail';
import { holdsLabel, useHolds } from '../utils/shuffleHolds';

/** Desktop's one Shuffle, over the picture: undo, a new look, and doing it on a timer. A phone has Shuffle on its bottom bar. */
export function ShuffleDock(p: Pick<ControlRailProps, 'handleWavClick' | 'undoLastChange' | 'undoDepth' | 'isAutoShuffleOn' | 'isNewPresetPending' | 'autoShuffleIntervalSec' | 'formatAutoShuffleInterval' | 'openAutoShufflePopover'>) {
  const holds = useHolds();
  const side = 'h-10 px-3.5 flex items-center justify-center gap-1.5 text-[13px] font-semibold transition-colors disabled:text-wav-text-3';
  const every = p.formatAutoShuffleInterval(p.autoShuffleIntervalSec);
  return (
    <div
      role="group" aria-label="Shuffle controls"
      // The song timeline, when it is open, says how tall it is, and this stays above it.
      className="absolute left-1/2 -translate-x-1/2 z-10 flex items-stretch pointer-events-auto bg-wav-surface border border-wav-line-strong whitespace-nowrap"
      style={{ bottom: 'calc(var(--wav-timeline-h, 0px) + 16px)' }}
    >
      <button type="button" onClick={p.undoLastChange} disabled={p.undoDepth < 0} title="Undo (⌘Z)" aria-label="Undo" className={`${side} text-white enabled:hover:bg-wav-hover`}>
        <ArrowUUpLeft className="w-[18px] h-[18px]" />
      </button>
      <button
        type="button" onClick={p.handleWavClick} aria-label={holds.size ? `Shuffle, keeping ${holdsLabel(holds)}` : 'Shuffle to a new look'}
        title={holds.size ? `Shuffle, keeping ${holdsLabel(holds)} (Shift+W)` : 'Shuffle (Shift+W)'}
        className={`${side} bg-white text-black hover:bg-wav-text-2`}
      >
        <Shuffle className="w-[18px] h-[18px]" />Shuffle
        {holds.size > 0 && <LockSimple aria-hidden="true" weight="fill" className="w-3 h-3" />}
      </button>
      <button
        type="button" onClick={e => p.openAutoShufflePopover(e.currentTarget)} aria-pressed={p.isAutoShuffleOn} disabled={p.isNewPresetPending} aria-label="Auto Shuffle settings"
        title={p.isAutoShuffleOn ? `Auto Shuffle: a new look every ${every} (⌥⇧W turns it off)` : 'Auto Shuffle: a new look on a timer (⌥⇧W), and what Shuffle keeps'}
        className={`${side} ${p.isAutoShuffleOn ? 'wav-on' : 'text-white enabled:hover:bg-wav-hover'}`}
      >
        <InfinityIcon className="w-[18px] h-[18px]" />{p.isAutoShuffleOn ? every : 'Auto'}
      </button>
    </div>
  );
}
