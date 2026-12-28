import { keepFile, loadClip, newClipId, releaseClip, type ClipRef } from './clipStore';
import { layerFileArrived } from './layerFonts';
import { logoFileOf } from './layers';

const LONGEST = 1400;
const pictures = new Map<string, HTMLCanvasElement | 'loading' | 'missing'>();

// An SVG without a size of its own draws at nothing in some browsers, so it is given one from its viewBox.
async function withSize(file: File): Promise<Blob> {
  if (file.type !== 'image/svg+xml' && !/\.svg$/i.test(file.name)) return file;
  const svg = new DOMParser().parseFromString(await file.text(), 'image/svg+xml').documentElement;
  if (svg.nodeName !== 'svg') throw new Error('not an SVG');
  const box = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  const w = box[2] > 0 ? box[2] : parseFloat(svg.getAttribute('width') ?? '') || 512, h = box[3] > 0 ? box[3] : parseFloat(svg.getAttribute('height') ?? '') || 512;
  if (box.length < 4) svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const k = LONGEST / Math.max(w, h);
  svg.setAttribute('width', String(w * k)); svg.setAttribute('height', String(h * k));
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
}

async function toCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, LONGEST / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

/** Reads a chosen file as a logo and keeps it on this device. Null when it isn't a picture. */
export async function addLogo(file: File): Promise<ClipRef | null> {
  try {
    const picture = await toCanvas(await withSize(file));
    const png = await new Promise<Blob | null>(done => picture.toBlob(done, 'image/png'));
    if (!png) return null;
    const ref: ClipRef = { id: newClipId(), name: file.name, kind: 'image' };
    pictures.set(ref.id, picture);
    await keepFile(ref, new File([png], file.name, { type: 'image/png' }));
    return ref;
  } catch { return null; }
}

/** The logo to draw, or null while it is being read or when this device does not have it. */
export function logoPicture(ref: ClipRef): HTMLCanvasElement | null {
  const known = pictures.get(ref.id);
  if (known) return typeof known === 'string' ? null : known;
  pictures.set(ref.id, 'loading');
  void loadClip(ref, 'Layers').then(file => (file ? toCanvas(file) : null)).catch(() => null)
    .then(c => { pictures.set(ref.id, c ?? 'missing'); if (c) layerFileArrived(); });
  return null;
}

/** Throws away the logo of a saved look that is gone, once no other look has it. One that was on screen since the page opened stays: it may be saved again. */
export function releaseLogo(data: unknown): void {
  const ref = logoFileOf(data);
  if (ref && !pictures.has(ref.id)) void releaseClip(ref);
}
