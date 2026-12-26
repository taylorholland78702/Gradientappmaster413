import type { RefObject } from 'react';
import { IS_DISPLAY_MODE } from '../constants/displayMode';
import { getHolds } from '../utils/shuffleHolds';
import { getVariations, isTrying, lookVariations, setVariations, type Variation } from '../utils/lookVariations';
import { forgetLookBlend } from '../utils/lookBlend';
import { takePicture } from '../utils/lookPictures';
import { isDullFrame, measureCanvas } from '../utils/frameQuality';
import { freezeFrame, waitForFrames } from './useShuffleQualityGate';
import type { Snapshot } from './snapshotTypes';

/** "More like this": draws six variations of the look on screen behind a still copy of it, and takes a picture of each. */
export function useLookVariations({ canvasRef, getSnapshot, applyCandidate, beforeFirstPick, saveCurrentState }: {
  canvasRef: RefObject<HTMLCanvasElement>;
  getSnapshot: () => Snapshot;
  applyCandidate: (snapshot: Snapshot) => void;
  /** Called before the first of a set replaces the look they were made from. */
  beforeFirstPick: () => void;
  saveCurrentState: () => void;
}) {
  const makeVariations = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isTrying() || IS_DISPLAY_MODE || document.hidden) return;
    const base = getSnapshot();
    const overlay = freezeFrame(canvas);
    setVariations({ trying: true });
    const list: Variation[] = [];
    try {
      const holds = getHolds();
      const looks = lookVariations(base, holds);
      for (let i = 0; i < looks.length; i++) {
        let look = looks[i];
        // One more go at a variation that came out blank.
        for (let attempt = 0; attempt < 2; attempt++) {
          applyCandidate(look);
          // Twice: some effects draw a frame late, and would still show the one before.
          await waitForFrames(); await waitForFrames();
          const stats = measureCanvas(canvas);
          if (attempt === 0 && stats && isDullFrame(stats, look.gradientType)) { look = lookVariations(base, holds)[i]; continue; }
          break;
        }
        const url = takePicture(canvas);
        if (url) list.push({ url, data: look });
      }
    } finally {
      applyCandidate(base);
      await waitForFrames();
      overlay?.remove();
      setVariations({ trying: false, list, picked: null });
    }
  };
  const pickVariation = (index: number) => {
    const { list, picked } = getVariations();
    if (isTrying() || !list[index] || picked === index) return;
    if (picked === null) beforeFirstPick();
    forgetLookBlend();
    saveCurrentState();
    applyCandidate(list[index].data as Snapshot);
    setVariations({ picked: index });
  };
  return { makeVariations, pickVariation };
}
