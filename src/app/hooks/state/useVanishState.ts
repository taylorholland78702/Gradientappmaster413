import { useState } from 'react';

export function useVanishState() {
  const [vanishMode, setVanishMode] = useState<'floor' | 'tunnel'>('floor');
  const [vanishDepth, setVanishDepth] = useState(1);
  const [vanishScroll, setVanishScroll] = useState(0.4);

  return {
    vanishMode,
    setVanishMode,
    vanishDepth,
    setVanishDepth,
    vanishScroll,
    setVanishScroll,
  };
}
