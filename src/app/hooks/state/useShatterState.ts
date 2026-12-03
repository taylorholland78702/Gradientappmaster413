import { useState } from 'react';

export function useShatterState() {
  const [shatterMode, setShatterMode] = useState<'cells' | 'shards'>('cells');
  const [shatterCells, setShatterCells] = useState(8);
  const [shatterScatter, setShatterScatter] = useState(0.6);
  const [shatterPace, setShatterPace] = useState(6);

  return {
    shatterMode,
    setShatterMode,
    shatterCells,
    setShatterCells,
    shatterScatter,
    setShatterScatter,
    shatterPace,
    setShatterPace,
  };
}
