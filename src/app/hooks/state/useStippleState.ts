import { useState } from 'react';

export function useStippleState() {
  const [stippleSize, setStippleSize] = useState(4);
  const [stippleDensity, setStippleDensity] = useState(0.6);

  const [stippleMode, setStippleMode] = useState<'dust' | 'sparks'>('dust');

  return {
    stippleSize,
    setStippleSize,
    stippleDensity,
    setStippleDensity,
    stippleMode,
    setStippleMode,
  };
}
