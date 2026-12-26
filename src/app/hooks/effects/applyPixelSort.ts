import { getScratchCanvas, getScratchImageData } from '../../utils/scratchCanvas';
import { makeClock } from './warpCommon';
import { sortPixels } from './pixelSortRuns';
import type { EffectCtx } from '../canvasDrawTypes';

// Pixel Sort: along each row (or down each column) the lighter or darker pixels are put in order of brightness, in runs that break
// at a different place on every line. Smooth colour turns into fine, ragged streaks. Drift slides the breaks along.
const MAX_PIXELS = 600_000;
const tick = makeClock();

export function applyPixelSort(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  if (canvas.width === 0 || canvas.height === 0 || W < 4 || H < 4) return;
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (W * H)));
  const w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
  const small = getScratchCanvas('pixelsort', w, h);
  const s = small.getContext('2d', { willReadFrequently: true });
  if (!s) return;
  s.globalCompositeOperation = 'copy';
  s.drawImage(canvas, 0, 0, w, h);
  const input = s.getImageData(0, 0, w, h), output = getScratchImageData('pixelsort', s, w, h);
  sortPixels(new Uint32Array(input.data.buffer), new Uint32Array(output.data.buffer), w, h, {
    axis: P.pixelSortAxis === 'down' ? 'down' : 'across',
    tones: P.pixelSortTones === 'darks' ? 'darks' : 'lights',
    reach: P.pixelSortReach ?? 0.7,
    length: P.pixelSortLength ?? 0.5,
    shift: tick((P.pixelSortDrift ?? 0.3) * 0.5),
  });
  s.putImageData(output, 0, 0);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, w, h, 0, 0, W, H);
  ctx.restore();
}
