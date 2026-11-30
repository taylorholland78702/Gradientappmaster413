import type { EffectCtx } from '../canvasDrawTypes';

// Caption: a small line of text printed over the picture, the way a piece is signed or credited. Letters are drawn one
// at a time so the spacing works in every browser (canvas letterSpacing is not everywhere yet). Shuffle never picks it,
// since the words are the person's own.
export function applyCaption(P: EffectCtx): void {
  const { ctx, displayWidth: W, displayHeight: H } = P;
  const text = String(P.captionText ?? '').trim().slice(0, 40).toUpperCase();
  if (!text) return;
  const size = Math.max(8, Math.min(48, P.captionSize ?? 16)) * (W / 1000) * 1.4;
  const gap = Math.max(0, Math.min(1, P.captionSpacing ?? 0.5)) * size * 0.6;
  const alpha = Math.max(0.1, Math.min(1, P.captionOpacity ?? 0.85));
  ctx.save();
  ctx.font = `500 ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const widths = [...text].map(ch => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  const pos = P.captionPosition ?? 'bottom';
  const y = pos === 'top' ? H * 0.06 : pos === 'center' ? H / 2 : H * 0.94;
  // 'corner' signs the picture at the lower left, the way an artist's mark sits
  let x = pos === 'corner' ? W * 0.04 : (W - total) / 2;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = size * 0.25;
  [...text].forEach((ch, i) => { ctx.fillText(ch, x, y); x += widths[i] + gap; });
  ctx.restore();
}
