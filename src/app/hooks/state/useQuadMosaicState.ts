import { useState } from 'react';

export function useQuadMosaicState() {
  const [quadSize, setQuadSize] = useState(8);
  const [quadDetail, setQuadDetail] = useState(0.5);

  return {
    quadSize,
    setQuadSize,
    quadDetail,
    setQuadDetail,
  };
}
