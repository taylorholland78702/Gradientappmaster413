import { useRef } from 'react';
import { blendLooks } from '../utils/blendLooks';
import { getLookBlend, setLookBlend, type BlendSide } from '../utils/lookBlend';
import { isTrying } from '../utils/lookVariations';
import { sanitizeSnapshot } from '../utils/sanitizeSnapshot';
import type { Snapshot } from './snapshotTypes';

/** "Blend two looks": puts the mix at the slider's place on screen. */
export function useLookBlend({ getSnapshot, applyCandidate, beforeFirst, saveCurrentState }: {
  getSnapshot: () => Snapshot;
  applyCandidate: (snapshot: Snapshot) => void;
  /** Called once per pair, before the first mix replaces the look on screen. */
  beforeFirst: () => void;
  saveCurrentState: () => void;
}) {
  // The slider reports faster than the screen draws; only the latest place matters.
  const frame = useRef(0);
  const latest = useRef<() => void>(() => {});
  latest.current = () => {
    const { from, to, amount, started } = getLookBlend();
    if (!from || !to || isTrying()) return;
    if (!started) { beforeFirst(); saveCurrentState(); setLookBlend({ started: true }); }
    applyCandidate(blendLooks(from.data, to.data, amount, getSnapshot()) as Snapshot);
  };
  const show = () => { if (!frame.current) frame.current = requestAnimationFrame(() => { frame.current = 0; latest.current(); }); };

  const setBlendAmount = (amount: number) => { setLookBlend({ amount }); show(); };
  const setBlendSide = (which: 'from' | 'to', side: Omit<BlendSide, 'data'> & { data?: object }) => {
    // No data means the look on screen.
    const data = sanitizeSnapshot((side.data ?? getSnapshot()) as Snapshot);
    setLookBlend({ [which]: { ...side, data }, amount: 0.5 });
    show();
  };
  return { setBlendAmount, setBlendSide };
}
