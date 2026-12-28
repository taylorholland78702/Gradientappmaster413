import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { nextSheetSize, settleSheet, SHEET_ORDER, type SheetHeights, type SheetSize } from '../utils/sheet';

/** Dragging the phone panel by its title bar. The height is written straight to the element while the finger is down, so
 *  the tab inside doesn't re-render on every move; React takes over again when it comes to rest. */
export function useSheetDrag({ drawerRef, heights, tab, onClose }: { drawerRef: RefObject<HTMLDivElement>; heights: SheetHeights; tab: string | null; onClose: () => void }) {
  const [size, setSize] = useState<SheetSize>('half');
  // A panel left at its smallest opens the next tab at half: the smallest is for adjusting, not for choosing.
  useEffect(() => { setSize(s => (s === 'peek' ? 'half' : s)); }, [tab]);
  const drag = useRef<{ startY: number; startHeight: number; height: number; y: number; time: number; velocity: number } | null>(null);
  const wasDragged = useRef(false);
  const show = (height: number) => { drawerRef.current?.style.setProperty('--sheet-h', `${height}px`); };

  // Times are the events' own: while the artwork is busy drawing, moves are handled late and in bunches.
  const end = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    drag.current = null;
    const el = drawerRef.current;
    if (!d || !el) return;
    delete el.dataset.dragging;
    if (!wasDragged.current) return;
    // A finger that stopped before lifting isn't flicking.
    const to = settleSheet(d.height, e.timeStamp - d.time > 80 ? 0 : d.velocity, heights);
    if (to === 'closed') { onClose(); return; }
    show(heights[to]);
    setSize(to);
  };
  const handle = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const el = drawerRef.current;
      if (!el || drag.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      wasDragged.current = false;
      const height = el.offsetHeight;
      drag.current = { startY: e.clientY, startHeight: height, height, y: e.clientY, time: e.timeStamp, velocity: 0 };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current, el = drawerRef.current;
      if (!d || !el) return;
      if (!wasDragged.current && Math.abs(e.clientY - d.startY) < 6) return;
      wasDragged.current = true;
      el.dataset.dragging = '';
      const now = e.timeStamp;
      if (now > d.time) d.velocity = 0.6 * ((d.y - e.clientY) / (now - d.time)) + 0.4 * d.velocity;
      d.y = e.clientY; d.time = now;
      d.height = Math.max(0, Math.min(heights.full, d.startHeight + d.startY - e.clientY));
      show(d.height);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClick: () => { if (!wasDragged.current) setSize(nextSheetSize); wasDragged.current = false; },
    onKeyDown: (e: KeyboardEvent) => {
      const by = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!by) return;
      e.preventDefault(); e.stopPropagation();
      setSize(s => SHEET_ORDER[Math.max(0, Math.min(2, SHEET_ORDER.indexOf(s) + by))]);
    },
  };
  /** For the tabs in the title bar: dragging one drags the panel, tapping it does `onTap`. */
  const tabHandle = (onTap: () => void) => ({
    onPointerDown: handle.onPointerDown, onPointerMove: handle.onPointerMove, onPointerUp: end, onPointerCancel: end,
    onClick: () => { if (!wasDragged.current) onTap(); wasDragged.current = false; },
  });
  return { size, setSize, handle, tabHandle };
}

/** While a slider in the phone panel is being moved, everything in the panel but that slider's row steps aside so the
 *  artwork can be seen (see [data-sliding] in index.css). It starts with the first real change, not the touch, so scrolling
 *  over a slider never triggers it. Dials, pads, audio faders and the palette ramp do the same: the part marked
 *  data-drag-row stays, once the finger has moved a few pixels, so a tap does not blink the panel. */
export function useSlideAside(el: HTMLElement | null) {
  useEffect(() => {
    if (!el) return;
    let isDown = false;
    let row: HTMLElement | null = null;
    const down = () => { isDown = true; };
    const input = (e: Event) => {
      if (!isDown || row || !(e.target instanceof HTMLInputElement) || e.target.type !== 'range') return;
      row = e.target.closest<HTMLElement>('[data-slider-row]');
      stepAside();
    };
    const stepAside = () => {
      if (!row) return;
      row.dataset.slidingRow = '';
      el.dataset.sliding = '';
    };
    const up = () => {
      isDown = false;
      press = null;
      if (row) delete row.dataset.slidingRow;
      row = null;
      delete el.dataset.sliding;
    };
    // The drawn controls (role="slider") capture the pointer and never scroll, so pointer events are safe for them.
    let press: { x: number; y: number; row: HTMLElement } | null = null;
    const pointerDown = (e: globalThis.PointerEvent) => {
      const control = (e.target as Element).closest('[role="slider"]');
      const keep = control?.closest<HTMLElement>('[data-drag-row]');
      press = keep && el.contains(keep) ? { x: e.clientX, y: e.clientY, row: keep } : null;
    };
    const pointerMove = (e: globalThis.PointerEvent) => {
      if (!press || row || Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4) return;
      row = press.row;
      stepAside();
    };
    el.addEventListener('pointerdown', pointerDown);
    el.addEventListener('pointermove', pointerMove);
    // Touch and mouse rather than pointer events: a browser may cancel the pointer of a touch it still slides with.
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('mousedown', down);
    el.addEventListener('input', input);
    const ends = ['touchend', 'touchcancel', 'mouseup', 'blur'] as const;
    // Mouse drags on the drawn controls send no mouseup, only pointerup. A range slider's pointer may be cancelled mid-slide, so this is only for them.
    const pointerEnd = () => { if (press) up(); };
    window.addEventListener('pointerup', pointerEnd);
    window.addEventListener('pointercancel', pointerEnd);
    ends.forEach(n => window.addEventListener(n, up));
    return () => {
      up();
      el.removeEventListener('pointerdown', pointerDown);
      el.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerEnd);
      window.removeEventListener('pointercancel', pointerEnd);
      el.removeEventListener('touchstart', down);
      el.removeEventListener('mousedown', down);
      el.removeEventListener('input', input);
      ends.forEach(n => window.removeEventListener(n, up));
    };
  }, [el]);
}
