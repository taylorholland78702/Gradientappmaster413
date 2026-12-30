import { isPicturePaused } from '../utils/pictureClock';
import { useEffect } from 'react';
import { createAudioEngine } from '../utils/audioEngine';
import { audioMotion, motionSettings, motionFromEngine, NEUTRAL_MOTION } from '../utils/audioMotion';
import { hostTempo } from '../utils/pluginHost';
import { isFlashReduced } from './useReduceFlash';

// Runs the audio engine whenever sound is arriving (a file, a mic or a shared tab) and Motion is on, and publishes what the picture
// should do into audioMotion. It needs no other audio switch: if sound is playing, the artwork moves in time with it.
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__audioMotion = audioMotion; // for testing from a browser

export function useAudioMotion({ analyserRef, isAudioEnabled, analyserVersion }: {
  analyserRef: { current: AnalyserNode | null };
  isAudioEnabled: boolean;
  analyserVersion: number;
}) {
  useEffect(() => {
    const analyser = analyserRef.current;
    if (!isAudioEnabled || !analyser) { Object.assign(audioMotion, NEUTRAL_MOTION); return; }
    const engine = createAudioEngine({ sampleRate: analyser.context.sampleRate });
    const spectrum = new Float32Array(analyser.frequencyBinCount);
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (isPicturePaused()) return;
      if (motionSettings.level === 'off') { if (audioMotion.active) Object.assign(audioMotion, NEUTRAL_MOTION); return; }
      analyser.getFloatFrequencyData(spectrum);
      const e = engine.update(spectrum, performance.now());
      // A music program knows its own tempo and where the bar starts, so there is nothing to work out by ear.
      const song = hostTempo();
      const m = motionFromEngine(song ? { ...e, ...song, confidence: 1 } : e, motionSettings, isFlashReduced());
      // ease back to rest rather than snapping when the sound stops
      const settle = e.energy < 0.02 && e.hit < 0.02;
      Object.assign(audioMotion, m, { active: true });
      if (settle) { audioMotion.zoom += (1 - audioMotion.zoom) * 0.5; audioMotion.speed += (1 - audioMotion.speed) * 0.5; }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); Object.assign(audioMotion, NEUTRAL_MOTION); };
  }, [analyserRef, isAudioEnabled, analyserVersion]);
}
