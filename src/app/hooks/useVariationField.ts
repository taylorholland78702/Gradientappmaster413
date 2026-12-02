import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { Snapshot } from './snapshotTypes';
import { makeVariations } from '../utils/variations';

// The variation field: looks around the current one, shown as stills, as many as the screen has room for. Each neighbour is put
// on the canvas for a few frames and a small picture of it is taken, then the look you had is put back. While that happens the
// field's own panel covers the canvas, so nothing flickers. Choosing a tile saves the look you had (so Undo returns to it) and
// puts the chosen one on.
const SETTLE_FRAMES = 4;
const SETTLE_MS = 110;
const MAX_TILES = 20;                                   // each tile takes about a second to render
const waitForFrames = () => new Promise<void>(resolve => {
  const t0 = performance.now(); let n = 0;
  const tick = () => { if (++n >= SETTLE_FRAMES && performance.now() - t0 >= SETTLE_MS) resolve(); else requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});

export interface Tile { label: string; thumb: string; snapshot: Snapshot }

function grab(canvas: HTMLCanvasElement, ratio: number): string {
  const h = 260, w = Math.round(h * ratio);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  // centre-crop the canvas to the tile's shape
  let sw = canvas.width, sh = canvas.height;
  if (sw / sh > ratio) sw = sh * ratio; else sh = sw / ratio;
  ctx.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.72);
}

export interface VariationFieldParams {
  canvasRef: MutableRefObject<HTMLCanvasElement>;
  buildSnapshot: () => Snapshot;
  applyCandidate: (snapshot: Snapshot) => void;
  saveCurrentState: () => void;
}

export function useVariationField({ canvasRef, buildSnapshot, applyCandidate, saveCurrentState }: VariationFieldParams) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [strength, setStrength] = useState(0.5);
  const [count, setCountState] = useState(0);            // tiles the screen has room for, set by the grid once it is measured
  const [ratio, setRatio] = useState(1.6);               // shape of a tile
  const [center, setCenter] = useState<Tile | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [gen, setGen] = useState(0);
  const openedRef = useRef<Snapshot | null>(null);
  const centerRef = useRef<{ snapshot: Snapshot; label: string } | null>(null);
  const runRef = useRef(0);
  const fns = useRef({ buildSnapshot, applyCandidate, saveCurrentState });
  fns.current = { buildSnapshot, applyCandidate, saveCurrentState };

  const setCount = useCallback((n: number, r: number) => { setCountState(Math.max(0, Math.min(MAX_TILES, n))); setRatio(r); }, []);

  // render the neighbours of the centre look, then put the opened look back
  const generate = useCallback(async (centerSnap: Snapshot, centerLabel: string, str: number, n: number, r: number) => {
    const canvas = canvasRef.current;
    const opened = openedRef.current;
    if (!canvas || !opened || n < 2) return;
    const run = ++runRef.current;
    setBusy(true); setProgress(0);
    try {
      const variants = makeVariations(centerSnap, str, Math.random, n - 1);
      fns.current.applyCandidate(centerSnap);
      await waitForFrames();
      const centerTile: Tile = { label: centerLabel, thumb: grab(canvas, r), snapshot: centerSnap };
      const out: Tile[] = [];
      for (let i = 0; i < variants.length; i++) {
        if (run !== runRef.current) return;
        fns.current.applyCandidate(variants[i].snapshot);
        await waitForFrames();
        out.push({ label: variants[i].label, thumb: grab(canvas, r), snapshot: variants[i].snapshot });
        setProgress(i + 1);
      }
      if (run !== runRef.current) return;
      setCenter(centerTile); setTiles(out); setSelected(centerTile);
    } finally {
      if (run === runRef.current) { fns.current.applyCandidate(opened); setBusy(false); }
    }
  }, [canvasRef]);

  const openField = useCallback(() => {
    const snap = fns.current.buildSnapshot();
    openedRef.current = snap;
    centerRef.current = { snapshot: snap, label: 'now' };
    setCenter(null); setTiles([]); setSelected(null);
    setOpen(true); setGen(g => g + 1);
  }, []);

  const close = useCallback(() => {
    runRef.current++;                                  // stop a run in progress
    const opened = openedRef.current;
    if (opened) fns.current.applyCandidate(opened);    // always leave things as they were
    openedRef.current = null;
    setOpen(false); setBusy(false);
  }, []);

  const choose = useCallback((tile: Tile) => {
    runRef.current++;
    fns.current.saveCurrentState();                    // Undo returns to the look from before the field
    fns.current.applyCandidate(tile.snapshot);
    openedRef.current = null;
    setOpen(false); setBusy(false);
  }, []);

  const mutate = useCallback((tile: Tile) => { centerRef.current = { snapshot: tile.snapshot, label: tile.label }; setGen(g => g + 1); }, []);
  const again = useCallback(() => setGen(g => g + 1), []);

  // (re)render when the field opens, the screen size changes how many tiles fit, the step size changes, or new neighbours are asked for
  useEffect(() => {
    if (!open || count < 2 || !centerRef.current) return;
    const id = window.setTimeout(() => {
      const c = centerRef.current;
      if (c) void generate(c.snapshot, c.label, strength, count, ratio);
    }, 300);
    return () => window.clearTimeout(id);
  }, [open, count, ratio, strength, gen, generate]);
  useEffect(() => () => { runRef.current++; }, []);

  return { open, busy, progress, strength, setStrength, count, setCount, center, tiles, selected, setSelected, openField, close, choose, mutate, again };
}
