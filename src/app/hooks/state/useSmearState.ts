import { useState } from 'react';

export function useSmearState() {
  const [smearLength, setSmearLength] = useState(0.7);
  const [smearDistance, setSmearDistance] = useState(6);
  const [smearAngle, setSmearAngle] = useState(225); // 225 degrees drifts the trails toward the upper left corner

  return {
    smearLength,
    setSmearLength,
    smearDistance,
    setSmearDistance,
    smearAngle,
    setSmearAngle,
  };
}
