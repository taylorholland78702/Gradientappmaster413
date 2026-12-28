import { LockSimple, LockSimpleOpen } from '@phosphor-icons/react';
import { LOOK_PARTS, setHold, useHolds, type LookPart } from '../utils/shuffleHolds';

/** The lock in a panel's title: Shuffle leaves that part of the look as it is. */
export function HoldButton({ part, className }: { part: LookPart; className: string }) {
  const holds = useHolds();
  const on = holds.has(part), { label, title } = LOOK_PARTS.find(p => p.id === part)!;
  const isLast = !on && holds.size === LOOK_PARTS.length - 1;
  const Icon = on ? LockSimple : LockSimpleOpen;
  return (
    <button
      type="button" onClick={() => setHold(part, !on)} aria-pressed={on} disabled={isLast} aria-label={`Keep ${label} while shuffling`}
      title={isLast ? 'Everything else is locked, so this has to stay open' : on ? `Locked: Shuffle keeps this. Click to unlock` : `Lock: ${title}`}
      className={`h-full flex items-center justify-center disabled:text-wav-text-3 ${on ? 'wav-on' : 'text-white enabled:hover:bg-wav-hover'} ${className}`}
    ><Icon weight={on ? 'fill' : 'regular'} className="w-4 h-4" /></button>
  );
}
