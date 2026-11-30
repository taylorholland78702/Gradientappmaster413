import { useState } from 'react';

export function useScanTearState() {
  const [scanTearPeriod, setScanTearPeriod] = useState(8);
  const [scanTearAmount, setScanTearAmount] = useState(0.5);
  const [scanTearBand, setScanTearBand] = useState(3);

  return {
    scanTearPeriod,
    setScanTearPeriod,
    scanTearAmount,
    setScanTearAmount,
    scanTearBand,
    setScanTearBand,
  };
}
