import { useState } from 'react';

export function useBackdropState() {
  const [backdropMode, setBackdropMode] = useState<'glow' | 'tint'>('glow');
  const [backdropTheme, setBackdropTheme] = useState(1);
  const [backdropAmount, setBackdropAmount] = useState(0.6);

  return {
    backdropMode,
    setBackdropMode,
    backdropTheme,
    setBackdropTheme,
    backdropAmount,
    setBackdropAmount,
  };
}
