import { useEffect, type RefObject } from 'react';

const GAP = 12;
/** What desktop's Shuffle bar takes at the bottom of the picture. */
const SHUFFLE_BAR = 56;
type Box = { left: number; top: number; right: number; bottom: number };

/** How to shrink and move the whole picture into the space the controls leave: under a dock at the side, or above one at the bottom. Null when it is too small to help. */
export function fitBeside(width: number, height: number, dock: Box, isAtBottom: boolean, below = 0): { scale: number; x: number; y: number } | null {
  const free = isAtBottom ? { x: 0, y: 0, w: width, h: dock.top } : { x: dock.right, y: 0, w: width - dock.right, h: height - below };
  const scale = Math.min((free.w - GAP * 2) / width, (free.h - GAP * 2) / height);
  if (!(scale > 0.1) || scale >= 1) return null;
  return { scale, x: free.x + free.w / 2 - width / 2, y: free.y + free.h / 2 - height / 2 };
}

/** While `on`, shows the whole picture beside the controls instead of partly behind them, for placing things on it. Only how it is shown changes, not what is saved or recorded. */
export function useFitBesidePanel(on: boolean, isMobile: boolean, pictureRef: RefObject<HTMLElement | null>, frameRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const picture = pictureRef.current, dock = frameRef.current?.querySelector<HTMLElement>('[data-role="dock"]');
    if (!on || !picture || !dock) return;
    const { style } = picture;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // `translate` and `scale` sit beside `transform`, which the beat shake uses.
    style.transition = calm ? '' : 'translate 250ms ease-out, scale 250ms ease-out';
    const place = () => {
      const fit = fitBeside(window.innerWidth, window.innerHeight, dock.getBoundingClientRect(), isMobile, SHUFFLE_BAR);
      style.translate = fit ? `${fit.x}px ${fit.y}px` : '';
      style.scale = fit ? String(fit.scale) : '';
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(dock);
    window.addEventListener('resize', place);
    return () => { watch.disconnect(); window.removeEventListener('resize', place); style.translate = ''; style.scale = ''; };
  }, [on, isMobile, pictureRef, frameRef]);
}
