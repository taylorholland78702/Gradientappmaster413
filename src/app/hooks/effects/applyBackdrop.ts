import { pictureNow } from '../../utils/pictureClock';
import type { EffectCtx } from '../canvasDrawTypes';

// Backdrop: a themed atmosphere over the picture, separate from your palette, so one look can be swapped between moods without
// touching its colours. Six themes (the slider counts 1 to 6): Glass, Dawn, Dusk, Aurora, Grove, Ember.
export const BACKDROP_THEMES = ['Glass', 'Dawn', 'Dusk', 'Aurora', 'Grove', 'Ember'] as const;

type Blob = { x: number; y: number; r: number; c: string; sx: number; sy: number };

function wash(ctx: CanvasRenderingContext2D, W: number, H: number, theme: number, t: number): void {
  const lin = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  const blobs = (list: Blob[]) => {
    for (const b of list) {
      const cx = W * (b.x + 0.08 * Math.sin(t * b.sx + b.x * 9)), cy = H * (b.y + 0.08 * Math.cos(t * b.sy + b.y * 7));
      const r = Math.max(W, H) * b.r;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, b.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  };
  switch (theme) {
    case 1: // Glass: cold white light sliding across ice blue
      lin(0, 0, W, H, [[0, 'rgba(235,248,255,0.85)'], [0.45, 'rgba(160,205,235,0.35)'], [1, 'rgba(255,255,255,0.7)']]);
      blobs([{ x: 0.2 + 0.1 * Math.sin(t * 0.2), y: 0.2, r: 0.5, c: 'rgba(255,255,255,0.8)', sx: 0.3, sy: 0.2 }]);
      break;
    case 2: // Dawn: peach and rose rising from the bottom
      lin(0, H, 0, 0, [[0, 'rgba(255,170,120,0.95)'], [0.5, 'rgba(255,140,160,0.5)'], [1, 'rgba(255,225,190,0.25)']]);
      blobs([{ x: 0.5, y: 1.0, r: 0.7, c: 'rgba(255,214,150,0.8)', sx: 0.15, sy: 0.12 }]);
      break;
    case 3: // Dusk: indigo falling to a thin orange horizon
      lin(0, 0, 0, H, [[0, 'rgba(30,24,90,0.95)'], [0.65, 'rgba(120,50,130,0.6)'], [0.92, 'rgba(255,120,70,0.7)'], [1, 'rgba(255,170,90,0.8)']]);
      break;
    case 4: // Aurora: slow green and teal curtains with a violet edge
      blobs([
        { x: 0.25, y: 0.3, r: 0.55, c: 'rgba(60,255,170,0.7)', sx: 0.21, sy: 0.17 },
        { x: 0.65, y: 0.2, r: 0.5, c: 'rgba(40,200,230,0.65)', sx: 0.17, sy: 0.23 },
        { x: 0.85, y: 0.55, r: 0.45, c: 'rgba(150,80,255,0.55)', sx: 0.13, sy: 0.19 },
      ]);
      break;
    case 5: // Grove: deep green with dappled light
      lin(0, 0, 0, H, [[0, 'rgba(10,70,40,0.85)'], [1, 'rgba(5,40,25,0.9)']]);
      blobs([
        { x: 0.3, y: 0.25, r: 0.28, c: 'rgba(200,255,150,0.55)', sx: 0.4, sy: 0.3 },
        { x: 0.7, y: 0.45, r: 0.24, c: 'rgba(230,255,170,0.5)', sx: 0.33, sy: 0.43 },
        { x: 0.45, y: 0.75, r: 0.3, c: 'rgba(160,240,120,0.45)', sx: 0.28, sy: 0.36 },
      ]);
      break;
    default: // Ember: red-orange heat from the corners
      blobs([
        { x: 0.0, y: 1.0, r: 0.9, c: 'rgba(255,80,20,0.85)', sx: 0.2, sy: 0.25 },
        { x: 1.0, y: 1.0, r: 0.8, c: 'rgba(255,150,40,0.7)', sx: 0.25, sy: 0.18 },
        { x: 0.5, y: 0.0, r: 0.6, c: 'rgba(120,10,30,0.6)', sx: 0.15, sy: 0.22 },
      ]);
  }
}

export function applyBackdrop(P: EffectCtx): void {
  const { ctx, displayWidth: W, displayHeight: H } = P;
  const theme = Math.max(1, Math.min(BACKDROP_THEMES.length, Math.round(P.backdropTheme ?? 1)));
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, P.backdropAmount ?? 0.6));
  ctx.globalCompositeOperation = P.backdropMode === 'tint' ? 'soft-light' : 'screen';
  wash(ctx, W, H, theme, pictureNow() / 1000);
  ctx.restore();
}
