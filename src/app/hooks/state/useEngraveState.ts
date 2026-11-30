import { useState } from 'react';

export function useEngraveState() {
  const [engraveSpacing, setEngraveSpacing] = useState(8);
  const [engraveAngle, setEngraveAngle] = useState(45);

  const [engraveFloor, setEngraveFloor] = useState(0);

  return {
    engraveSpacing,
    setEngraveSpacing,
    engraveAngle,
    setEngraveAngle,
    engraveFloor,
    setEngraveFloor,
  };
}
