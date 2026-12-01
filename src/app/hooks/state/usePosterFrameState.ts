import { useState } from 'react';

export function usePosterFrameState() {
  const [posterMode, setPosterMode] = useState<'rainbow' | 'chrome'>('rainbow');
  const [posterWidth, setPosterWidth] = useState(0.05);
  const [posterBevel, setPosterBevel] = useState(0.7);

  return {
    posterMode,
    setPosterMode,
    posterWidth,
    setPosterWidth,
    posterBevel,
    setPosterBevel,
  };
}
