import { useState } from 'react';

export function useSignalLossState() {
  const [lossMode, setLossMode] = useState<'tape' | 'broadcast'>('tape');
  const [lossSlip, setLossSlip] = useState(0.4);
  const [lossStatic, setLossStatic] = useState(0.3);

  return {
    lossMode,
    setLossMode,
    lossSlip,
    setLossSlip,
    lossStatic,
    setLossStatic,
  };
}
