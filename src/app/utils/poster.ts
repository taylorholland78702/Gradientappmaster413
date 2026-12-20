// Poster mode: the look as a still, typeset print. A headline and a line under it are set over the picture, with a soft scrim
// behind them so they stay readable on any look. Pure drawing helpers; the settings live in hooks/usePoster.ts.
export type PosterLayout = 'off' | 'bottom' | 'centre' | 'top';
export type PosterType = 'bold' | 'light' | 'mono' | 'serif';
export type PosterShape = 'portrait' | 'tall' | 'square' | 'wide';
export interface PosterConfig { headline: string; subline: string; layout: PosterLayout; type: PosterType; shape: PosterShape }

export const POSTER_LAYOUTS: { id: PosterLayout; label: string }[] = [{ id: 'off', label: 'Off' }, { id: 'bottom', label: 'Bottom' }, { id: 'centre', label: 'Centre' }, { id: 'top', label: 'Top' }];
export const POSTER_TYPES: { id: PosterType; label: string }[] = [{ id: 'bold', label: 'Bold' }, { id: 'light', label: 'Light' }, { id: 'mono', label: 'Mono' }, { id: 'serif', label: 'Serif' }];
// Sizes are print-friendly: 2160 on the short side (7.2 in at 300 dpi).
export const POSTER_SHAPES: { id: PosterShape; label: string; w: number; h: number }[] = [
  { id: 'portrait', label: '4:5', w: 2160, h: 2700 },
  { id: 'tall', label: '9:16', w: 2160, h: 3840 },
  { id: 'square', label: '1:1', w: 2160, h: 2160 },
  { id: 'wide', label: '16:9', w: 3840, h: 2160 },
];
export const DEFAULT_POSTER: PosterConfig = { headline: 'WĀV', subline: '', layout: 'bottom', type: 'bold', shape: 'portrait' };

const FONTS: Record<PosterType, { weight: string; family: string; track: number; upper: boolean }> = {
  bold: { weight: '700', family: "'Space Grotesk', 'Helvetica Neue', Arial, sans-serif", track: -0.02, upper: false },
  light: { weight: '300', family: "'Space Grotesk', 'Helvetica Neue', Arial, sans-serif", track: 0.12, upper: true },
  mono: { weight: '500', family: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace", track: 0, upper: true },
  serif: { weight: '400', family: "Georgia, 'Times New Roman', serif", track: -0.01, upper: false },
};

/** Breaks `text` into lines no wider than maxWidth (by `measure`), at spaces; a single over-long word stays on its own line. */
export function wrapLines(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > maxWidth) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines.filter((l, i, a) => l !== '' || (i > 0 && i < a.length - 1));
}

/** Draws the headline and subline over an already-drawn picture of size W x H. */
export function drawPoster(ctx: CanvasRenderingContext2D, W: number, H: number, cfg: PosterConfig): void {
  const head = cfg.headline.trim(), sub = cfg.subline.trim();
  if (cfg.layout === 'off' || (!head && !sub)) return;
  const f = FONTS[cfg.type];
  const margin = Math.min(W, H) * 0.08;
  const maxW = W - margin * 2;
  const align: CanvasTextAlign = cfg.layout === 'centre' ? 'center' : 'left';
  const x = align === 'center' ? W / 2 : margin;
  const setFont = (px: number) => { ctx.font = `${f.weight} ${px}px ${f.family}`; (ctx as unknown as { letterSpacing: string }).letterSpacing = `${(f.track * px).toFixed(2)}px`; };
  const prep = (s: string) => (f.upper ? s.toUpperCase() : s);
  // Headline: as large as fits in at most three lines.
  let size = Math.min(W, H) * 0.16, lines: string[] = [];
  for (; size > Math.min(W, H) * 0.04; size *= 0.92) {
    setFont(size);
    lines = wrapLines(prep(head), maxW, s => ctx.measureText(s).width);
    if (lines.length <= 3 && lines.every(l => ctx.measureText(l).width <= maxW)) break;
  }
  const lead = size * 1.05;
  const subSize = Math.max(size * 0.28, Math.min(W, H) * 0.022);
  const subLines = sub ? (setFont(subSize), wrapLines(prep(sub), maxW, s => ctx.measureText(s).width).slice(0, 3)) : [];
  const gap = sub && head ? size * 0.35 : 0;
  const blockH = (head ? lines.length * lead : 0) + gap + subLines.length * subSize * 1.4;
  const top = cfg.layout === 'bottom' ? H - margin - blockH : cfg.layout === 'top' ? margin : (H - blockH) / 2;
  // A soft scrim on the side the text sits, fading out over the picture.
  const scrim = ctx.createLinearGradient(0, cfg.layout === 'top' ? 0 : H, 0, cfg.layout === 'top' ? blockH + margin * 3 : H - blockH - margin * 3);
  if (cfg.layout === 'centre') { scrim.addColorStop(0, 'rgba(0,0,0,0)'); scrim.addColorStop(1, 'rgba(0,0,0,0)'); }
  else { scrim.addColorStop(0, 'rgba(0,0,0,0.5)'); scrim.addColorStop(1, 'rgba(0,0,0,0)'); }
  ctx.save();
  ctx.fillStyle = scrim; ctx.fillRect(0, 0, W, H);
  if (cfg.layout === 'centre') { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, top - margin * 0.6, W, blockH + margin * 1.2); }
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = size * 0.12;
  ctx.fillStyle = '#fff';
  let y = top;
  if (head) { setFont(size); for (const l of lines) { y += lead * 0.86; ctx.fillText(l, x, y); y += lead * 0.14; } }
  y += gap;
  if (subLines.length) { setFont(subSize); ctx.fillStyle = 'rgba(255,255,255,0.82)'; for (const l of subLines) { y += subSize * 1.1; ctx.fillText(l, x, y); y += subSize * 0.3; } }
  ctx.restore();
}
