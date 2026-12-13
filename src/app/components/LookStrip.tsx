import { useEffect, useRef } from 'react';
import { PHOTO_LOOKS, createLookBuffers, renderLook, type PhotoLook } from '../hooks/effects/photoLooks';

const TW = 72;
const TH = 44;

// One preview: the current picture seen through one look, redrawn a few times a second.
function Thumb({ look, label, selected, onPick, getSource }: { look: PhotoLook; label: string; selected: boolean; onPick: () => void; getSource: () => CanvasImageSource | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const buffers = createLookBuffers();
    const draw = () => {
      const c = ref.current; const ctx = c?.getContext('2d');
      if (!c || !ctx) return;
      const src = getSource();
      ctx.clearRect(0, 0, TW, TH);
      if (!src) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, 0, TW, TH); return; }
      const sw = (src as { videoWidth?: number }).videoWidth || (src as { width: number }).width || 1;
      const sh = (src as { videoHeight?: number }).videoHeight || (src as { height: number }).height || 1;
      const scale = Math.max(TW / sw, TH / sh);
      const rect = { dw: sw * scale, dh: sh * scale, dx: (TW - sw * scale) / 2, dy: (TH - sh * scale) / 2 };
      const out = renderLook(buffers, src, rect, { look, amount: 0.6, size: 1, phase: 0, chroma: 1, glow: 0 }, performance.now() / 1000, TW, TH, TW, TH);
      if (out) ctx.drawImage(out, 0, 0); else ctx.drawImage(src, rect.dx, rect.dy, rect.dw, rect.dh);
    };
    draw();
    const id = window.setInterval(draw, 200);
    return () => window.clearInterval(id);
  }, [look, getSource]);
  return (
    <button
      onClick={onPick}
      aria-pressed={selected}
      aria-label={`${label} look`}
      title={label}
      className={`flex flex-col items-stretch gap-0.5 p-0.5 rounded-sm transition-all ${selected ? 'bg-white text-black' : 'text-wav-text-2 hover:bg-wav-hover hover:text-white'}`}
    >
      <canvas ref={ref} width={TW} height={TH} className="w-full block bg-wav-field" />
      <span className="text-[9px] leading-none pb-0.5 truncate text-center">{label}</span>
    </button>
  );
}

// The Photo effect's looks as a strip of live previews: each shows what the picture would look like in that look.
export function LookStrip({ value, onChange, getSource }: { value: PhotoLook; onChange: (v: PhotoLook) => void; getSource: () => CanvasImageSource | null }) {
  return (
    <div role="group" aria-label="Photo look" className="grid grid-cols-4 gap-1">
      {PHOTO_LOOKS.map(l => <Thumb key={l.id} look={l.id} label={l.label} selected={value === l.id} onPick={() => onChange(l.id)} getSource={getSource} />)}
    </div>
  );
}
