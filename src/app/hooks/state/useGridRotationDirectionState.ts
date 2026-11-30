import { useState, useRef } from 'react';

export function useGridRotationDirectionState() {
  const [gridRotationDirection, setGridRotationDirection] = useState<'none' | 'clockwise' | 'counterclockwise' | 'sway'>('none');
  const gridRotationDirectionRef = useRef(gridRotationDirection);

  return {
    gridRotationDirection,
    setGridRotationDirection,
    gridRotationDirectionRef,
  };
}
