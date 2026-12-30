import { isPicturePaused } from '../utils/pictureClock';
import { useEffect } from 'react';
import { eqHear, eqSilence } from '../utils/eqReact';
import { audioSpectrum, bandEdges, summarizeSpectrum, summarizeWave, SPEC_BANDS } from '../utils/audioSpectrum';

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as Record<string, unknown>).__audioSpectrum = audioSpectrum; // for testing from a browser

// Reads the analyser every frame while sound is arriving, so the Spectrum gradients can draw it. Needs no other audio switch.
export function useAudioSpectrum({ analyserRef, isAudioEnabled, analyserVersion }: {
  analyserRef: { current: AnalyserNode | null };
  isAudioEnabled: boolean;
  analyserVersion: number;
}) {
  useEffect(() => {
    const analyser = analyserRef.current;
    const reset = () => { audioSpectrum.active = false; audioSpectrum.bands.fill(0); audioSpectrum.wave.fill(0); audioSpectrum.level = 0; eqSilence(); };
    if (!isAudioEnabled || !analyser) { reset(); return; }
    const freq = new Uint8Array(analyser.frequencyBinCount);
    const time = new Uint8Array(analyser.fftSize);
    const edges = bandEdges(analyser.frequencyBinCount, analyser.context.sampleRate, SPEC_BANDS);
    const state = { peak: 0.2 };
    let raf = 0, last = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (isPicturePaused()) { last = performance.now(); return; }
      const now = performance.now(); const dt = now - last; last = now;
      analyser.getByteFrequencyData(freq);
      analyser.getByteTimeDomainData(time);
      eqHear(freq, analyser.context.sampleRate, dt);
      summarizeSpectrum(freq, edges, audioSpectrum.bands, state, dt);
      summarizeWave(time, audioSpectrum.wave);
      let m = 0; for (let i = 0; i < SPEC_BANDS; i++) m += audioSpectrum.bands[i]; audioSpectrum.level = m / SPEC_BANDS;
      audioSpectrum.active = true;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); reset(); };
  }, [analyserRef, isAudioEnabled, analyserVersion]);
}
