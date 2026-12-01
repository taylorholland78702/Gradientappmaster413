import { useState } from 'react';

export function useHeatHaloState() {
  const [heatHaloMode, setHeatHaloMode] = useState<'glow' | 'mirror'>('glow');
  const [heatHaloSize, setHeatHaloSize] = useState(30);
  const [heatHaloGlow, setHeatHaloGlow] = useState(0.8);

  return {
    heatHaloMode,
    setHeatHaloMode,
    heatHaloSize,
    setHeatHaloSize,
    heatHaloGlow,
    setHeatHaloGlow,
  };
}
