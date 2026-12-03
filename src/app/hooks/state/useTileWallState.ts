import { useState } from 'react';

export function useTileWallState() {
  const [tileWallMode, setTileWallMode] = useState<'same' | 'mix'>('same');
  const [tileWallGrid, setTileWallGrid] = useState(3);
  const [tileWallGap, setTileWallGap] = useState(3);
  const [tileWallSpread, setTileWallSpread] = useState(0.5);

  return {
    tileWallMode,
    setTileWallMode,
    tileWallGrid,
    setTileWallGrid,
    tileWallGap,
    setTileWallGap,
    tileWallSpread,
    setTileWallSpread,
  };
}
