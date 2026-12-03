import { useState } from 'react';

export function useRowSlideState() {
  const [rowSlideMode, setRowSlideMode] = useState<'rows' | 'columns'>('rows');
  const [rowSlideCount, setRowSlideCount] = useState(8);
  const [rowSlideSpeed, setRowSlideSpeed] = useState(0.5);
  const [rowSlideStagger, setRowSlideStagger] = useState(0.5);

  return {
    rowSlideMode,
    setRowSlideMode,
    rowSlideCount,
    setRowSlideCount,
    rowSlideSpeed,
    setRowSlideSpeed,
    rowSlideStagger,
    setRowSlideStagger,
  };
}
