import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { CaretLeft, CaretRight, Pause, Play } from '@phosphor-icons/react';
import { ChoiceChips } from './choice';
import { Switch } from './Switch';
import { EFFECT_LABELS } from '../constants/effectRegistry';
import { BREAKDOWN_SECONDS, breakdownAt, breakdownLive, easeToStep, type BreakdownSeconds } from '../utils/lookBreakdown';
import { getVideoLoop, setVideoLoop } from '../hooks/useGifLoop';
import { LOOP_SETTLE_SEC, recordLoop } from '../utils/videoLoop';

export interface BreakdownBarProps {
  gradientName: string;
  effects: readonly string[];
  drawParamsDirtyRef: MutableRefObject<boolean>;
  isRecording: boolean;
  isEncoding: boolean;
  recordVideo: () => void;
  onDone: () => void;
}

const ICON_BUTTON = 'wav-choice min-w-11 text-white bg-wav-field hover:bg-wav-hover disabled:opacity-50';

/** The controls under a look being shown step by step. The picture runs from here for as long as this is on screen. */
export function BreakdownBar({ gradientName, effects, drawParamsDirtyRef, isRecording, isEncoding, recordVideo, onDone }: BreakdownBarProps) {
  const [playing, setPlaying] = useState(true);
  const [seconds, setSeconds] = useState<BreakdownSeconds>(10);
  const [names, setNames] = useState(true);
  const [step, setStep] = useState(0);
  const count = effects.length;
  const nameOf = (i: number) => (i === 0 ? gradientName : EFFECT_LABELS[effects[i - 1]] ?? effects[i - 1]);
  // The running clock reads the latest values without being restarted by them.
  const now = useRef({ playing, seconds, names, step, effects, nameOf });
  now.current = { playing, seconds, names, step, effects, nameOf };
  const startedAt = useRef(0);

  useEffect(() => {
    let raf = 0, last = performance.now(), weights: number[] = [];
    startedAt.current = last;
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick);
      const { playing, seconds, names, effects, nameOf } = now.current;
      let { step } = now.current, alpha = 1;
      if (playing) {
        const at = breakdownAt((time - startedAt.current) / 1000 / seconds, effects.length);
        weights = at.weights; alpha = at.labelAlpha;
        if (at.step !== step) setStep(at.step);
        step = at.step;
      } else weights = easeToStep(weights, step, effects.length, (time - last) / 1000);
      last = time;
      breakdownLive.on = true;
      breakdownLive.weights = Object.fromEntries(effects.map((e, i) => [e, weights[i]]));
      breakdownLive.label = names ? (step === 0 ? nameOf(0) : `+ ${nameOf(step)}`) : '';
      breakdownLive.labelAlpha = alpha;
      drawParamsDirtyRef.current = true;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); breakdownLive.on = false; breakdownLive.weights = {}; breakdownLive.label = ''; drawParamsDirtyRef.current = true; };
  }, [drawParamsDirtyRef]);

  // A video starts from the first step. A looping one holds back its first moment (utils/videoLoop.ts), so the trip starts after that.
  useEffect(() => { if (isRecording) startedAt.current = performance.now() + (recordLoop.sec > 0 ? LOOP_SETTLE_SEC + recordLoop.blend : 0) * 1000; }, [isRecording]);

  const go = (to: number) => { setPlaying(false); setStep((to + count + 1) % (count + 1)); };
  const play = () => {
    // Carries on from the step on screen.
    startedAt.current = performance.now() - ((step + 0.5) / (count + 2)) * seconds * 1000;
    setPlaying(true);
  };
  const record = () => {
    setPlaying(true);
    // The recorder reads the length as it starts; the user's own choice is put back.
    const before = getVideoLoop();
    if (!isRecording) setVideoLoop(seconds);
    recordVideo();
    setVideoLoop(before);
  };
  const busy = isRecording || isEncoding;
  const keys = useRef({ go, onDone, busy });
  keys.current = { go, onDone, busy };
  useEffect(() => {
    // The app's own shortcuts would change the look being shown.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') return;
      e.stopImmediatePropagation();
      if (keys.current.busy) return;
      if (e.key === 'ArrowLeft') keys.current.go(now.current.step - 1);
      else if (e.key === 'ArrowRight') keys.current.go(now.current.step + 1);
      else if (e.key === 'Escape') { e.preventDefault(); keys.current.onDone(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div role="dialog" aria-label="Step by step" className="wav-mobile fixed z-[55] left-1/2 -translate-x-1/2 flex flex-col gap-2 p-3 bg-wav-surface border border-wav-line-strong w-[min(22rem,calc(100vw-1.5rem))]" style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}>
      <div className="flex items-center gap-1">
        <button className={ICON_BUTTON} aria-label="Previous step" disabled={busy} onClick={() => go(step - 1)}><CaretLeft className="w-4 h-4" /></button>
        <div className="flex-1 min-w-0 text-center">
          <p className="text-[13px] text-white font-semibold truncate">{step === 0 ? nameOf(0) : `+ ${nameOf(step)}`}</p>
          <p className="text-[10px] text-wav-text-2">{step + 1} of {count + 1}</p>
        </div>
        <button className={ICON_BUTTON} aria-label={playing ? 'Pause' : 'Play'} disabled={busy} onClick={() => (playing ? setPlaying(false) : play())}>{playing ? <Pause weight="fill" className="w-4 h-4" /> : <Play weight="fill" className="w-4 h-4" />}</button>
        <button className={ICON_BUTTON} aria-label="Next step" disabled={busy} onClick={() => go(step + 1)}><CaretRight className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-2 items-center">
        <ChoiceChips<BreakdownSeconds> ariaLabel="One trip through takes" value={seconds} onChange={(s) => setSeconds(s)} disabled={busy} options={BREAKDOWN_SECONDS.map(s => ({ id: s, label: `${s}s` }))} />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-white" title="Writes each step's name on the picture, and on a video of it">Names</span>
          <Switch on={names} onChange={setNames} label="Names on the picture" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <button className="wav-choice text-[10px] bg-wav-field text-white hover:bg-wav-hover disabled:opacity-50" disabled={isEncoding} onClick={record}>{isEncoding ? 'Finishing video…' : isRecording ? 'Stop recording' : `Record a ${seconds}s loop`}</button>
        <button className="wav-choice text-[10px] bg-white text-black font-bold disabled:opacity-50" disabled={busy} onClick={onDone}>Done</button>
      </div>
    </div>
  );
}
