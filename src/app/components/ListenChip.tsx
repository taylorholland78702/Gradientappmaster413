import { useEffect, useRef, useState } from 'react';
import { useListenState } from '../utils/listen/listenState';
import { ListenMeter } from './ListenMeter';
import { listenSays } from './ListenPanel';

const SHOWN_MS = 5000;
/** What Listen has just heard, in the corner of the picture for a few seconds, while its panel is closed. Pressing it opens the panel. */
export function ListenChip({ onOpen, left, bottom }: { onOpen: () => void; left: number; bottom: number }) {
  const s = useListenState(), [heard, under] = s.phase === 'off' || s.phase === 'unsure' ? ['', ''] : listenSays(s);
  // The name and the look are news; every change of tempo isn't.
  const news = `${s.phase}|${heard}|${s.gradient.name}`;
  const [isShown, setIsShown] = useState(false), told = useRef('');
  useEffect(() => {
    if (!heard) { setIsShown(false); if (s.phase === 'off') told.current = ''; return; } // unsure has nothing to say
    if (told.current === news) return; // back to what it said last
    told.current = news;
    setIsShown(true);
    const id = window.setTimeout(() => setIsShown(false), SHOWN_MS);
    return () => window.clearTimeout(id);
  }, [news]);
  if (!heard || (!isShown && s.phase !== 'silent' && s.phase !== 'failed')) return null;
  const second = s.phase === 'loading' ? `${Math.round(s.loaded * 100)}%` : s.phase === 'silent' ? 'Choose what it listens to' : s.gradient.name && s.phase === 'music' ? `${s.gradient.name}, ${s.colors.name}` : under;
  return (
    <button
      type="button" onClick={onOpen} data-role="panel" title="Open Listen"
      className="fixed z-20 pointer-events-auto flex items-center gap-2.5 px-3 py-2 min-h-[44px] bg-wav-surface border border-wav-line-strong text-left max-w-[min(20rem,calc(100vw-1rem))]"
      style={{ left, bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottom}px)` }}
    >
      <ListenMeter className="w-4 h-4" />
      <span className="min-w-0 leading-tight"><span className="block truncate text-[12px] font-semibold text-white">{heard}</span><span className="block truncate text-[11px] text-wav-text-2">{second}</span></span>
    </button>
  );
}
