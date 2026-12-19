import { useState } from 'react';

export function useFrostState() {
  const [frostMode, setFrostMode] = useState<'frosted' | 'milky'>('frosted');
  const [frostBlur, setFrostBlur] = useState(0.5);
  const [frostAmount, setFrostAmount] = useState(0.8);

  return {
    frostMode,
    setFrostMode,
    frostBlur,
    setFrostBlur,
    frostAmount,
    setFrostAmount,
  };
}
