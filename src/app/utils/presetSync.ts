// Keeps the presets on this device and the copy in the cloud in step without losing any. The cloud only knows about a change once it has
// answered, so until then the change is remembered here (in localStorage, so it survives closing the page offline). Without this, a
// preset that had not reached the cloud yet looked the same as one deleted on another device, and was dropped.
const KEY = 'gradientPresetSync';

// Whose cloud a preset is in: an account's id, or 'anon' for anyone who is not signed in to one.
export const ANON = 'anon';
export interface SyncState {
  owner: Record<string, string>;
  // Saved or changed here, and not confirmed by the cloud yet.
  pending: Record<string, true>;
  // Deleted here, and not confirmed yet. The value is whose cloud it has to go from ('' when that was never known).
  deleted: Record<string, string>;
}

const record = <T,>(v: unknown): Record<string, T> => (v && typeof v === 'object' && !Array.isArray(v) ? { ...(v as Record<string, T>) } : {});
export function readSync(): SyncState {
  let raw: Partial<SyncState> | null = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* blocked or damaged: start afresh, which keeps every preset */ }
  return { owner: record(raw?.owner), pending: record(raw?.pending), deleted: record(raw?.deleted) };
}
// Reads just before writing, since another tab may have changed it.
export function editSync(f: (s: SyncState) => void): void {
  const s = readSync();
  f(s);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or blocked: the next load treats what it does not know as unsent */ }
}

interface Item { id: string }
// `me` is the owner whose cloud was just read. `changed` says whether a preset was changed here after that read began, in which case what
// was read is already out of date for it.
export function mergePresets<T extends Item>({ local, cloud, sync, me, changed }: {
  local: T[]; cloud: T[]; sync: SyncState; me: string; changed: (id: string) => boolean;
}): { presets: T[]; send: T[]; remove: string[] } {
  const inCloud = new Map(cloud.map(p => [p.id, p]));
  const here = new Set(local.map(p => p.id));
  const tombstone = (id: string) => id in sync.deleted && ['', ANON, me].includes(sync.deleted[id]);
  const send: T[] = [];
  const presets: T[] = [];
  for (const p of local) {
    const theirs = inCloud.get(p.id);
    const owner = sync.owner[p.id];
    const pending = !!sync.pending[p.id];
    if (changed(p.id)) { presets.push(p); continue; }
    // Another account's preset, still listed on this device. It is never sent to this one.
    if (owner && owner !== me && owner !== ANON && !theirs) {
      if (pending || me === ANON) presets.push(p);
      continue;
    }
    if (pending) { presets.push(p); send.push(p); continue; }
    if (theirs) { presets.push(theirs); continue; }
    // Not in the cloud: it either never got there, or it was deleted on another device. Only a preset this account's cloud once held can
    // have been deleted there. (An empty cloud is not taken as a reason to empty this device.)
    if (owner !== me || me === ANON) { presets.push(p); send.push(p); } else if (cloud.length === 0) presets.push(p);
  }
  for (const p of cloud) if (!here.has(p.id) && !changed(p.id) && !tombstone(p.id)) presets.push(p);
  return { presets, send, remove: Object.keys(sync.deleted).filter(tombstone) };
}
