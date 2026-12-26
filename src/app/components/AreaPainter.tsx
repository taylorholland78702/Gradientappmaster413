import { useEffect, useRef, useState } from 'react';
import { ChoiceChips } from './choice';
import { EFFECT_LABELS } from '../constants/effectRegistry';
import { DEFAULT_REACH, PAINT_H, PAINT_W, packPaint, strokePaint, unpackPaint, type EffectAreas } from '../utils/effectAreas';

const BRUSHES = { small: 0.05, large: 0.13 } as const;

/** Covers the picture while an effect's area is painted. Strokes change the look as they are drawn. */
export function AreaPainter({ effect, areas, setAreas, beforeFirst, onDone }: {
  effect: string;
  areas: EffectAreas;
  setAreas: (update: (areas: EffectAreas) => EffectAreas) => void;
  /** Called once, before the first stroke changes the look (for undo). */
  beforeFirst: () => void;
  onDone: () => void;
}) {
  const [tool, setTool] = useState<'paint' | 'erase'>('paint');
  const [brush, setBrush] = useState<keyof typeof BRUSHES>('large');
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [painted, setPainted] = useState(() => areas[effect]?.on === 'painted');
  const cells = useRef<Uint8Array | null>(null);
  cells.current ??= unpackPaint(areas[effect]?.on === 'painted' ? areas[effect].paint : undefined);
  const last = useRef<{ x: number; y: number } | null>(null);
  const tint = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const started = useRef(false);

  const commit = () => {
    frame.current = 0;
    if (!started.current) { started.current = true; beforeFirst(); }
    const now = cells.current!, any = now.some(Boolean);
    setPainted(any);
    setAreas(prev => {
      const next = { ...prev };
      // Kept while painting even when all of it was erased; `finish` takes an empty one away.
      next[effect] = { on: 'painted', reach: prev[effect]?.reach ?? DEFAULT_REACH, paint: packPaint(now) };
      return next;
    });
    const ctx = tint.current?.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(PAINT_W, PAINT_H);
    now.forEach((on, i) => { if (on) image.data.fill(255, i * 4, i * 4 + 4); });
    ctx.putImageData(image, 0, 0);
  };
  const later = () => { frame.current ||= requestAnimationFrame(commit); };
  const finish = () => {
    if (frame.current) cancelAnimationFrame(frame.current);
    if (cells.current!.some(Boolean)) { if (frame.current) commit(); }
    else setAreas(prev => { if (prev[effect]?.on !== 'painted') return prev; const { [effect]: _gone, ...rest } = prev; return rest; });
    onDone();
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    // The app's own shortcuts wait until painting is done.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); finishRef.current(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); cancelAnimationFrame(frame.current); };
  }, []);

  const place = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, aspect: r.width / r.height }; };
  const stroke = (e: React.PointerEvent) => {
    const p = place(e);
    strokePaint(cells.current!, last.current ?? p, p, BRUSHES[brush], p.aspect, tool === 'paint');
    last.current = p;
    later();
  };
  const name = EFFECT_LABELS[effect as keyof typeof EFFECT_LABELS] ?? 'the effect';
  return (
    <div className="fixed inset-0 z-[55]" role="dialog" aria-label={`Paint where ${name} lands`}>
      <div
        data-role="area-painter"
        className="absolute inset-0 cursor-none" style={{ touchAction: 'none' }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; setAt({ x: e.clientX, y: e.clientY }); stroke(e); }}
        onPointerMove={(e) => { setAt({ x: e.clientX, y: e.clientY }); if (last.current) stroke(e); }}
        onPointerUp={(e) => { last.current = null; if (e.pointerType !== 'mouse') setAt(null); }}
        onPointerCancel={() => { last.current = null; setAt(null); }}
        onPointerLeave={() => { if (!last.current) setAt(null); }}
      >
        {/* A light wash over the painted part, only while a stroke is being made. */}
        <canvas ref={tint} width={PAINT_W} height={PAINT_H} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300" style={{ opacity: at && last.current ? 0.22 : 0 }} />
        {at && <span aria-hidden="true" className="absolute rounded-full border-2 border-white pointer-events-none mix-blend-difference" style={{ left: at.x, top: at.y, width: `${BRUSHES[brush] * 200}vh`, height: `${BRUSHES[brush] * 200}vh`, transform: 'translate(-50%, -50%)' }} />}
      </div>
      <div className="wav-mobile absolute left-1/2 -translate-x-1/2 flex flex-col gap-2 p-3 bg-wav-surface border border-wav-line-strong w-[min(22rem,calc(100vw-1.5rem))]" style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
        <p className="text-[13px] text-white text-center">{painted ? `${name} shows where you painted` : `Drag on the picture to paint where ${name} shows`}</p>
        <div className="grid grid-cols-2 gap-1">
          <ChoiceChips<'paint' | 'erase'> ariaLabel="Tool" value={tool} onChange={(t) => setTool(t)} options={[{ id: 'paint', label: 'Paint' }, { id: 'erase', label: 'Erase' }]} />
          <ChoiceChips<keyof typeof BRUSHES> ariaLabel="Brush size" value={brush} onChange={(b) => setBrush(b)} options={[{ id: 'small', label: 'Small' }, { id: 'large', label: 'Large' }]} />
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button className="wav-choice text-[10px] bg-wav-field text-white hover:bg-wav-hover disabled:opacity-50" disabled={!painted} onClick={() => { cells.current!.fill(0); later(); }}>Clear</button>
          <button className="wav-choice text-[10px] bg-white text-black font-bold" onClick={finish}>Done</button>
        </div>
      </div>
    </div>
  );
}
