import { useState } from 'react';

export function useHuntState() {
  const [huntMode, setHuntMode] = useState<'smooth' | 'snappy'>('smooth');
  const [huntBlur, setHuntBlur] = useState(0.5);
  const [huntPace, setHuntPace] = useState(0.4);

  return {
    huntMode,
    setHuntMode,
    huntBlur,
    setHuntBlur,
    huntPace,
    setHuntPace,
  };
}
