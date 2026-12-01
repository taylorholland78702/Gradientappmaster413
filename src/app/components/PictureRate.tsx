import { useEffect, useRef, useState } from 'react';
import { renderStats, assessPictureRate, SMOOTH_PICTURE_FPS } from '../utils/pictureRate';

// How fast the picture is being redrawn right now, so a slow machine shows up before a take, not after it.
export function PictureRate() {
  const [fps, setFps] = useState<number | null>(null);
  const last = useRef({ draws: renderStats.draws, at: performance.now() });
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = performance.now();
      const per = (renderStats.draws - last.current.draws) / ((now - last.current.at) / 1000);
      last.current = { draws: renderStats.draws, at: now };
      setFps(per);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  if (fps === null) return null;
  const level = assessPictureRate(fps);
  const text = level === 'idle' ? 'Picture is still (nothing is animating).'
    : level === 'choppy' ? `Picture is drawing at about ${Math.round(fps)} per second. A clip would look choppy; try a narrower window, a lighter gradient or fewer effects.`
    : `Picture is drawing at about ${Math.round(fps)} per second.`;
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-wav-text-2" title={`A clip looks smooth at ${SMOOTH_PICTURE_FPS} or more`}>Picture rate</span>
      <p className={`text-[10px] ${level === 'choppy' ? 'text-wav-error' : 'text-wav-text-3'}`} role={level === 'choppy' ? 'alert' : undefined}>{text}</p>
    </div>
  );
}
