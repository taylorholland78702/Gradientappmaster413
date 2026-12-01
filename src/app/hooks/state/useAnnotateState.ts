import { useState } from 'react';

export function useAnnotateState() {
  const [annotateMode, setAnnotateMode] = useState<'boxes' | 'path' | 'guides' | 'marks'>('boxes');
  const [annotateCount, setAnnotateCount] = useState(5);
  const [annotateSize, setAnnotateSize] = useState(1);

  return {
    annotateMode,
    setAnnotateMode,
    annotateCount,
    setAnnotateCount,
    annotateSize,
    setAnnotateSize,
  };
}
