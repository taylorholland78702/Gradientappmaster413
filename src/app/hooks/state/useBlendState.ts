import { useState } from 'react';
import { NO_AREAS, type EffectAreas } from '../../utils/effectAreas';
import { NO_WEIGHTS, type BlendEffects, type BlendGradient } from '../../utils/blendLooks';

/** What "Blend two looks" left in the look: a second gradient faded over the first, and effects that are only partly on. */
export function useBlendState() {
  const [blendGradient, setBlendGradient] = useState<BlendGradient | null>(null);
  const [blendEffects, setBlendEffects] = useState<BlendEffects>(NO_WEIGHTS);
  // Where each effect lands (utils/effectAreas.ts).
  const [effectAreas, setEffectAreas] = useState<EffectAreas>(NO_AREAS);
  return { effectAreas, setEffectAreas, blendGradient, setBlendGradient, blendEffects, setBlendEffects };
}
