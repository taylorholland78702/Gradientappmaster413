import { useState } from 'react';

export function useSlatsState() {
  const [slatsMode, setSlatsMode] = useState<'slide' | 'tilt'>('slide');
  const [slatsCount, setSlatsCount] = useState(24);
  const [slatsShift, setSlatsShift] = useState(0.5);

  return {
    slatsMode,
    setSlatsMode,
    slatsCount,
    setSlatsCount,
    slatsShift,
    setSlatsShift,
  };
}
