import { useState } from 'react';

export function usePixelSortState() {
  const [pixelSortAxis, setPixelSortAxis] = useState<'across' | 'down'>('across');
  const [pixelSortTones, setPixelSortTones] = useState<'lights' | 'darks'>('lights');
  const [pixelSortReach, setPixelSortReach] = useState(0.7);
  const [pixelSortLength, setPixelSortLength] = useState(0.5);
  const [pixelSortDrift, setPixelSortDrift] = useState(0.3);

  return {
    pixelSortAxis,
    setPixelSortAxis,
    pixelSortTones,
    setPixelSortTones,
    pixelSortReach,
    setPixelSortReach,
    pixelSortLength,
    setPixelSortLength,
    pixelSortDrift,
    setPixelSortDrift,
  };
}
