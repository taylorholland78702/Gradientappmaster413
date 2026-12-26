import { useRecentLooks, type RecentLook } from '../utils/recentLooks';

/** The looks you just moved on from, newest first. A tap brings one back. Nothing is shown until there is one. */
export function RecentStrip({ onPick, tile, className }: { onPick: (look: RecentLook) => void; tile: string; className?: string }) {
  const { looks, current } = useRecentLooks();
  if (looks.length === 0) return null;
  return (
    <section aria-label="Recent looks" className={className}>
      <h3 className="pb-1.5 text-[12px] lg:text-[10px] font-semibold text-white">Recent looks</h3>
      <div className="flex gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain">
        {looks.map((l, i) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={l.id === current}
            aria-label={`Recent look ${i + 1}`}
            title="Bring this look back"
            onClick={() => { if (l.id !== current) onPick(l); }}
            className={`relative block shrink-0 bg-wav-field bg-cover bg-center ${tile}`}
            style={{ aspectRatio: '8 / 5', backgroundImage: `url(${l.url})` }}
          >{l.id === current && <span className="absolute inset-0 border-[3px] border-white" />}</button>
        ))}
      </div>
    </section>
  );
}
