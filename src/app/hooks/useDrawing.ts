import { useEffect, useRef } from 'react';

/** Draws into a canvas every frame, at the size it has on screen. */
export function useDrawing(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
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
