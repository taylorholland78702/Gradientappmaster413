import { useEffect, useSyncExternalStore } from 'react';
import { meter } from '../utils/loudness';
import { IS_PLUGIN } from '../utils/pluginHost';

// "Meters" in the Audio panel. Kept per device, and measured for as long as they are on, whichever panel is open: the loudness of a
// whole song needs the whole song.
const KEY = 'wavMeters';
let isOn = ((): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function setMetersOn(on: boolean): void {
  isOn = on;
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* not saved this time */ }
  if (on) meter.reset();
  listeners.forEach(l => l());
}
export const useMetersOn = (): boolean => useSyncExternalStore(subscribe, () => isOn, () => false);

const WINDOW = 16384; // a third of a second, so a slow picture does not leave gaps in what is measured

/** Feeds the meter from whatever the app is listening to. In the plugin the sound comes straight from the track instead (see pluginHost). */
export function useMeterFeed({ analyserRef, isAudioEnabled, analyserVersion }: { analyserRef: { current: AnalyserNode | null }; isAudioEnabled: boolean; analyserVersion: number }) {
  const on = useMetersOn();
  useEffect(() => {
    const heard = analyserRef.current;
    if (!on || !isAudioEnabled || !heard || IS_PLUGIN) { if (!IS_PLUGIN) meter.stop(); return; }
    const ctx = heard.context, rate = ctx.sampleRate;
    // Always two sides: one from a single microphone goes to both.
    const both = ctx.createGain();
    both.channelCount = 2; both.channelCountMode = 'explicit'; both.channelInterpretation = 'speakers';
    const split = ctx.createChannelSplitter(2);
    heard.connect(both); both.connect(split);
    const sides = [0, 1].map(side => { const a = ctx.createAnalyser(); a.fftSize = WINDOW; split.connect(a, side); return { a, data: new Float32Array(WINDOW) }; });
    let raf = 0, last = ctx.currentTime, still = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = ctx.currentTime, fresh = Math.min(WINDOW, Math.round((now - last) * rate));
      if (fresh <= 0) { if (++still > 30) meter.stop(); return; }
      last = now; still = 0;
      for (const s of sides) s.a.getFloatTimeDomainData(s.data);
      meter.push(sides[0].data.subarray(WINDOW - fresh), sides[1].data.subarray(WINDOW - fresh), rate);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      try { heard.disconnect(both); } catch { /* its context was closed */ }
      both.disconnect(); split.disconnect();
      meter.stop();
    };
  }, [on, isAudioEnabled, analyserRef, analyserVersion]);
}
