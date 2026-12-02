import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Tile } from '../hooks/useVariationField';

// The variation field overlay: a grid of looks that fills the space right of the rail and its popout (above them on a phone),
// with the current look in the middle and as many neighbours around it as fit. The controls live in the rail's popout.
const GAP = 8;

// Columns and rows for an area: tiles at least `minW` wide, never more than `max` of them, rows chosen so they fill the height.
function layoutFor(w: number, h: number, minW: number, max: number): { cols: number; rows: number; ratio: number } {
  let width = minW;
  for (let guard = 0; guard < 40; guard++) {
    const cols = Math.max(1, Math.floor((w + GAP) / (width + GAP)));
    const tileW = (w - (cols - 1) * GAP) / cols;
    const rows = Math.max(1, Math.round((h + GAP) / (tileW / 1.6 + GAP)));
    if (cols * rows <= max || width > w) return { cols, rows, ratio: tileW / ((h - (rows - 1) * GAP) / rows) };
    width += 12;
  }
  return { cols: 2, rows: 2, ratio: 1.6 };
}

interface Props {
  isMobile: boolean; popoverRef: RefObject<HTMLDivElement>;
  busy: boolean; center: Tile | null; tiles: Tile[]; selected: Tile | null;
  onCount: (count: number, ratio: number) => void;
  onSelect: (t: Tile) => void; onChoose: (t: Tile) => void; onClose: () => void;
}

export function VariationField({ isMobile, popoverRef, busy, center, tiles, selected, onCount, onSelect, onChoose, onClose }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<{ left: number; bottom: number }>({ left: 0, bottom: 0 });
  const [grid, setGrid] = useState<{ cols: number; rows: number }>({ cols: 3, rows: 3 });

  // sit beside the popout (above it on a phone), whatever size it is
  useLayoutEffect(() => {
    const place = () => {
      const r = popoverRef.current?.getBoundingClientRect();
      if (!r) return;
      setEdge(isMobile ? { left: 0, bottom: Math.max(0, window.innerHeight - r.top) } : { left: r.right, bottom: 0 });
    };
    place();
    const el = popoverRef.current;
    const ro = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    if (el && ro) ro.observe(el);
    window.addEventListener('resize', place);
    return () => { ro?.disconnect(); window.removeEventListener('resize', place); };
  }, [popoverRef, isMobile]);

  // how many tiles fit in the space that is left
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (w < 80 || h < 80) return;
      const l = layoutFor(w, h, isMobile ? 130 : 200, 20);
      setGrid({ cols: l.cols, rows: l.rows });
      onCount(l.cols * l.rows, l.ratio);
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, edge.left, edge.bottom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const total = grid.cols * grid.rows;
  const ci = Math.floor(total / 2);
  const ready = !!center && tiles.length === total - 1;
  const cells: (Tile | null)[] = ready ? [...tiles.slice(0, ci), center as Tile, ...tiles.slice(ci)] : Array(total).fill(null);
  return (
    <div
      data-keep-popover
      role="region"
      aria-label="Variations"
      className="fixed top-0 right-0 z-40 bg-black text-white p-2"
      style={{ left: edge.left, bottom: edge.bottom }}
    >
      <div ref={gridRef} className="w-full h-full grid" style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`, gap: GAP }}>
        {cells.map((t, i) => (
          <button
            key={i}
            onClick={() => t && onSelect(t)}
            onDoubleClick={() => t && onChoose(t)}
            disabled={!t}
            aria-pressed={!!t && selected === t}
            title={t ? (i === ci ? 'The look you have now (or the one you mutated from)' : `${t.label}: double-click to use it`) : 'Rendering'}
            className={`relative min-h-0 min-w-0 overflow-hidden border-2 bg-wav-field ${t && selected === t ? 'border-white' : 'border-transparent hover:border-wav-line-strong'}`}
          >
            {t ? <img src={t.thumb} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} /> : <span className={`absolute inset-0 bg-wav-field ${busy ? 'animate-pulse' : ''}`} />}
            {t && <span className={`absolute left-1.5 top-1.5 px-1.5 py-0.5 text-[10px] ${i === ci ? 'bg-white text-black font-bold' : 'bg-wav-surface text-white'}`}>{i === ci ? (center?.label === 'now' ? 'now' : `from ${center?.label}`) : t.label}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
