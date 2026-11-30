import { useState, useRef } from 'react';

export function usePixelState() {
  const [pixelSize, setPixelSize] = useState(20);
  const [pixelateScaleDirection, setPixelateScaleDirection] = useState<'out' | 'in'>('out');

  const [pixelShape, setPixelShape] = useState<'square' | 'diamond' | 'hex' | 'dot'>('square');

  return {
    pixelSize,
    setPixelSize,
    pixelateScaleDirection,
    setPixelateScaleDirection,
    pixelShape,
    setPixelShape,
  };
}
