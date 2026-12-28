import { notify } from './notify';

// The picture or video a saved look was made with. The file itself is far too big for localStorage or the cloud copy of a preset, so
// it is kept in this browser's IndexedDB and the preset (or show step) carries only a small reference to it. A clip therefore stays
// on the device it was saved on: it is never uploaded, and share links do not include it.
export interface ClipRef { id: string; name: string; kind: 'video' | 'image' | 'model' }
interface ClipRecord { name: string; type: string; blob: Blob }

export const MAX_CLIP_BYTES = 200 * 1024 * 1024;
// Everything that can point at a clip. A clip is only thrown away when neither of these mentions it any more.
const REFERENCE_KEYS = ['gradientPresets', 'wavShows', 'wavSongs'];

export interface ClipBackend {
  get(id: string): Promise<ClipRecord | undefined>;
  has(id: string): Promise<boolean>;
  put(id: string, rec: ClipRecord): Promise<void>;
  remove(id: string): Promise<void>;
}

const STORE = 'clips';
let db: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('wavClips', 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => {
      // The browser can close it (storage cleared, a newer tab): open it again next time.
      req.result.onclose = () => { db = null; };
      req.result.onversionchange = () => { req.result.close(); db = null; };
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  }).catch(err => { db = null; throw err; });
  return db;
}
// Resolves once the transaction has committed, since running out of space is often reported only then.
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction(STORE, mode);
  return new Promise<T>((resolve, reject) => {
    const req = f(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error ?? req.error);
  });
}
const idb: ClipBackend = {
  get: id => run('readonly', s => s.get(id) as IDBRequest<ClipRecord | undefined>),
  has: async id => (await run('readonly', s => s.count(id))) > 0,
  put: async (id, rec) => { await run('readwrite', s => s.put(rec, id)); },
  remove: async id => { await run('readwrite', s => s.delete(id)); },
};
let backend: ClipBackend = idb;
export const setClipBackendForTest = (b: ClipBackend | null): void => { backend = b ?? idb; };

// A reference read back from storage or the cloud: anything that is not one is dropped.
export function asClipRef(raw: unknown): ClipRef | undefined {
  const c = raw as Partial<ClipRef> | null | undefined;
  if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id) return undefined;
  return { id: c.id, name: typeof c.name === 'string' && c.name ? c.name : 'clip', kind: c.kind === 'image' || c.kind === 'model' ? c.kind : 'video' };
}

// What the Photo effect is showing right now: a file, the camera (which has nothing to keep), or nothing.
type Current = { id: string; file: File } | 'camera' | null;
let current: Current = null;
export const newClipId = (): string => `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const setCurrentClip = (c: Current): void => { current = c; };
export const currentClipId = (): string | null => (current && current !== 'camera' ? current.id : null);

const word = (kind: ClipRef['kind']) => ({ image: 'picture', video: 'video', model: 'model' }[kind]);

// Whether a look shows the loaded picture at all. One that is loaded but not in use is not worth keeping with the look.
export function lookUsesPicture(data: unknown, pictureGradients: readonly string[]): boolean {
  const d = data as { activeEffects?: unknown; gradientType?: unknown } | null;
  return (Array.isArray(d?.activeEffects) && d.activeEffects.includes('photo')) || pictureGradients.includes(String(d?.gradientType));
}

// True when saving should wait for a file to be stored first.
export const hasClipToKeep = (): boolean => !!current && current !== 'camera';

// Stores the file on screen (once, however many looks use it) and returns the reference to save with the look. `previous` is what the
// look had before: it is kept when there is nothing newer to put in its place, so updating a look on a device that does not have its
// clip does not lose it.
export async function keepCurrentClip(previous?: ClipRef): Promise<ClipRef | undefined> {
  if (current === 'camera') return undefined;
  if (!current) return previous;
  const { id, file } = current;
  const ref: ClipRef = { id, name: file.name, kind: file.type.startsWith('image/') ? 'image' : 'video' };
  if (file.size > MAX_CLIP_BYTES) {
    notify(`The look is saved, but "${file.name}" is too big to keep with it. The limit is ${MAX_CLIP_BYTES / 1024 / 1024} MB.`);
    return previous;
  }
  try {
    if (!(await backend.has(id))) {
      await backend.put(id, { name: file.name, type: file.type, blob: file });
      // Asks the browser not to clear it when space runs low. It may say no, and that is fine.
      void navigator.storage?.persist?.().catch(() => { /* not offered here */ });
    }
    return ref;
  } catch (err) {
    console.error('Failed to store the clip:', err);
    notify(`The look is saved, but this browser had no room to keep the ${word(ref.kind)} "${file.name}" with it.`);
    return previous;
  }
}

// Keeps a file the look points at by itself, such as a logo.
export async function keepFile(ref: ClipRef, file: File): Promise<void> {
  try {
    await backend.put(ref.id, { name: file.name, type: file.type, blob: file });
    void navigator.storage?.persist?.().catch(() => { /* not offered here */ });
  } catch (err) {
    console.error('Failed to store the file:', err);
    notify(`This browser had no room to keep "${ref.name}", so it will be gone after a reload.`);
  }
}

const toldMissing = new Set<string>();
// The stored file, or null when this device does not have it (said once per clip, so a looping show does not nag).
export async function loadClip(ref: ClipRef, where = 'Photo'): Promise<File | null> {
  try {
    const rec = await backend.get(ref.id);
    if (rec) return new File([rec.blob], rec.name, { type: rec.type });
  } catch (err) { console.error('Failed to read the clip:', err); }
  if (!toldMissing.has(ref.id)) {
    toldMissing.add(ref.id);
    notify(`"${ref.name}" isn't on this device. Load the ${word(ref.kind)} again in ${where}.`);
  }
  return null;
}

// Throws a clip away once no saved look or show step uses it. Call it after the change is saved. When storage can't be read the clip
// is left alone: a leftover file is better than a lost one.
export async function releaseClip(ref: ClipRef | undefined): Promise<void> {
  if (!ref) return;
  try {
    if (REFERENCE_KEYS.some(k => localStorage.getItem(k)?.includes(JSON.stringify(ref.id)))) return;
    await backend.remove(ref.id);
  } catch { /* it stays */ }
}
