import { getScratchCanvas } from '../../utils/scratchCanvas';
import { hexToRgb, shiftHueByTreble } from '../../utils/color';
import { GRADIENT_DRAW_FNS } from '../gradients/_registry';
import { STYLE_FIELD_GRADIENT_TYPES } from '../../constants/gradientEffects';
import { GRADIENT_LOOKS } from '../../constants/gradientLooks';
import { getTileWallSource } from './tileWallSource';
import type { GradientType } from '../../constants/gradientEffects';
import type { EffectCtx } from '../canvasDrawTypes';

// Tile Wall: the screen becomes a grid of small, independent gradients, all hearing the same audio. Same repeats the current
// gradient in every tile, each with its own timing, seed and palette turn. Mix gives each tile a gradient of its own with
// one of that gradient's own palettes, from a pool of six so the shaders stay few. Spread is how different the tiles are.
// It redraws the gradient for each tile, so it replaces whatever is underneath it: put effects that should apply to the whole wall after it.
const hash = (a: number, b: number): number => {
  let h = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1274126177, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export function applyTileWall(P: EffectCtx): void {
  const src = getTileWallSource();
  if (!src) return;
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  const n = Math.max(2, Math.min(6, Math.round(P.tileWallGrid ?? 3)));
  const gap = Math.max(0, Math.min(12, P.tileWallGap ?? 3));
  const spread = Math.max(0, Math.min(1, P.tileWallSpread ?? 0.5));
  const mix = P.tileWallMode === 'mix';
  const baseType: GradientType = STYLE_FIELD_GRADIENT_TYPES.includes(src.gradientType) ? src.gradientType : 'mesh';
  const seedBase = Math.floor((src.structuralSeed ?? 0) % 1000);
  const pool: GradientType[] = [];
  for (let k = 0; k < 6; k++) pool.push(STYLE_FIELD_GRADIENT_TYPES[Math.floor(hash(k + 1, seedBase) * STYLE_FIELD_GRADIENT_TYPES.length)]);
  const tw = Math.max(8, Math.floor((W - gap * (n - 1)) / n)), th = Math.max(8, Math.floor((H - gap * (n - 1)) / n));
  const kx = canvas.width / W, ky = canvas.height / H;
  const tile = getScratchCanvas('tilewall-tile', Math.max(2, Math.round(tw * kx)), Math.max(2, Math.round(th * ky)));
  const tCtx = tile.getContext('2d');
  if (!tCtx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const idx = j * n + i;
      const type = mix ? pool[Math.floor(hash(idx + 11, seedBase) * 6)] : baseType;
      const look = mix ? GRADIENT_LOOKS[type]?.[Math.floor(hash(idx + 31, seedBase) * (GRADIENT_LOOKS[type]?.length ?? 1))] : undefined;
      const colors = look ? look.colors.map(hexToRgb) : src.gradientColors.map(c => shiftHueByTreble(c, idx * spread * 40));
      const draw = GRADIENT_DRAW_FNS[type];
      if (!draw) continue;
      tCtx.setTransform(kx, 0, 0, ky, 0, 0);
      tCtx.clearRect(0, 0, tw, th);
      try {
        draw({
          ...src, ctx: tCtx, canvas: tile, displayWidth: tw, displayHeight: th, gradientType: type, gradientColors: colors,
          structuralSeed: (src.structuralSeed ?? 0) + idx * 17,
          fieldAnimTime: (src.fieldAnimTime ?? 0) + idx * spread * 4.3,
          ...(mix ? { fieldScale: look?.scale ?? 1, fieldShapeA: 1, fieldShapeB: 1, fieldShapeC: 1, fieldSwirl: 0 } : {}),
        });
      } catch {
        continue;
      }
      ctx.drawImage(tile, 0, 0, tile.width, tile.height, i * (tw + gap), j * (th + gap), tw, th);
    }
  }
  ctx.restore();
}
