import { useState } from 'react';

export function useCheckerWarpState() {
  const [checkerMode, setCheckerMode] = useState<'cut' | 'invert'>('cut');
  const [checkerSize, setCheckerSize] = useState(60);
  const [checkerWarp, setCheckerWarp] = useState(0.5);

  return {
    checkerMode,
    setCheckerMode,
    checkerSize,
    setCheckerSize,
    checkerWarp,
    setCheckerWarp,
  };
}
