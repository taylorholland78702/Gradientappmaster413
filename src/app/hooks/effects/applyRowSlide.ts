import { getCalm, calmMotion } from '../useCalm';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Row Slide: the picture is cut into strips that slide past each other like a shop sign, each strip wrapping round, neighbours
// going opposite ways. Rows cuts it into horizontal strips; Columns into vertical ones. Stagger makes the strips move at different speeds.
let clock = 0;
let last = 0;

export function applyRowSlide(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const n = Math.max(3, Math.min(24, Math.round(P.rowSlideCount ?? 8)));
  const speed = Math.max(0, Math.min(2, P.rowSlideSpeed ?? 0.5));
  const stagger = Math.max(0, Math.min(1, P.rowSlideStagger ?? 0.5));
  const cols = P.rowSlideMode === 'columns';
  const now = performance.now();
  clock += last ? Math.min(0.1, (now - last) / 1000) * calmMotion(getCalm().motion) : 0;
  last = now;
  const src = getScratchCanvas('rowslide-src', canvas.width, canvas.height);
  const sCtx = src.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, src.width, src.height);
  sCtx.drawImage(canvas, 0, 0);
  const len = cols ? H : W, thick = (cols ? W : H) / n;
  const kx = src.width / W, ky = src.height / H;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const dir = i % 2 ? -1 : 1;
    const rate = 1 + stagger * (((i * 7919) % 13) / 13 - 0.5) * 1.6;
    const off = (((clock * speed * 0.12 * rate * dir) % 1) + 1) % 1 * len;
    const a = i * thick, b = Math.min(cols ? W : H, (i + 1) * thick) - a;
    for (const o of [off - len, off]) {
      if (cols) {
        ctx.drawImage(src, a * kx, 0, b * kx, src.height, a, o, b, len);
      } else {
        ctx.drawImage(src, 0, a * ky, src.width, b * ky, o, a, len, b);
      }
    }
  }
  ctx.restore();
}
