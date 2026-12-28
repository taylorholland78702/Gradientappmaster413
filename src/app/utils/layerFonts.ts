import groteskExt from '../../assets/fonts/space-grotesk-ext.woff2';
import posterExt from '../../assets/fonts/anton-ext.woff2';
import serifExt from '../../assets/fonts/dm-serif-display-ext.woff2';
import monoExt from '../../assets/fonts/space-mono-ext.woff2';
import wideExt from '../../assets/fonts/syne-ext.woff2';
import grotesk from '../../assets/fonts/space-grotesk.woff2';
import poster from '../../assets/fonts/anton.woff2';
import serif from '../../assets/fonts/dm-serif-display.woff2';
import mono from '../../assets/fonts/space-mono.woff2';
import wide from '../../assets/fonts/syne.woff2';
import neon from '../../assets/fonts/monoton.woff2';
import type { WordFont } from './layers';

// The fonts words can be set in (see src/assets/fonts/LICENSES.txt). Each is fetched the first time it is used.
const FILES: Record<WordFont, { url: string; ext?: string; fallback: string }> = {
  grotesk: { url: grotesk, ext: groteskExt, fallback: 'system-ui, sans-serif' }, poster: { url: poster, ext: posterExt, fallback: 'Impact, sans-serif' }, serif: { url: serif, ext: serifExt, fallback: 'Georgia, serif' },
  mono: { url: mono, ext: monoExt, fallback: 'ui-monospace, monospace' }, wide: { url: wide, ext: wideExt, fallback: 'system-ui, sans-serif' }, neon: { url: neon, fallback: 'system-ui, sans-serif' },
};
const asked = new Set<string>();
const listeners = new Set<() => void>();
/** Called when a font or a logo has arrived, so a paused picture is drawn again. */
export const onLayerFile = (f: () => void): (() => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const layerFileArrived = (): void => listeners.forEach(f => f());

function ask(name: string, url: string, range: string): void {
  if (asked.has(url) || typeof FontFace === 'undefined') return;
  asked.add(url);
  new FontFace(name, `url(${url})`, { unicodeRange: range }).load()
    .then(f => { document.fonts.add(f); layerFileArrived(); })
    .catch(() => { asked.delete(url); });
}

/** The CSS font family of a font, asking for its files if need be. Letters such as Ā, ő and ł are in a file of their own. Until they are here the fallback is used. */
export function wordFamily(id: WordFont, text = ''): string {
  const { url, ext, fallback } = FILES[id], name = `wav-${id}`;
  ask(name, url, 'U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122');
  if (ext && /[\u0100-\u024F\u1E00-\u1EFF]/.test(text)) ask(name, ext, 'U+0100-0130, U+0132-0151, U+0154-024F, U+1E00-1EFF');
  return `"${name}", ${fallback}`;
}
