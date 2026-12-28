import { useEffect, useState } from 'react';
import { describeStereo, meter, PAIRS, toDb, type MeterReading } from '../utils/loudness';
import { useDrawing } from '../hooks/useDrawing';
import { choice } from './choice';

const LOW = -60; // the bottom of the level bars, in dB
const place = (db: number): number => Math.max(0, Math.min(1, (db - LOW) / -LOW));
const say = (v: number): string => (Number.isFinite(v) ? v.toFixed(1) : '–');
const MARKS = [-48, -36, -24, -12, 0];

/** The numbers, looked at a few times a second: faster than that cannot be read. */
function useReading(): MeterReading {
  const [r, setR] = useState(meter.reading);
  useEffect(() => { const id = window.setInterval(() => setR({ ...meter.reading }), 200); return () => window.clearInterval(id); }, []);
  return r;
}

function LevelBars() {
  const canvas = useDrawing((ctx, w, h) => {
    const gap = Math.max(1, Math.round(h / 12)), tall = (h - gap) / 2;
    meter.reading.level.forEach((amp, side) => {
      const y = side * (tall + gap), at = place(toDb(amp)) * w, top = meter.reading.peak[side];
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, y, w, tall);
      const paint = ctx.createLinearGradient(0, 0, w, 0);
      paint.addColorStop(0, '#22c55e'); paint.addColorStop(place(-14), '#22c55e'); paint.addColorStop(place(-6), '#facc15'); paint.addColorStop(1, '#f87171');
      ctx.fillStyle = paint; ctx.fillRect(0, y, at, tall);
      if (top > 0) { const x = place(toDb(top)) * w; ctx.fillStyle = top >= 1 ? '#f87171' : '#fff'; ctx.fillRect(Math.min(w - 2, x), y, 2, tall); }
    });
  });
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-stretch gap-1.5">
        <div aria-hidden="true" className="flex flex-col justify-around text-[9px] leading-none text-wav-text-3"><span>L</span><span>R</span></div>
        <canvas ref={canvas} role="img" aria-label="Level of the left and right sides" className="flex-1 min-w-0 h-6" />
      </div>
      <div aria-hidden="true" className="relative h-3 ml-3 text-[9px] text-wav-text-3 tabular-nums">
        {MARKS.map(db => <span key={db} className={`absolute ${db === 0 ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: `${place(db) * 100}%` }}>{db}</span>)}
      </div>
    </div>
  );
}

/** Each pair of samples as a dot: up the middle is mono, spread out is wide, lying flat cancels out in mono. */
function StereoPicture() {
  const canvas = useDrawing((ctx, w, h) => {
    const r = Math.min(w, h) / 2 - 1, x = w / 2, y = h / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke();
    const dot = Math.max(1, window.devicePixelRatio || 1);
    // Fills the diamond whatever the level, down to about -30 dB: the shape is what matters.
    const size = r / Math.max(0.03, ...meter.reading.level);
    ctx.fillStyle = 'rgba(168,85,247,0.7)';
    for (let i = 0; i < PAIRS; i++) {
      const left = meter.pairs[i * 2], right = meter.pairs[i * 2 + 1];
      if (left || right) ctx.fillRect(x + ((right - left) / 2) * size, y - ((left + right) / 2) * size, dot, dot);
    }
  });
  return <canvas ref={canvas} role="img" aria-label="Stereo picture" className="w-24 h-24 shrink-0 bg-wav-field" />;
}

function Tile({ name, value, unit, title, isOver }: { name: string; value: string; unit: string; title: string; isOver?: boolean }) {
  return (
    <div title={title} className="flex flex-col gap-0.5 px-2 py-1.5 bg-wav-field min-w-0">
      <span className="text-[9px] text-wav-text-2 truncate">{name}</span>
      <span className={`text-[13px] font-semibold tabular-nums leading-none ${isOver ? 'text-wav-error' : 'text-white'}`}>{value} <span className="text-[9px] font-normal text-wav-text-3">{unit}</span></span>
    </div>
  );
}

/** Level, loudness and stereo of what is playing. */
export function Meters() {
  const r = useReading();
  const top = toDb(Math.max(...r.peak));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-wav-text-2 font-medium">Meters</span>
        <button onClick={() => meter.reset()} title="Starts the peak and the loudness of the whole song again" className={choice(false, 'shrink-0')}>Reset</button>
      </div>
      <LevelBars />
      <div className="grid grid-cols-2 gap-1">
        <Tile name="Whole song" value={say(r.integrated)} unit="LUFS" title="Integrated loudness since Reset. Many streaming services turn songs to about -14." />
        <Tile name="Peak" value={say(top)} unit="dB" isOver={top >= 0} title="The highest sample since Reset. At 0 or above it can distort." />
        <Tile name="Last 3 seconds" value={say(r.shortTerm)} unit="LUFS" title="Short-term loudness" />
        <Tile name="Right now" value={say(r.momentary)} unit="LUFS" title="Momentary loudness, over the last 0.4 seconds" />
      </div>
      <div className="flex items-stretch gap-2">
        <StereoPicture />
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
          <div className="flex items-baseline justify-between gap-2 text-[10px]"><span className="text-wav-text-2">Width</span><span className="text-white tabular-nums">{Math.round(r.width * 100)}%</span></div>
          <div className="flex flex-col gap-1" title="How alike the two sides are. Below 0 they partly cancel out on a mono speaker.">
            <div className="flex items-baseline justify-between gap-2 text-[10px]"><span className="text-wav-text-2">Correlation</span><span className="text-white tabular-nums">{r.correlation.toFixed(2)}</span></div>
            <div aria-hidden="true" className="relative h-1.5 bg-wav-hover">
              <span className="absolute inset-y-0 left-1/2 w-px bg-wav-line-strong" />
              <span className={`absolute -inset-y-0.5 w-1 -translate-x-1/2 ${r.correlation < 0 ? 'bg-wav-error' : 'bg-white'}`} style={{ left: `${(r.correlation + 1) * 50}%` }} />
            </div>
          </div>
          <p className="text-[10px] text-wav-text-3">{describeStereo(r)}</p>
        </div>
      </div>
    </div>
  );
}
