import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Beads: the picture becomes a grid of round beads, each in the colour under its centre. The colour fill is one
// rectangle per bead; the round shape, highlight and dark gap come from a single shaded sprite tiled over the top.
const spriteCache = new Map<string, HTMLCanvasElement>();

function beadSprite(size: number, gloss: number): HTMLCanvasElement {
  const key = `${size}:${gloss.toFixed(2)}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const r = size / 2;
    // the gap between beads is solid black
    g.fillStyle = '#000';
    g.fillRect(0, 0, size, size);
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(r, r, r * 0.9, 0, Math.PI * 2); g.fill();
    g.restore();
    // shading on the bead itself: dark toward the rim, a soft highlight up and to the left
    const shade = g.createRadialGradient(r * 0.7, r * 0.65, r * 0.05, r, r, r * 0.92);
    shade.addColorStop(0, `rgba(255,255,255,${0.75 * gloss})`);
    shade.addColorStop(0.35, 'rgba(255,255,255,0)');
    shade.addColorStop(0.7, 'rgba(0,0,0,0)');
    shade.addColorStop(1, `rgba(0,0,0,${0.65 * gloss})`);
    g.fillStyle = shade;
    g.beginPath(); g.arc(r, r, r * 0.9, 0, Math.PI * 2); g.fill();
  }
  if (spriteCache.size > 24) spriteCache.clear();
  spriteCache.set(key, c);
  return c;
}

export function applyBeads(P: EffectCtx): void {
  const { ctx, canvas, displayWidth, displayHeight } = P;
  const size = Math.max(6, Math.min(48, Math.round(P.beadsSize ?? 14)));
  const gloss = Math.max(0, Math.min(1, P.beadsGloss ?? 0.6));
  const cols = Math.max(1, Math.ceil(displayWidth / size));
  const rows = Math.max(1, Math.ceil(displayHeight / size));
  const small = getScratchCanvas('beads-small', cols, rows);
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.clearRect(0, 0, cols, rows);
  sCtx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, cols, rows);
  const data = sCtx.getImageData(0, 0, cols, rows).data;
  ctx.save();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      ctx.fillStyle = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  const sprite = beadSprite(size, gloss);
  const pattern = ctx.createPattern(sprite, 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, displayWidth, displayHeight);
  }
  ctx.restore();
}
