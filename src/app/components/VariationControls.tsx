import type { Tile } from '../hooks/useVariationField';

// The controls for the variation field, shown in the rail's popout next to the Variations button.
interface Props {
  busy: boolean; progress: number; total: number; strength: number; setStrength: (v: number) => void;
  selected: Tile | null; ready: boolean;
  onUse: () => void; onMutate: () => void; onAgain: () => void; onClose: () => void;
}

export function VariationControls({ busy, progress, total, strength, setStrength, selected, ready, onUse, onMutate, onAgain, onClose }: Props) {
  const btn = 'w-full px-3 py-1.5 text-[11px] text-left text-white border border-wav-line-strong hover:bg-wav-hover disabled:opacity-40';
  return (<>
    <span className="text-[10px] text-wav-text-2" aria-live="polite">
      {busy ? `Rendering ${Math.min(progress + 1, Math.max(total - 1, 1))} of ${Math.max(total - 1, 1)}…` : selected ? `Selected: ${selected.label}` : 'Pick a look'}
    </span>
    <div className="flex flex-col gap-1">
      <label htmlFor="variation-strength" className="text-[10px] text-wav-text-2">How far apart</label>
      <input id="variation-strength" type="range" min="0.1" max="1" step="0.05" value={strength} onChange={(e) => setStrength(parseFloat(e.target.value))} className="w-full" />
      <div className="flex justify-between text-[10px] text-wav-text-3"><span>close</span><span>far</span></div>
    </div>
    <button onClick={onUse} disabled={!ready || !selected || busy} className="w-full px-3 py-1.5 text-[11px] font-semibold bg-white text-black disabled:opacity-40">Use this look</button>
    <button onClick={onMutate} disabled={!ready || !selected || busy} className={btn} title="Make the next set of looks around the one you picked">Mutate this one</button>
    <button onClick={onAgain} disabled={!ready || busy} className={btn} title="Make a new set around the same look">New neighbours</button>
    <button onClick={onClose} className={btn}>Close</button>
    <span className="text-[10px] text-wav-text-3">Use this look puts it on the canvas, and Undo brings back what you had. Double-click a tile to use it. Esc closes.</span>
  </>);
}
