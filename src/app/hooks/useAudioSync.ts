import { useCallback, useSyncExternalStore } from 'react';

// "Sync delay": how long the picture waits before it reacts to sound, 0 to 500 ms. When sound reaches the speakers later than
// it reaches the app (Bluetooth speakers and headphones, a TV or AirPlay, a tab or file played through a slow output) the picture
// leads the sound; delaying what the picture hears lines the two up. It can only delay, never advance, so 0 is "as soon as it
// is heard". Kept per device like Calm (it describes your speakers, not a look), so it never changes a saved preset or an export.
// It lives in a small store so the audio code and the Audio panel can both use it without wiring through the app.
export const AUDIO_SYNC_MAX_MS = 500;
const KEY = 'wavAudioSyncMs';

const clamp = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(AUDIO_SYNC_MAX_MS, Math.round(v))) : 0);
function read(): number {
  try { const s = localStorage.getItem(KEY); if (s !== null) return clamp(Number(s)); } catch { /* storage blocked: fall through */ }
  return 0;
}

let value = read();
const listeners = new Set<() => void>();
export function setAudioSyncMs(ms: number): void {
  const v = clamp(ms);
  if (v === value) return;
  value = v;
  try { localStorage.setItem(KEY, String(v)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getAudioSyncMs = (): number => value;
export const subscribeAudioSync = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useAudioSync(): [number, (ms: number) => void] {
  const v = useSyncExternalStore(subscribeAudioSync, getAudioSyncMs, () => 0);
  const set = useCallback((ms: number) => setAudioSyncMs(ms), []);
  return [v, set];
}
