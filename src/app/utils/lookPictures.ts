import { useSyncExternalStore } from 'react';

// Small pictures of your saved presets, taken from the canvas. They are kept in this browser only (IndexedDB) and never go to the
// cloud: a look can show your own photo or the camera. On another device a preset shows its colors until it is loaded there once.
const W = 192, H = 120;
const MAX_CHARS = 14_000;

export interface LookPicture { url: string; /** Which look it shows (lookSignature), so one taken before a change is replaced. */ of: string }

/** The middle of the canvas as a small JPEG, or null when there is nothing to take. */
export function takePicture(canvas: HTMLCanvasElement | null): string | null {
  if (!canvas || !canvas.width || !canvas.height) return null;
  try {
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    const k = Math.min(canvas.width / W, canvas.height / H);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, (canvas.width - W * k) / 2, (canvas.height - H * k) / 2, W * k, H * k, 0, 0, W, H);
    // Grain and fine lines make a big file: squeeze those harder.
    for (const quality of [0.72, 0.5, 0.3]) {
      const url = out.toDataURL('image/jpeg', quality);
      if (url.length <= MAX_CHARS || quality === 0.3) return url.startsWith('data:image/') ? url : null;
    }
  } catch { /* no picture this time */ }
  return null;
}

const STORE = 'pictures';
let db: Promise<IDBDatabase> | null = null;
const open = () => (db ??= new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open('wavPictures', 1);
  req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
  req.onsuccess = () => { req.result.onclose = () => { db = null; }; resolve(req.result); };
  req.onerror = () => reject(req.error);
}).catch(err => { db = null; throw err; }));
// Storage may be blocked or full. The pictures then last until the page closes.
const write = (f: (s: IDBObjectStore) => void) => { open().then(d => f(d.transaction(STORE, 'readwrite').objectStore(STORE))).catch(() => { /* not kept */ }); };

let pictures: ReadonlyMap<string, LookPicture> = new Map();
let loaded = false;
const listeners = new Set<() => void>();
const set = (next: ReadonlyMap<string, LookPicture>) => { pictures = next; listeners.forEach(l => l()); };

export async function loadPictures(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const store = (await open()).transaction(STORE).objectStore(STORE);
    const ask = <T,>(req: IDBRequest<T>) => new Promise<T>((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    const [ids, all] = await Promise.all([ask(store.getAllKeys()), ask(store.getAll() as IDBRequest<LookPicture[]>)]);
    // One taken while this was being read is newer.
    set(new Map([...ids.map((id, i): [string, LookPicture] => [String(id), all[i]]), ...pictures]));
  } catch { /* blocked: start without */ }
}
export const getPicture = (id: string): LookPicture | undefined => pictures.get(id);
export function setPicture(id: string, picture: LookPicture): void {
  set(new Map(pictures).set(id, picture));
  write(s => s.put(picture, id));
}
export function removePicture(id: string): void {
  if (pictures.has(id)) { const next = new Map(pictures); next.delete(id); set(next); }
  write(s => s.delete(id));
}
const subscribe = (l: () => void) => { listeners.add(l); void loadPictures(); return () => { listeners.delete(l); }; };
export const usePictures = (): ReadonlyMap<string, LookPicture> => useSyncExternalStore(subscribe, () => pictures, () => pictures);

/** Stands in for a picture that hasn't been taken: the look's own colors, left to right. */
export function colorsOf(data: unknown): string | undefined {
  const d = data as { targetColors?: unknown; gradientColors?: unknown } | null;
  const list = [d?.targetColors, d?.gradientColors].find(c => Array.isArray(c) && c.length > 0) as { r: number; g: number; b: number }[] | undefined;
  const css = list?.filter(c => c && [c.r, c.g, c.b].every(Number.isFinite)).map(c => `rgb(${Math.round(c.r)} ${Math.round(c.g)} ${Math.round(c.b)})`);
  if (!css?.length) return undefined;
  return css.length === 1 ? css[0] : `linear-gradient(90deg, ${css.join(', ')})`;
}
