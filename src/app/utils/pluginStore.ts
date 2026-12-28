// Saved presets, shows and settings live in localStorage. In the plugin that belongs to one music program (or to nobody, on Linux), so
// the plugin keeps it in a file of its own that every music program and the desktop app share. Imported before anything else in
// main.tsx, because many modules read their setting as they load.
import { DISPLAY_SYNC_KEY } from '../constants/displayMode';

interface StoreWindow { __JUCE__?: { backend?: { emitEvent: (id: string, payload: unknown) => void }; initialisationData?: { wavStore?: string[] } } }

const WAIT_MS = 400;
/** Written many times a second for the display window, and worth nothing afterwards. */
const PASSING = new Set([DISPLAY_SYNC_KEY]);

/** Fills `storage` from what was kept, then hands every change to `send` (null: removed), shortly after the last one to that key. */
export function shareStorage(storage: Storage, kept: string, send: (key: string, value: string | null) => void): void {
  try {
    const all: Record<string, unknown> = JSON.parse(kept || '{}');
    for (const [k, v] of Object.entries(all)) if (typeof v === 'string') storage.setItem(k, v);
  } catch { /* unreadable: start from what the web view has */ }
  const waiting = new Map<string, number>();
  const changed = (key: string) => {
    if (PASSING.has(key)) return;
    window.clearTimeout(waiting.get(key));
    waiting.set(key, window.setTimeout(() => { waiting.delete(key); send(key, storage.getItem(key)); }, WAIT_MS));
  };
  const set = Storage.prototype.setItem, remove = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (key, value) { set.call(this, key, value); if (this === storage) changed(String(key)); };
  Storage.prototype.removeItem = function (key) { remove.call(this, key); if (this === storage) changed(String(key)); };
}

const host = typeof window === 'undefined' ? undefined : (window as unknown as StoreWindow).__JUCE__;
const kept = host?.initialisationData?.wavStore?.[0];
if (host?.backend && typeof kept === 'string') {
  const backend = host.backend;
  try { shareStorage(window.localStorage, kept, (key, value) => backend.emitEvent('wavStore', { key, value })); } catch { /* storage blocked */ }
}
