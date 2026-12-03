import { useState } from 'react';

export function usePointBloomState() {
  const [pointBloomMode, setPointBloomMode] = useState<'glow' | 'rings'>('glow');
  const [pointBloomSize, setPointBloomSize] = useState(10);
  const [pointBloomGlow, setPointBloomGlow] = useState(0.6);

  return {
    pointBloomMode,
    setPointBloomMode,
    pointBloomSize,
    setPointBloomSize,
    pointBloomGlow,
    setPointBloomGlow,
  };
}
