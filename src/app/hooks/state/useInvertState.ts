import { useState } from 'react';

export function useInvertState() {
  const [invertAmount, setInvertAmount] = useState(1);

  const [invertStrobe, setInvertStrobe] = useState(0);

  return {
    invertAmount,
    setInvertAmount,
    invertStrobe,
    setInvertStrobe,
  };
}
