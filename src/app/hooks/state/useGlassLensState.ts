import { useState } from 'react';

export function useGlassLensState() {
  const [glassLensMode, setGlassLensMode] = useState<'ball' | 'flower'>('ball');
  const [glassLensSize, setGlassLensSize] = useState(28);
  const [glassLensPower, setGlassLensPower] = useState(0.6);
  const [glassLensDrift, setGlassLensDrift] = useState(0.5);

  return {
    glassLensMode,
    setGlassLensMode,
    glassLensSize,
    setGlassLensSize,
    glassLensPower,
    setGlassLensPower,
    glassLensDrift,
    setGlassLensDrift,
  };
}
