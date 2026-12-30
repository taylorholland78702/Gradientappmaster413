import { pictureNow } from '../../utils/pictureClock';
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
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = size * 0.25;
  const chars = [...text];
  const reveal = P.captionReveal ?? 'static';
  // Typewriter, Fade and Scroll all loop: build the words, hold them, then start over.
  const rate = 7; // letters per second while building
  const build = chars.length / rate;
  const cycle = build + 2.4;
  const sec = (pictureNow() / 1000) % cycle;
  const startX = x;
  chars.forEach((ch, i) => {
    let a = alpha;
    let dy = 0;
    if (reveal === 'type') {
      a = i < Math.floor(sec * rate) + 1 && sec < cycle - 0.01 ? alpha : 0;
      if (sec >= build + 2.0) a = 0;
    } else if (reveal !== 'static') {
      const k = Math.max(0, Math.min(1, (sec - i / rate) / 0.45));
      const out = sec > build + 1.9 ? Math.max(0, 1 - (sec - build - 1.9) / 0.5) : 1;
      a = alpha * k * out;
      if (reveal === 'scroll') dy = (1 - k) * size * 0.9;
    }
    if (a > 0.001) { ctx.globalAlpha = a; ctx.fillText(ch, x, y + dy); }
    x += widths[i] + gap;
  });
  if (reveal === 'type') {
    // a blinking cursor sits just after the last letter shown
    const shown = Math.min(chars.length, Math.floor(sec * rate) + 1);
    if (sec < build + 2.0 && (sec < build || Math.floor(sec * 2) % 2 === 0)) {
      let cx = startX;
      for (let i = 0; i < shown; i++) cx += widths[i] + gap;
      ctx.globalAlpha = alpha;
      ctx.fillRect(cx, y - size * 0.45, Math.max(2, size * 0.09), size * 0.9);
    }
  }
  ctx.restore();
}
