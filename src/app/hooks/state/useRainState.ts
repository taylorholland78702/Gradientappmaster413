import { useState } from 'react';

export function useRainState() {
  const [rainMode, setRainMode] = useState<'beads' | 'running'>('beads');
  const [rainAmount, setRainAmount] = useState(0.6);
  const [rainFog, setRainFog] = useState(0.5);
  const [rainSpeed, setRainSpeed] = useState(0.4);

  return {
    rainMode,
    setRainMode,
    rainAmount,
    setRainAmount,
    rainFog,
    setRainFog,
    rainSpeed,
    setRainSpeed,
  };
}
