import { choice } from './choice';
import { LOOK_PARTS, setHold, useHolds } from '../utils/shuffleHolds';

/** "Refine": steering Shuffle toward the look you want. */
export function RefinePopout() {
  const holds = useHolds();
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-wav-text-2" title="Shuffle changes everything else">Keep while shuffling</span>
      <div className="grid grid-cols-2 gap-1" role="group" aria-label="Keep while shuffling">
        {LOOK_PARTS.map(p => {
          const on = holds.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              title={p.title}
              disabled={!on && holds.size === LOOK_PARTS.length - 1}
              onClick={() => setHold(p.id, !on)}
              className={`${choice(on)} disabled:opacity-50`}
            >{p.label}</button>
          );
        })}
      </div>
      <p className="text-[10px] text-wav-text-3">
        {holds.size === 0 ? 'Pick what should stay. Shuffle changes the rest.' : 'Shuffle and Auto Shuffle change only the rest, until you turn this off or close the app.'}
      </p>
    </div>
  );
}
