import { useCallback, useSyncExternalStore } from 'react';

// "Calm": how much the app is eased, in three separate parts, each 0 (as it is) to 1 (as gentle as it goes). Kept per device like
// Reduce flashing (how you like to watch, not part of a look), so it never changes a saved preset or what an export contains.
//  - motion: every gradient and effect clock runs slower,
//  - audio: the picture reacts less to sound,
//  - colour: saturation and contrast ease off a little.
// The master Intensity slider moves all three together; the fine-tune sliders move one. (Shuffle boldness is its own setting,
// see useShuffleIntensity, and Reduce flashing is its own switch.)
// It lives in a small store, not a prop, so the drawing code and the popout can both read it without wiring through the app.
const KEY = 'wavCalmChannels';
const OLD_KEY = 'wavCalm'; // one number for all three, from before they were split
export type CalmChannels = { motion: number; audio: number; colour: number };
export const CALM_KEYS = ['motion', 'audio', 'colour'] as const;

// How much each part is eased at a given amount (1 = unchanged).
export const calmMotion = (c: number): number => 1 - 0.8 * c;
export const calmAudio = (c: number): number => 1 - 0.65 * c;
export const calmFilter = (c: number): string => (c <= 0.01 ? 'none' : `saturate(${(1 - 0.3 * c).toFixed(3)}) contrast(${(1 - 0.15 * c).toFixed(3)})`);

const clamp = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
function read(): CalmChannels {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored !== null) {
      const o = JSON.parse(stored) as Partial<CalmChannels>;
      return { motion: clamp(Number(o.motion)), audio: clamp(Number(o.audio)), colour: clamp(Number(o.colour)) };
    }
    const old = localStorage.getItem(OLD_KEY);
    if (old !== null) { const c = clamp(Number(old)); return { motion: c, audio: c, colour: c }; }
  } catch { /* storage blocked or unreadable: fall through */ }
  return { motion: 0, audio: 0, colour: 0 };
}

let value: CalmChannels = read();
const listeners = new Set<() => void>();
export function setCalm(next: Partial<CalmChannels>): void {
  const v: CalmChannels = { motion: clamp(next.motion ?? value.motion), audio: clamp(next.audio ?? value.audio), colour: clamp(next.colour ?? value.colour) };
  if (v.motion === value.motion && v.audio === value.audio && v.colour === value.colour) return;
  value = v;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
// The current setting, for drawing code that has no access to the app's state. Cheap enough to call every frame.
export const getCalm = (): CalmChannels => value;

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const SERVER: CalmChannels = { motion: 0, audio: 0, colour: 0 };

export function useCalm(): [CalmChannels, (v: Partial<CalmChannels>) => void] {
  const v = useSyncExternalStore(subscribe, getCalm, () => SERVER);
  const set = useCallback((n: Partial<CalmChannels>) => setCalm(n), []);
  return [v, set];
}
