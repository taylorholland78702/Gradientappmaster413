import { useState } from 'react';

export function useDrosteState() {
  const [drosteMode, setDrosteMode] = useState<'spiral' | 'flat'>('spiral');
  const [drosteShrink, setDrosteShrink] = useState(0.6);
  const [drosteTwist, setDrosteTwist] = useState(25);
  const [drosteSpeed, setDrosteSpeed] = useState(30);

  return {
    drosteMode,
    setDrosteMode,
    drosteShrink,
    setDrosteShrink,
    drosteTwist,
    setDrosteTwist,
    drosteSpeed,
    setDrosteSpeed,
  };
}
