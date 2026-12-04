import { getCalm, calmMotion } from '../useCalm';
import { getScratchCanvas } from '../../utils/scratchCanvas';
import type { EffectCtx } from '../canvasDrawTypes';

// Droste: the picture falls into itself. The frame is copied, then drawn again smaller and turned, and again inside that, down to a
// few pixels. The whole stack slides inward over time, so each copy grows into the one above it and the fall never ends. Spiral turns
// each copy by Twist; Flat keeps them straight, like a hall of mirrors.
let phase = 0;
let last = 0;

export function applyDroste(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const shrink = Math.max(0.3, Math.min(0.85, P.drosteShrink ?? 0.6));
  const twist = ((P.drosteMode === 'flat' ? 0 : (P.drosteTwist ?? 25)) * Math.PI) / 180;
  const speed = Math.max(0, Math.min(100, P.drosteSpeed ?? 30)) / 100;
  const now = performance.now();
  const dt = last ? Math.min(0.1, (now - last) / 1000) * calmMotion(getCalm().motion) : 0;
  last = now;
  // phase 0..1 is one full step in: after 1, every copy has become the next one down, so the loop is seamless
  phase = (phase + dt * speed * 0.5) % 1;
  const src = getScratchCanvas('droste-src', canvas.width, canvas.height);
  const sCtx = src.getContext('2d');
  if (!sCtx) return;
  sCtx.clearRect(0, 0, src.width, src.height);
  sCtx.drawImage(canvas, 0, 0);
  const minSide = Math.min(W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  // draw from the biggest copy to the smallest so each sits on top of the one it nests in
  const startK = -Math.ceil(Math.log(Math.hypot(W, H) / minSide + 1) / -Math.log(shrink)) - 1;
  for (let k = startK; k < 40; k++) {
    const e = k + phase;
    const s = Math.pow(shrink, e);
    if (s * minSide < 3) break;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(twist * e);
    ctx.scale(s, s);
    ctx.drawImage(src, 0, 0, src.width, src.height, -W / 2, -H / 2, W, H);
    ctx.restore();
  }
  ctx.restore();
}
