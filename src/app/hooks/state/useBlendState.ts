import { useState } from 'react';
import { NO_LAYERS, type Layers } from '../../utils/layers';
import { NO_WEIGHTS, type BlendEffects, type BlendGradient } from '../../utils/blendLooks';

/** What "Blend two looks" left in the look: a second gradient faded over the first, and effects that are only partly on. */
export function useBlendState() {
  const [blendGradient, setBlendGradient] = useState<BlendGradient | null>(null);
  const [blendEffects, setBlendEffects] = useState<BlendEffects>(NO_WEIGHTS);
  // The second scene, words and logo over the background (utils/layers.ts).
  const [layers, setLayers] = useState<Layers>(NO_LAYERS);
  return { layers, setLayers, blendGradient, setBlendGradient, blendEffects, setBlendEffects };
}
