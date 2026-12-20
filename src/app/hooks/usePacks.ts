import { useSyncExternalStore } from 'react';
import { PACKS, getPack, STARTER_LOOPS, ANALOG_LOOPS } from '../constants/packs';
import { STARTER_PACK_PRESETS } from '../constants/starterPackPresets';
import { ANALOG_PACK_PRESETS } from '../constants/analogPackPresets';
import { createShow, addSteps, setShowOrder, deleteShow, getShows } from './useShows';

// Which packs this device has added, and the shows each one created (so removing the pack takes its loops away again, and nothing
// else). Kept in this browser only, like Shows.
const KEY = 'wavPacks';
export type PackRecord = Record<string, { showIds: string[] }>;

export function sanitizePacks(raw: unknown): PackRecord {
  const out: PackRecord = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const p = getPack(id);
    if (!p || p.price !== 'free') continue; // only packs that ship with the app can be installed
    const ids = v && typeof v === 'object' && Array.isArray((v as { showIds?: unknown }).showIds) ? (v as { showIds: unknown[] }).showIds.filter((x): x is string => typeof x === 'string') : [];
    out[id] = { showIds: ids };
  }
  return out;
}
function read(): PackRecord { try { return sanitizePacks(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return {}; } }
let installed: PackRecord = read();
const listeners = new Set<() => void>();
const commit = (next: PackRecord) => {
  installed = next;
  try { localStorage.setItem(KEY, JSON.stringify(installed)); } catch { /* blocked: lasts until the page closes */ }
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getInstalledPacks = (): PackRecord => installed;
export function usePacks(): PackRecord { return useSyncExternalStore(subscribe, getInstalledPacks, () => ({} as PackRecord)); }
export const isPackInstalled = (id: string): boolean => !!installed[id];

// The built-in presets of every pack that has been added.
export const installedPackPresets = (rec: PackRecord = installed) => [...(rec.starter ? STARTER_PACK_PRESETS : []), ...(rec.analog ? ANALOG_PACK_PRESETS : [])];
// What each pack that ships with the app is made of: its looks and the loops that play them.
const CONTENT: Record<string, { presets: typeof STARTER_PACK_PRESETS; loops: typeof STARTER_LOOPS; prefix: string }> = {
  starter: { presets: STARTER_PACK_PRESETS, loops: STARTER_LOOPS, prefix: 'builtin-starter-' },
  analog: { presets: ANALOG_PACK_PRESETS, loops: ANALOG_LOOPS, prefix: 'builtin-analog-' },
};

export function installPack(id: string): boolean {
  const p = getPack(id);
  if (!p || p.price !== 'free' || installed[id]) return false;
  const showIds: string[] = [];
  const content = CONTENT[id];
  if (content) {
    for (const loop of content.loops) {
      const sid = createShow(loop.name);
      if (!sid) continue;
      const steps = loop.slugs.map(sl => content.presets.find(x => x.id === `${content.prefix}${sl}`)).filter((x): x is NonNullable<typeof x> => !!x);
      addSteps(sid, steps.map(s => ({ name: s.name, data: s.data, builtin: true })), loop.hold);
      setShowOrder(sid, loop.order);
      showIds.push(sid);
    }
  }
  commit({ ...installed, [id]: { showIds } });
  return true;
}
export function removePack(id: string): void {
  const rec = installed[id];
  if (!rec) return;
  const live = new Set(getShows().map(s => s.id));
  for (const sid of rec.showIds) if (live.has(sid)) deleteShow(sid);
  const { [id]: _gone, ...rest } = installed;
  void _gone;
  commit(rest);
}
export const PACK_IDS = PACKS.map(p => p.id);
