import { useState } from 'react';
import { NO_WEIGHTS, type BlendEffects, type BlendGradient } from '../../utils/blendLooks';

/** What "Blend two looks" left in the look: a second gradient faded over the first, and effects that are only partly on. */
export function useBlendState() {
  const [blendGradient, setBlendGradient] = useState<BlendGradient | null>(null);
  const [blendEffects, setBlendEffects] = useState<BlendEffects>(NO_WEIGHTS);
  return { blendGradient, setBlendGradient, blendEffects, setBlendEffects };
}
