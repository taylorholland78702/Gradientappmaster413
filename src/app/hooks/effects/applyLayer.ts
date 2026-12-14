import { getScratchCanvas } from '../../utils/scratchCanvas';
import { GRADIENT_DRAW_FNS } from '../gradients/_registry';
import type { EffectCtx } from '../canvasDrawTypes';

// A second gradient to lay over the first. `index` picks one of these (the sliders count 1 to 8). It is drawn with the first
// one's own palette read backwards, so the two always belong together but never match.
export const LAYER_STYLES = ['lightrails', 'prismspokes', 'starfield', 'beams', 'phyllo', 'facetdrift', 'epicycle', 'wirereveal'] as const;

// Draws the chosen gradient into its own canvas (kept between frames) and returns it, or null if it cannot be drawn.
export function drawSecondGradient(P: EffectCtx, key: string, index: number): HTMLCanvasElement | null {
  const { ctx, canvas } = P;
  const id = LAYER_STYLES[Math.max(0, Math.min(LAYER_STYLES.length - 1, Math.round(index) - 1))];
  const fn = GRADIENT_DRAW_FNS[id];
  if (!fn) return null;
  const snap = getScratchCanvas(key, canvas.width, canvas.height);
  const sCtx = snap.getContext('2d');
  if (!sCtx) return null;
  sCtx.setTransform(ctx.getTransform());
  sCtx.globalAlpha = 1;
  sCtx.globalCompositeOperation = 'source-over';
  sCtx.clearRect(0, 0, P.displayWidth, P.displayHeight);
  const colours = [...P.gradientColors].reverse();
  try {
    const g = fn({ ...P, canvas: snap, ctx: sCtx, gradientType: id, gradientColors: colours } as never);
    if (g) { sCtx.fillStyle = g; sCtx.fillRect(0, 0, P.displayWidth, P.displayHeight); }
  } catch { return null; }
  return snap;
}

// Layer: a second gradient laid over the first, blended in. Screen lights the picture with it; Multiply darkens it through it.
export function applyLayer(P: EffectCtx): void {
  const { ctx, displayWidth: W, displayHeight: H } = P;
  const second = drawSecondGradient(P, 'layer-second', P.layerStyle ?? 1);
  if (!second) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, P.layerOpacity ?? 0.6));
  ctx.globalCompositeOperation = P.layerMode === 'multiply' ? 'multiply' : 'screen';
  ctx.drawImage(second, 0, 0, second.width, second.height, 0, 0, W, H);
  ctx.restore();
}
