import { useState } from 'react';

export function useStippleState() {
  const [stippleSize, setStippleSize] = useState(4);
  const [stippleDensity, setStippleDensity] = useState(0.6);

  return {
    stippleSize,
    setStippleSize,
    stippleDensity,
    setStippleDensity,
  };
}
