import { isPicturePaused } from '../../utils/pictureClock';
import { effectSpeedsLive } from '../../constants/effectSpeeds';
import { impastoPixels } from './impastoPixels';
import { bevelPixels } from './bevelPixels';
import { getDownscaleWorkingSize, captureDownscaledSource } from '../../utils/downscaleCapture';
import type { EffectCtx } from '../canvasDrawTypes';

// Impasto has two modes: Paint (raised brushwork) and Bevel (a smooth embossed, glass-bead surface with a rainbow fringe).
// Impasto's Sobel pass is O(width*height) (cheap per-pixel, no radius
// scan), so it could run at full display resolution, but capping keeps its
// cost bounded and predictable regardless of actual window size — see
// downscaleCapture.ts.
const MAX_DIM = 480;

// Module-level clock — see applyAuraGlow.ts's agTime: purely cosmetic,
// no undo/redo or Display-mode value depends on it.
let impastoTime = 0;

export function applyImpasto(P: EffectCtx): void {
  const { displayWidth, displayHeight, impastoStrength, impastoLightAngle, canvas, putLowResImageData } = P;
  if (canvas.width === 0 || canvas.height === 0) return;
  const { w, h } = getDownscaleWorkingSize(displayWidth, displayHeight, MAX_DIM);
  const src = captureDownscaledSource('impasto', canvas, w, h);
  // Slow orbit of the light source around the base angle — a fixed
  // painting can still read as lit by a moving light, rather than the
  // brushwork itself changing shape.
  if (!isPicturePaused()) impastoTime += 0.15 * effectSpeedsLive.impasto;
  const litAngle = impastoLightAngle + impastoTime;
  if (P.impastoMode === 'bevel') bevelPixels(src.data, w, h, impastoStrength, litAngle, P.impastoFringe ?? 0.5);
  else impastoPixels(src.data, w, h, impastoStrength, litAngle);
  putLowResImageData(src);
}
