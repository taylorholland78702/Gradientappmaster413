import { useState, useRef } from 'react';

export function useMirrorState() {
  const [mirrorMode, setMirrorMode] = useState<'horizontal' | 'vertical' | 'grid' | 'quad'>('horizontal');
  const [mirrorTileCount, setMirrorTileCount] = useState(2);

  return {
    mirrorMode,
    setMirrorMode,
    mirrorTileCount,
    setMirrorTileCount,
  };
}
