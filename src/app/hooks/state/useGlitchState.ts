import { useState } from 'react';

export function useGlitchState() {
  const [glitchMode, setGlitchMode] = useState<'blocks' | 'rows' | 'tear' | 'slice'>('blocks');

  return {
    glitchMode,
    setGlitchMode,
  };
}
