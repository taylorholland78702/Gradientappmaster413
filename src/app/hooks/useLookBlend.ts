import { beatNow, isPicturePaused, pictureNow } from '../utils/pictureClock';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { blendColors, blendLooks, blendWeights } from '../utils/blendLooks';
import { blendLive, getLookBlend, setLookBlend, swing, turnsAt, useLookBlendState, type BlendSide } from '../utils/lookBlend';
import { isTrying } from '../utils/lookVariations';
import { barPosition } from '../utils/modSources';
import { sanitizeSnapshot } from '../utils/sanitizeSnapshot';
import { SHARE_AUDIO_ONLY, SHARE_NEVER, isClock } from '../constants/shareRelevance';
import type { ColorRGB } from '../constants/gradientEffects';
import type { Snapshot } from './snapshotTypes';

/** While a blend moves, the whole look is put on screen this often; the fades and colors in between are drawn every frame. */
const APPLY_MS = 125;
/** And never so often that it takes more than about a fifth of the time on a slow device. */
const APPLY_SHARE = 5;
const EASE_IN_MS = 800;

// What a moving blend, or the picture's own motion, changes by itself. Anything else that changes was changed by hand.
const MOVES = new Set(['gradientColors', 'targetColors', 'gradientAngle', 'targetAngle', 'zoom', 'targetZoom', 'resolutionMultiplier', 'blendGradient', 'blendEffects', 'layers', 'structuralSeed']);
const byHand = (look: object): string => JSON.stringify(Object.entries(look).filter(([k]) => !MOVES.has(k) && !isClock(k) && !SHARE_NEVER.has(k) && !SHARE_AUDIO_ONLY.has(k)));

/** "Blend two looks": puts the mix at the slider's place on screen, or moves it there and back by itself. */
export function useLookBlend({ getSnapshot, applyCandidate, beforeFirst, saveCurrentState, animValuesRef, gradientColorsRef, targetColorsRef, gradientAngleRef, targetAngleRef, drawParamsDirtyRef }: {
  getSnapshot: () => Snapshot;
  applyCandidate: (snapshot: Snapshot) => void;
  /** Called once per pair, before the first mix replaces the look on screen. */
  beforeFirst: () => void;
  saveCurrentState: () => void;
  animValuesRef: MutableRefObject<object>;
  gradientColorsRef: MutableRefObject<ColorRGB[]>;
  targetColorsRef: MutableRefObject<ColorRGB[]>;
  gradientAngleRef: MutableRefObject<number>;
  targetAngleRef: MutableRefObject<number>;
  drawParamsDirtyRef: MutableRefObject<boolean>;
}) {
  // The slider reports faster than the screen draws; only the latest place matters.
  const frame = useRef(0);
  const put = (moving: boolean): Snapshot | null => {
    const { from, to, amount, started } = getLookBlend();
    if (!from || !to || isTrying()) return null;
    if (!started) { beforeFirst(); saveCurrentState(); setLookBlend({ started: true }); }
    // The saved clocks lag the running ones by up to a quarter of a second, which would show as a hitch each time.
    const now: Record<string, unknown> = { ...getSnapshot() };
    for (const [k, v] of Object.entries(animValuesRef.current)) if (isClock(k) && k in now) now[k] = v;
    const look = blendLooks(from.data, to.data, amount, now) as Snapshot;
    // A moving blend leaves the turning of the picture alone.
    if (moving) { look.gradientAngle = gradientAngleRef.current; look.targetAngle = targetAngleRef.current; }
    applyCandidate(look);
    return look;
  };
  const latest = useRef({ put, getSnapshot });
  latest.current = { put, getSnapshot };
  const show = () => { if (!frame.current) frame.current = requestAnimationFrame(() => { frame.current = 0; latest.current.put(false); }); };

  const { moving, pace, seconds, bars, from, to } = useLookBlendState();
  useEffect(() => {
    if (!moving || !from || !to) return;
    const start = pictureNow();
    const startAmount = getLookBlend().amount;
    const startTurns = turnsAt(startAmount);
    let raf = 0, last = start, appliedAt = -Infinity, wait = APPLY_MS;
    let applied: Snapshot | null = null, mine: string | null = null, watchCost = false;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (isTrying() || isPicturePaused()) return;
      const now = pictureNow();
      if (watchCost) { wait = Math.max(APPLY_MS, (now - last) * APPLY_SHARE); watchCost = false; }
      last = now;
      const target = pace === 'bars' ? swing(barPosition(beatNow() / 1000) / bars) : swing(startTurns + (now - start) / 1000 / seconds);
      // Bars turn on the beat wherever the slider was, so the first moment eases over to them.
      const ease = Math.min(1, (now - start) / EASE_IN_MS);
      const t = Math.min(0.999, Math.max(0.001, startAmount + (target - startAmount) * (pace === 'bars' ? ease : 1)));

      const current = latest.current.getSnapshot();
      if (applied && mine === null && current.blendEffects === applied.blendEffects) mine = byHand(current);
      if (now - appliedAt >= wait && (appliedAt < 0 || mine !== null)) {
        // Something was changed by hand: that is the look they want now, so the movement stops there.
        if (mine !== null && byHand(current) !== mine) { setLookBlend({ moving: false }); return; }
        setLookBlend({ amount: t });
        applied = latest.current.put(true);
        mine = null;
        appliedAt = now;
        watchCost = true;
      }
      blendLive.on = true;
      blendLive.t = t;
      blendLive.weights = blendWeights(from.data, to.data, t);
      const colors = blendColors(from.data, to.data, t);
      if (colors) { gradientColorsRef.current = colors; targetColorsRef.current = colors.map(c => ({ ...c })); }
      drawParamsDirtyRef.current = true;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); blendLive.on = false; };
  }, [moving, pace, seconds, bars, from, to]);

  const setBlendAmount = (amount: number) => { setLookBlend({ amount, moving: false }); show(); };
  const setBlendSide = (which: 'from' | 'to', side: Omit<BlendSide, 'data'> & { data?: object }) => {
    // No data means the look on screen.
    const data = sanitizeSnapshot((side.data ?? getSnapshot()) as Snapshot);
    setLookBlend({ [which]: { ...side, data }, amount: 0.5 });
    show();
  };
  return { setBlendAmount, setBlendSide };
}
