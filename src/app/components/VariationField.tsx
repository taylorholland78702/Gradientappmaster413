import { useEffect, useState } from 'react';
import type { Tile } from '../hooks/useVariationField';

// The variation field overlay: a three by three grid with the current look in the middle and eight neighbours around it.
interface Props {
  busy: boolean; progress: number; strength: number; setStrength: (v: number) => void;
  center: Tile | null; tiles: Tile[];
  onChoose: (t: Tile) => void; onMutate: (t: Tile) => void; onAgain: () => void; onClose: () => void;
}

export function VariationField({ busy, progress, strength, setStrength, center, tiles, onChoose, onMutate, onAgain, onClose }: Props) {
  const [sel, setSel] = useState<number>(4);
  useEffect(() => { setSel(4); }, [center]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  // eight neighbours around the middle one
  const cells: (Tile | null)[] = center && tiles.length === 8 ? [...tiles.slice(0, 4), center, ...tiles.slice(4)] : Array(9).fill(null);
  const chosen = cells[sel];
  return (
    <div role="dialog" aria-modal="true" aria-label="Variations" className="fixed inset-0 z-[80] bg-black text-white flex flex-col lg:flex-row gap-4 p-4 overflow-auto">
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold tracking-wide">Variations</h2>
          <span className="text-[10px] text-wav-text-2">{busy ? `Rendering ${progress} of 8…` : 'Pick one to try, or mutate it to see its neighbours'}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 max-w-[860px]">
          {cells.map((t, i) => (
            <button
              key={i}
              onClick={() => t && setSel(i)}
              onDoubleClick={() => t && onChoose(t)}
              disabled={!t}
              aria-pressed={sel === i}
              title={t ? (i === 4 ? 'The look you have now' : `${t.label}: double-click to use it`) : 'Rendering'}
              className={`relative aspect-[16/10] overflow-hidden border-2 ${sel === i ? 'border-white' : 'border-transparent hover:border-wav-line-strong'} bg-wav-field`}
            >
              {t ? <img src={t.thumb} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} /> : <span className="absolute inset-0 animate-pulse bg-wav-field" />}
              {t && <span className={`absolute left-1.5 top-1.5 px-1.5 py-0.5 text-[10px] ${i === 4 ? 'bg-white text-black font-bold' : 'bg-wav-surface text-white'}`}>{i === 4 ? (center?.label === 'now' ? 'now' : center?.label) : t.label}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="w-full lg:w-[260px] flex-shrink-0 flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="variation-strength" className="text-[10px] text-wav-text-2 font-medium uppercase tracking-wide">How far apart</label>
          <input id="variation-strength" type="range" min="0.1" max="1" step="0.05" value={strength} onChange={(e) => setStrength(parseFloat(e.target.value))} className="w-full" />
          <div className="flex justify-between text-[10px] text-wav-text-3"><span>close</span><span>far</span></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => chosen && onChoose(chosen)} disabled={!chosen || busy} className="px-3 py-1.5 text-[11px] font-semibold bg-white text-black disabled:opacity-40">Use this</button>
          <button onClick={() => chosen && onMutate(chosen)} disabled={!chosen || busy} className="px-3 py-1.5 text-[11px] border border-wav-line-strong hover:bg-wav-hover disabled:opacity-40">Mutate</button>
          <button onClick={onAgain} disabled={!center || busy} className="px-3 py-1.5 text-[11px] border border-wav-line-strong hover:bg-wav-hover disabled:opacity-40">New neighbours</button>
          <button onClick={onClose} className="px-3 py-1.5 text-[11px] border border-wav-line-strong hover:bg-wav-hover">Close</button>
        </div>
        <p className="text-[10px] text-wav-text-3">Use this puts it on the canvas, and Undo brings back what you had. Mutate makes the next nine around the one you picked. Esc closes.</p>
      </div>
    </div>
  );
}
