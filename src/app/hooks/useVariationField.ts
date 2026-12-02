import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { Snapshot } from './snapshotTypes';
import { makeVariations } from '../utils/variations';

// The variation field: nine looks around the current one, shown as stills. Each neighbour is put on the canvas for a few frames
// and a small picture of it is taken, then the look you had is put back. While that happens the field's own panel covers the
// canvas, so nothing flickers. Choosing a tile saves the look you had (so Undo returns to it) and puts the chosen one on.
const SETTLE_FRAMES = 4;
const SETTLE_MS = 110;
const waitForFrames = () => new Promise<void>(resolve => {
  const t0 = performance.now(); let n = 0;
  const tick = () => { if (++n >= SETTLE_FRAMES && performance.now() - t0 >= SETTLE_MS) resolve(); else requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});

export interface Tile { label: string; thumb: string; snapshot: Snapshot }

function grab(canvas: HTMLCanvasElement): string {
  const w = 360, h = 225;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  // centre-crop the canvas to the tile's 16:10
  const ratio = w / h; let sw = canvas.width, sh = canvas.height;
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
  const [strength, setStrengthState] = useState(0.5);
  const [center, setCenter] = useState<Tile | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const openedRef = useRef<Snapshot | null>(null);
  const runRef = useRef(0);
  const fns = useRef({ buildSnapshot, applyCandidate, saveCurrentState });
  fns.current = { buildSnapshot, applyCandidate, saveCurrentState };

  // render the neighbours of `centerSnap`, then put the opened look back
  const generate = useCallback(async (centerSnap: Snapshot, centerLabel: string, str: number) => {
    const canvas = canvasRef.current;
    const opened = openedRef.current;
    if (!canvas || !opened) return;
    const run = ++runRef.current;
    setBusy(true); setProgress(0);
    try {
      const variants = makeVariations(centerSnap, str);
      fns.current.applyCandidate(centerSnap);
      await waitForFrames();
      const centerTile: Tile = { label: centerLabel, thumb: grab(canvas), snapshot: centerSnap };
      const out: Tile[] = [];
      for (let i = 0; i < variants.length; i++) {
        if (run !== runRef.current) return;
        fns.current.applyCandidate(variants[i].snapshot);
        await waitForFrames();
        out.push({ label: variants[i].label, thumb: grab(canvas), snapshot: variants[i].snapshot });
        setProgress(i + 1);
      }
      if (run !== runRef.current) return;
      setCenter(centerTile); setTiles(out);
    } finally {
      if (run === runRef.current) { fns.current.applyCandidate(opened); setBusy(false); }
    }
  }, [canvasRef]);

  const openField = useCallback(() => {
    const snap = fns.current.buildSnapshot();
    openedRef.current = snap;
    setOpen(true); setCenter(null); setTiles([]);
    void generate(snap, 'now', strength);
  }, [generate, strength]);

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

  const mutate = useCallback((tile: Tile) => { void generate(tile.snapshot, tile.label, strength); }, [generate, strength]);
  const again = useCallback(() => { if (center) void generate(center.snapshot, center.label, strength); }, [generate, center, strength]);
  const setStrength = useCallback((v: number) => { setStrengthState(v); }, []);
  // a new strength regenerates once it stops changing
  useEffect(() => {
    if (!open || !center) return;
    const id = window.setTimeout(() => { void generate(center.snapshot, center.label, strength); }, 450);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strength]);
  useEffect(() => () => { runRef.current++; }, []);

  return { open, busy, progress, strength, setStrength, center, tiles, openField, close, choose, mutate, again };
}
