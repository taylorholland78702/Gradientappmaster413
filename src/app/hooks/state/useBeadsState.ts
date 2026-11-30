import { useState } from 'react';

export function useBeadsState() {
  const [beadsSize, setBeadsSize] = useState(14);
  const [beadsGloss, setBeadsGloss] = useState(0.6);

  return {
    beadsSize,
    setBeadsSize,
    beadsGloss,
    setBeadsGloss,
  };
}
