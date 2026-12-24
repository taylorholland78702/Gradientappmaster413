import type { ColorRGB } from '../constants/gradientEffects';
import { rgbToHex } from './color';

// Text a designer or developer can paste elsewhere: the palette in a few formats, and the
// snippet for dropping a live gradient into a web page.

export type PaletteFormat = 'hex' | 'css' | 'tailwind' | 'json';

const hexes = (colors: ColorRGB[]) => colors.map(c => rgbToHex({ r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) }));

export function formatPalette(colors: ColorRGB[], stops: number[] | null, format: PaletteFormat): string {
  const h = hexes(colors);
  const pos = stops && stops.length === h.length ? stops : h.map((_, i) => (h.length === 1 ? 0 : i / (h.length - 1)));
  switch (format) {
    case 'hex':
      return h.join(', ');
    case 'css':
      return `linear-gradient(90deg, ${h.map((c, i) => `${c} ${Math.round(pos[i] * 100)}%`).join(', ')})`;
    case 'tailwind':
      return `colors: {\n  wav: {\n${h.map((c, i) => `    ${(i + 1) * 100}: '${c}',`).join('\n')}\n  },\n}`;
    case 'json':
      return JSON.stringify(h.map((c, i) => ({ color: c, position: Math.round(pos[i] * 1000) / 1000 })), null, 2);
  }
}

export type EmbedKind = 'wide' | 'square' | 'tall' | 'background';
export const EMBED_KINDS: { id: EmbedKind; label: string; title: string; ratio?: string }[] = [
  { id: 'wide', label: 'Wide', title: 'A 16:9 box as wide as its column', ratio: '16/9' },
  { id: 'square', label: 'Square', title: 'A 1:1 box as wide as its column', ratio: '1/1' },
  { id: 'tall', label: 'Tall', title: 'A 4:5 box as wide as its column', ratio: '4/5' },
  { id: 'background', label: 'Background', title: 'Pinned behind the whole page' },
];

// An iframe pointing at the player link (the app's ?display=1&preset=… mode, which draws the look with no controls; see
// IS_EMBED). The look's own colors fill the frame until the live picture fades in over them. color-scheme matches the player's,
// because a frame whose scheme differs from its page is given a solid backdrop, which would hide those colors.
export function embedSnippet(playerUrl: string, kind: EmbedKind, colors: ColorRGB[] = []): string {
  const src = playerUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const h = hexes(colors);
  const placeholder = h.length > 1 ? `background:linear-gradient(135deg,${h.join(',')});` : '';
  const ratio = EMBED_KINDS.find(k => k.id === kind)?.ratio;
  const look = `${placeholder}border:0;color-scheme:light;pointer-events:none`;
  if (!ratio) return `<iframe src="${src}" title="Animated gradient" style="position:fixed;inset:0;width:100%;height:100%;z-index:-1;${look}" tabindex="-1" aria-hidden="true"></iframe>`;
  return `<iframe src="${src}" title="Animated gradient" style="display:block;width:100%;aspect-ratio:${ratio};${look}" loading="lazy" tabindex="-1"></iframe>`;
}
