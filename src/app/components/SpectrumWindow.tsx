import { useEffect, useRef, useState } from 'react';
import { EQ_COLUMNS, eqReactor, eqSpectrum, fitWindow, hzLabel, hzToPlace, isEqBand, placeToHz } from '../utils/eqReact';
import { modLevel } from '../utils/modSources';

/** Draws into a canvas every frame, at the size it has on screen. */
function useDrawing(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = ref.current, ctx = el?.getContext('2d');
      if (!el || !ctx) return;
      const box = el.getBoundingClientRect(), k = window.devicePixelRatio || 1;
      const w = Math.round(box.width * k), h = Math.round(box.height * k);
      if (!w || !h) return;
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      ctx.clearRect(0, 0, w, h);
      latest.current(ctx, w, h);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return ref;
}

type Grab = { part: 'lo' | 'hi' | 'both'; at: number; lo: number; hi: number };

/** The live spectrum with the part a slider listens to marked on it. Drag the window along, or an edge to make it wider or narrower. */
export function SpectrumWindow({ lo, hi, color, onChange }: { lo: number; hi: number; color: string; onChange: (lo: number, hi: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  const [held, setHeld] = useState(false);
  const left = hzToPlace(lo), right = hzToPlace(hi);
  const canvas = useDrawing((ctx, w, h) => {
    const step = w / EQ_COLUMNS;
    for (let i = 0; i < EQ_COLUMNS; i++) {
      const mid = (i + 0.5) / EQ_COLUMNS, tall = Math.max(1, eqSpectrum[i] * h);
      ctx.fillStyle = mid >= left && mid <= right ? color : 'rgba(255,255,255,0.3)';
      ctx.fillRect(i * step, h - tall, step + 0.5, tall);
    }
  });
  const placeOf = (x: number) => { const r = box.current!.getBoundingClientRect(); return (x - r.left) / r.width; };
  // Slides the whole window, keeping its width in octaves.
  const slide = (from: { lo: number; hi: number }, by: number) => {
    const a = hzToPlace(from.lo), b = hzToPlace(from.hi), d = Math.min(1 - b, Math.max(-a, by));
    const w = fitWindow(placeToHz(a + d), placeToHz(b + d));
    onChange(w.lo, w.hi);
  };
  const drag = (x: number) => {
    const g = grab.current;
    if (!g) return;
    const by = placeOf(x) - g.at;
    if (g.part === 'both') { slide(g, by); return; }
    const w = g.part === 'lo' ? fitWindow(placeToHz(hzToPlace(g.lo) + by), g.hi, 'lo') : fitWindow(g.lo, placeToHz(hzToPlace(g.hi) + by), 'hi');
    onChange(w.lo, w.hi);
  };
  return (
    <div
      ref={box}
      role="slider" tabIndex={0} aria-label="Part of the sound it listens to" aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round((left + right) * 50)} aria-valuetext={`${hzLabel(lo)} to ${hzLabel(hi)}`}
      title="Drag the window, or an edge to resize it. Arrow keys move it; with Shift they make it wider or narrower."
      onPointerDown={(e) => {
        e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus({ preventScroll: true });
        const r = e.currentTarget.getBoundingClientRect(), at = placeOf(e.clientX), px = r.width;
        // An edge is easier to catch from outside the window, so a narrow window can still be dragged by its middle.
        const out = e.pointerType === 'mouse' ? 8 : 20, inside = Math.min(out, (right - left) * px / 4);
        const toLo = (at - left) * px, toHi = (at - right) * px;
        const part = toLo >= -out && toLo <= inside ? 'lo' : toHi <= out && toHi >= -inside ? 'hi' : 'both';
        grab.current = { part, at, lo, hi };
        setHeld(true);
        // Somewhere else on the spectrum: the window comes to the finger.
        if (part === 'both' && (at < left || at > right)) {
          const half = (right - left) / 2, mid = Math.min(1 - half, Math.max(half, at));
          const w = fitWindow(placeToHz(mid - half), placeToHz(mid + half));
          grab.current = { part, at: mid, ...w };
          onChange(w.lo, w.hi);
        }
      }}
      onPointerMove={(e) => { if (grab.current) drag(e.clientX); }}
      onPointerUp={() => { grab.current = null; setHeld(false); }}
      onPointerCancel={() => { grab.current = null; setHeld(false); }}
      onKeyDown={(e) => {
        const way = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
        if (!way) return;
        e.preventDefault();
        if (e.shiftKey) { const w = fitWindow(lo, placeToHz(right + way * 0.02), 'hi'); onChange(w.lo, w.hi); } else slide({ lo, hi }, way * 0.02);
      }}
      className="relative w-full h-16 bg-wav-field cursor-grab active:cursor-grabbing touch-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <canvas ref={canvas} className="absolute inset-0 w-full h-full" />
      {[100, 1000, 10000].map(hz => (
        <span key={hz} aria-hidden="true" className="absolute top-0.5 text-[9px] text-wav-text-3 -translate-x-1/2 pointer-events-none" style={{ left: `${hzToPlace(hz) * 100}%` }}>{hz >= 1000 ? `${hz / 1000}k` : hz}</span>
      ))}
      <div aria-hidden="true" className="absolute inset-y-0 border pointer-events-none" style={{ left: `${left * 100}%`, width: `${(right - left) * 100}%`, borderColor: color, background: `${color}${held ? '55' : '2b'}` }}>
        <span className="absolute inset-y-4 -left-px w-[3px] bg-white" /><span className="absolute inset-y-4 -right-px w-[3px] bg-white" />
      </div>
    </div>
  );
}

const TRAIL = 150;
const QUIET = { sub: 0, mids: 0, treble: 0, energy: 0 };
/** The last moments: what was heard, in gray, and how the slider answered, as a line. */
export function ReactionTrail({ band, color, level }: { band: string; color: string; level?: () => number }) {
  const own = useRef<{ heard: number; out: number }[]>([]);
  useEffect(() => { own.current = []; }, [band]);
  const canvas = useDrawing((ctx, w, h) => {
    let trail = own.current;
    if (isEqBand(band)) trail = eqReactor(band)?.trail ?? [];
    else { trail.push({ heard: 0, out: level ? level() : modLevel(band, QUIET, performance.now() / 1000) }); if (trail.length > TRAIL) trail.shift(); }
    const n = trail.length, x = (i: number) => (i + TRAIL - n) / (TRAIL - 1) * w, y = (v: number) => h - 2 - Math.min(1, Math.max(0, v)) * (h - 5);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < n; i++) if (trail[i].heard > 0.01) ctx.fillRect(x(i), y(trail[i].heard), w / TRAIL + 1, h - y(trail[i].heard));
    ctx.beginPath();
    if (!n) { ctx.moveTo(0, y(0)); ctx.lineTo(w, y(0)); }
    for (let i = 0; i < n; i++) if (i) ctx.lineTo(x(i), y(trail[i].out)); else ctx.moveTo(x(i), y(trail[i].out));
    ctx.strokeStyle = color; ctx.lineWidth = 1.5 * (window.devicePixelRatio || 1); ctx.lineJoin = 'round'; ctx.stroke();
  });
  return <canvas ref={canvas} role="img" aria-label="How the slider has been moving" className="w-full h-10 bg-wav-field" />;
}
