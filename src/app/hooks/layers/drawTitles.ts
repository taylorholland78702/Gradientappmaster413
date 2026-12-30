import { pictureNow } from '../../utils/pictureClock';
import type { ColorRGB } from '../../constants/gradientEffects';
import type { Layers, LogoLayer, WordReveal, WordsLayer } from '../../utils/layers';
import { wordFamily } from '../../utils/layerFonts';
import { logoPicture } from '../../utils/logoFile';
import { getScratchCanvas } from '../../utils/scratchCanvas';

export interface TitleFrame {
  ctx: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;
  /** The picture's size in the units `ctx` draws in. */
  W: number; H: number;
  colors: ColorRGB[];
  /** 0 to 1. */
  bass: number;
  /** The second scene as it was drawn for this frame, to fill a title with. */
  scene: HTMLCanvasElement | null;
}
type Placed = Pick<WordsLayer, 'size' | 'opacity' | 'x' | 'y' | 'glow' | 'pulse'>;

const css = (c: ColorRGB) => `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
const light = (c: ColorRGB) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
/** The palette without its near-blacks, which would leave holes in a title on a dark picture. */
export function readableColors(colors: ColorRGB[]): ColorRGB[] {
  const bright = colors.filter(c => light(c) > 60);
  return bright.length ? bright : [{ r: 255, g: 255, b: 255 }];
}
const LINE = 1.05;

/** Where each letter of each line goes, for text whose letters are `px` tall. With no extra spacing a line is one piece, which keeps the font's own kerning. */
export function layOut(text: string, px: number, spacing: number, widthOf: (s: string) => number, isSplit = spacing > 0): { width: number; height: number; pieces: { s: string; x: number; y: number }[] } {
  const lines = text.split('\n'), gap = spacing * px * 0.8, pieces: { s: string; x: number; y: number }[] = [];
  let width = 0;
  const rows = lines.map(line => {
    const parts = isSplit ? [...line] : [line], w = parts.map(widthOf);
    const total = w.reduce((a, b) => a + b, 0) + gap * Math.max(0, parts.length - 1);
    width = Math.max(width, total);
    return { parts, w, total };
  });
  rows.forEach((r, i) => {
    let x = -r.total / 2;
    const y = (i - (rows.length - 1) / 2) * px * LINE;
    r.parts.forEach((s, k) => { if (s.trim()) pieces.push({ s, x, y }); x += r.w[k] + gap; });
  });
  return { width, height: rows.length * px * LINE, pieces };
}

/** Draws a title's shape in white on a canvas of its own, fills the shape, and lays it on the picture. */
function stamp(f: TitleFrame, place: Placed, fill: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): void {
  const { ctx, canvas, W, H } = f;
  if (place.opacity <= 0.003 || canvas.width === 0 || canvas.height === 0) return;
  const own = getScratchCanvas('layer-title', canvas.width, canvas.height), c = own.getContext('2d');
  if (!c) return;
  const k = canvas.width / W, grow = 1 + place.pulse * Math.min(1, Math.max(0, f.bass)) * 0.5;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, own.width, own.height);
  c.setTransform(k * grow, 0, 0, canvas.height / H * grow, place.x / 100 * canvas.width, place.y / 100 * canvas.height);
  c.fillStyle = c.strokeStyle = fill === 'black' ? '#000' : '#fff';
  draw(c);
  const colors = readableColors(f.colors);
  if (fill === 'colors') {
    c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(-width / 2, 0, width / 2, 0);
    colors.forEach((col, i) => g.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, css(col)));
    c.fillStyle = g;
    c.fillRect(-W * 2, -H * 2, W * 4, H * 4);
  } else if (fill === 'scene' && f.scene) {
    c.globalCompositeOperation = 'source-in';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(f.scene, 0, 0, own.width, own.height);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = place.opacity;
  if (place.glow > 0.01) {
    ctx.shadowColor = fill === 'black' ? '#000' : fill === 'colors' || fill === 'scene' ? css(colors[colors.length - 1]) : '#fff';
    ctx.shadowBlur = place.glow * Math.min(height, W * 0.25) * k * 0.55;
    ctx.drawImage(own, 0, 0);
  }
  ctx.drawImage(own, 0, 0);
  ctx.restore();
}

/** How clear letter `i` of `count` is at `sec` seconds, and how far below its place, in letter heights. */
export function letterAt(reveal: WordReveal, i: number, count: number, sec: number): { alpha: number; drop: number } {
  if (reveal === 'none') return { alpha: 1, drop: 0 };
  // Long text comes in faster, so that no text takes more than three seconds.
  const rate = Math.max(7, count / 3), build = count / rate, hold = 2.2, t = sec % (build + hold + 0.8);
  if (reveal === 'type') return { alpha: t >= i / rate && t < build + hold ? 1 : 0, drop: 0 };
  const come = Math.max(0, Math.min(1, (t - i / rate) / 0.45)), leave = Math.max(0, Math.min(1, 1 - (t - build - hold) / 0.5));
  return { alpha: come * leave, drop: reveal === 'rise' ? (1 - come) * 0.7 : 0 };
}

function drawWords(f: TitleFrame, l: WordsLayer): void {
  const text = l.text.trim();
  if (!text) return;
  const family = wordFamily(l.font, text), measure = f.ctx;
  measure.save();
  // Words too long for the picture are made smaller until they fit.
  let px = l.size * f.W, set = { width: 0, height: 0, pieces: [] as { s: string; x: number; y: number }[] };
  for (let i = 0; i < 2; i++) {
    measure.font = `${px}px ${family}`;
    set = layOut(text, px, l.spacing, s => measure.measureText(s).width, l.spacing > 0 || l.reveal !== 'none');
    const over = Math.max(set.width / (f.W * 0.96), set.height / (f.H * 0.98));
    if (over <= 1.001) break;
    px /= over;
  }
  measure.restore();
  stamp(f, l, l.fill, set.width, px, c => {
    c.font = `${px}px ${family}`;
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
    c.lineWidth = Math.max(1, px * 0.028);
    const sec = pictureNow() / 1000;
    set.pieces.forEach((p, i) => {
      const { alpha, drop } = letterAt(l.reveal, i, set.pieces.length, sec);
      if (alpha < 0.004) return;
      c.globalAlpha = alpha;
      if (l.outline) c.strokeText(p.s, p.x, p.y + drop * px); else c.fillText(p.s, p.x, p.y + drop * px);
    });
    c.globalAlpha = 1;
  });
}

function drawLogo(f: TitleFrame, l: LogoLayer): void {
  const picture = logoPicture(l.file);
  if (!picture) return;
  const k = Math.min(l.size * f.W / picture.width, f.H * 0.98 / picture.height), w = picture.width * k, h = picture.height * k;
  stamp(f, l, l.fill, w, h, c => {
    c.imageSmoothingQuality = 'high';
    c.drawImage(picture, -w / 2, -h / 2, w, h);
    if (l.fill === 'white') { c.globalCompositeOperation = 'source-in'; c.fillRect(-w, -h, w * 2, h * 2); c.globalCompositeOperation = 'source-over'; }
  });
}

/** The words and the logo that belong before the effects (`under`), or the ones that go on top of everything. */
export function drawTitles(f: TitleFrame, layers: Layers, under: boolean): void {
  if (layers.logo && layers.logo.under === under) drawLogo(f, layers.logo);
  if (layers.words && layers.words.under === under) drawWords(f, layers.words);
}
