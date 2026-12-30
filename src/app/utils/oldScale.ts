import { FULL_SCALE_GRADIENTS } from '../constants/gradientEffects';

// Scale used to do nothing on these gradients, but Shuffle and the panel still stored a value for it. A look saved back then has to open
// at the size it was saved at, whatever that stored value was. Looks saved since say so with `hasFullScale`.

type Values = Record<string, unknown>;
const isNew = (gradient: unknown) => (FULL_SCALE_GRADIENTS as readonly unknown[]).includes(gradient);
/** Here Scale did set how many cuts or loops there are, together with the first of their own sliders. */
const COUNTED: readonly unknown[] = ['colorblocks', 'epicycle'];

export function keepOldScale(look: Values): Values {
  const scale = look.fieldScale;
  if (look.hasFullScale) return look;
  const out: Values = { ...look };
  const layers = look.layers as { scene?: { type?: string; scale?: number } | null } | undefined;
  if (layers?.scene && isNew(layers.scene.type)) out.layers = { ...layers, scene: { ...layers.scene, scale: 1 } };
  if (typeof scale !== 'number' || scale === 1) return out;
  if (isNew(look.gradientType)) {
    out.fieldScale = 1;
    if (COUNTED.includes(look.gradientType)) {
      const shapes = (look.fieldShapes ?? {}) as Record<string, number[]>, own = shapes[look.gradientType as string] ?? [1, 1];
      out.fieldShapes = { ...shapes, [look.gradientType as string]: [own[0] * scale, ...own.slice(1)] };
    }
  }
  // The second gradient of a blend reads the same setting, unless it has been given its own.
  const second = look.blendGradient as { type?: string; params?: Values } | null | undefined;
  if (second && isNew(second.type) !== isNew(look.gradientType)) out.blendGradient = { ...second, params: { ...second.params, fieldScale: isNew(second.type) ? 1 : scale } };
  return out;
}
