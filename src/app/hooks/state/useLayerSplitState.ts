import { useState } from 'react';

export function useLayerSplitState() {
  const [splitMode, setSplitMode] = useState<'bars' | 'diagonal'>('bars');
  const [splitStyle, setSplitStyle] = useState(1);
  const [splitSize, setSplitSize] = useState(0.4);
  const [splitOpacity, setSplitOpacity] = useState(0.9);

  return {
    splitMode,
    setSplitMode,
    splitStyle,
    setSplitStyle,
    splitSize,
    setSplitSize,
    splitOpacity,
    setSplitOpacity,
  };
}
