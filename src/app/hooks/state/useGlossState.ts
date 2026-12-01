import { useState } from 'react';

export function useGlossState() {
  const [glossMode, setGlossMode] = useState<'wet' | 'satin'>('wet');
  const [glossShine, setGlossShine] = useState(0.8);
  const [glossSmooth, setGlossSmooth] = useState(1);

  return {
    glossMode,
    setGlossMode,
    glossShine,
    setGlossShine,
    glossSmooth,
    setGlossSmooth,
  };
}
