import { useEffect, useRef } from 'react';
import { EQ_COLUMNS, eqSpectrum } from '../utils/eqReact';

const EACH = EQ_COLUMNS / 4;
/** Four bars that move with the sound, where an icon would be: it is listening. */
export function ListenMeter({ className }: { className: string }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      box.current?.childNodes.forEach((b, i) => {
        let sum = 0;
        for (let c = i * EACH; c < (i + 1) * EACH; c++) sum += eqSpectrum[c];
        (b as HTMLElement).style.transform = `scaleY(${0.2 + 0.8 * Math.min(1, sum / EACH)})`;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <span ref={box} aria-hidden="true" className={`inline-flex items-end gap-0.5 shrink-0 ${className}`}>
      {[0, 1, 2, 3].map(i => <span key={i} className="flex-1 h-full bg-white origin-bottom" style={{ transform: 'scaleY(0.2)' }} />)}
    </span>
  );
}
