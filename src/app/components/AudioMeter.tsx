import { useEffect, useRef, useState } from 'react';
import { rms, peak, levelToMeter, audioStatus, AUDIO_STATUS_TEXT, SILENT_METER } from '../utils/audioLevel';

// A live meter for the sound a take would record, with a warning when there is none. It listens to the same analyser the
// visuals use, but reads the raw signal, so it shows what is really coming in whatever the reactivity settings are.
export function AudioMeter({ hasSource, getAnalyser }: { hasSource: boolean; getAnalyser: () => AnalyserNode | null }) {
  const [meter, setMeter] = useState(0);
  const [silentFor, setSilentFor] = useState(0);
  const [recentPeak, setRecentPeak] = useState(0);
  const lastSoundRef = useRef(performance.now());
  const peakRef = useRef({ value: 0, at: 0 });
  useEffect(() => {
    let raf = 0, buf: Float32Array<ArrayBuffer> | null = null, lastPaint = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - lastPaint < 66) return; // about 15 updates a second is plenty for a meter
      lastPaint = now;
      const an = hasSource ? getAnalyser() : null;
      let m = 0, p = 0;
      if (an) {
        if (!buf || buf.length !== an.fftSize) buf = new Float32Array(an.fftSize);
        an.getFloatTimeDomainData(buf);
        m = levelToMeter(rms(buf)); p = peak(buf);
      }
      if (m >= SILENT_METER) lastSoundRef.current = now;
      if (p >= peakRef.current.value || now - peakRef.current.at > 1500) peakRef.current = { value: p, at: now };
      setMeter(m);
      setSilentFor(now - lastSoundRef.current);
      setRecentPeak(peakRef.current.value);
    };
    lastSoundRef.current = performance.now();
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hasSource, getAnalyser]);
  const status = audioStatus(hasSource, meter, silentFor, recentPeak);
  const warn = status !== 'ok';
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-wav-text-2" title="The sound a take would record">Sound level</span>
      <div className="h-1.5 w-full bg-wav-field" role="meter" aria-label="Sound level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(meter * 100)}>
        <div className={`h-full transition-[width] duration-75 ${status === 'hot' ? 'bg-wav-recording' : 'bg-white'}`} style={{ width: `${Math.round(meter * 100)}%` }} />
      </div>
      <p className={`text-[10px] ${warn ? 'text-wav-error' : 'text-wav-text-3'}`} role={warn ? 'alert' : undefined}>{AUDIO_STATUS_TEXT[status]}</p>
    </div>
  );
}
