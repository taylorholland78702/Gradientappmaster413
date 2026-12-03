import { useState } from 'react';

export function useTrackState() {
  const [trackMode, setTrackMode] = useState<'brackets' | 'rings'>('brackets');
  const [trackThreshold, setTrackThreshold] = useState(0.6);
  const [trackCount, setTrackCount] = useState(6);
  const [trackSize, setTrackSize] = useState(1);

  return {
    trackMode,
    setTrackMode,
    trackThreshold,
    setTrackThreshold,
    trackCount,
    setTrackCount,
    trackSize,
    setTrackSize,
  };
}
