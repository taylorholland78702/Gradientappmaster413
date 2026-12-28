import { LOOK_PARTS, setHold, useHolds } from '../utils/shuffleHolds';
import { Switch } from './Switch';
import { AUTO_SHUFFLE_MIN_SEC, AUTO_SHUFFLE_MAX_SEC } from '../constants/autoShuffle';
import { choice } from './choice';
import { autoShuffleSliderMax, autoShuffleSecToSlider, autoShuffleSliderToSec } from '../utils/autoShuffle';

// The Auto Shuffle popout: on/off, interval slider and what Shuffle keeps.
export function AutoShufflePopout({
  isAutoShuffleOn, setIsAutoShuffleOn, autoShuffleIntervalSec, setAutoShuffleIntervalSec,
}: {
  isAutoShuffleOn: boolean; setIsAutoShuffleOn: (updater: (prev: boolean) => boolean) => void;
  autoShuffleIntervalSec: number; setAutoShuffleIntervalSec: (sec: number) => void;
}) {
  const holds = useHolds();
  return (<>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-wav-text-2">Remix automatically</span>
        <Switch on={isAutoShuffleOn} onChange={on => setIsAutoShuffleOn(() => on)} label={isAutoShuffleOn ? 'Turn off Auto Shuffle' : 'Turn on Auto Shuffle'} />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={0}
          max={autoShuffleSliderMax}
          value={autoShuffleSecToSlider(autoShuffleIntervalSec)}
          onChange={(e) => setAutoShuffleIntervalSec(autoShuffleSliderToSec(Number(e.target.value)))}
          className="flex-1"
          aria-label="Auto Shuffle interval"
        />
        <label className="wav-slider-value flex items-center gap-1 text-[10px] rounded px-1 text-white bg-wav-field border border-wav-line">
          <input
            type="number"
            min={AUTO_SHUFFLE_MIN_SEC}
            max={AUTO_SHUFFLE_MAX_SEC}
            value={autoShuffleIntervalSec}
            onChange={(e) => setAutoShuffleIntervalSec(Number(e.target.value))}
            className="w-9 text-right bg-transparent text-white outline-none"
            aria-label="Auto Shuffle interval in seconds"
          />
          <span className="text-wav-text-2">sec</span>
        </label>
      </div>
      <div className="flex flex-col gap-1 pt-2 border-t border-wav-line">
        <span className="text-[10px] text-wav-text-2" title="Shuffle changes everything else">Keep while shuffling</span>
        <div className="grid grid-cols-2 gap-1" role="group" aria-label="Keep while shuffling">
          {LOOK_PARTS.map(p => {
            const on = holds.has(p.id);
            return (
              <button
                key={p.id} type="button" aria-pressed={on} title={p.title} disabled={!on && holds.size === LOOK_PARTS.length - 1}
                onClick={() => setHold(p.id, !on)} className={`${choice(on)} disabled:opacity-50`}
              >{p.label}</button>
            );
          })}
        </div>
        {holds.size > 0 && <p className="text-[10px] text-wav-text-3">Shuffle and Auto Shuffle change only the rest, until you turn this off or close the app.</p>}
      </div>
  </>);
}
