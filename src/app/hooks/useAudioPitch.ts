import { isPicturePaused } from '../utils/pictureClock';
import { useEffect } from 'react';
import { detectPitch } from '../utils/pitchDetect';
import { advancePitch, audioPitch, getPitchMode, NEUTRAL_PITCH } from '../utils/audioPitch';

// Listens for the note in whatever sound is arriving (a file, a mic or a shared tab) and publishes it into audioPitch for the draw.
// Does nothing, and costs nothing, while Follow the note is off.
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__audioPitch = audioPitch; // for testing from a browser

export function useAudioPitch({ analyserRef, isAudioEnabled, analyserVersion }: {
  analyserRef: { current: AnalyserNode | null };
  isAudioEnabled: boolean;
  analyserVersion: number;
}) {
  useEffect(() => {
    const analyser = analyserRef.current;
    if (!isAudioEnabled || !analyser) { Object.assign(audioPitch, NEUTRAL_PITCH); return; }
    const buf = new Float32Array(analyser.fftSize);
    const sr = analyser.context.sampleRate;
    let raf = 0, frame = 0, lastClearAt = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (isPicturePaused()) return;
      if (getPitchMode() === 'off') { if (audioPitch.active || audioPitch.size !== 1) Object.assign(audioPitch, NEUTRAL_PITCH); return; }
      if (frame++ % 3 !== 0) return; // about 20 readings a second is plenty for a note
      analyser.getFloatTimeDomainData(buf);
      const now = performance.now();
      const r = advancePitch(audioPitch, detectPitch(buf, sr), lastClearAt, now);
      lastClearAt = r.lastClearAt;
      Object.assign(audioPitch, r.view);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); Object.assign(audioPitch, NEUTRAL_PITCH); };
  }, [analyserRef, isAudioEnabled, analyserVersion]);
}
