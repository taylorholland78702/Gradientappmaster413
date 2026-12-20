import { useState } from 'react';

export function usePedalState() {
  const [pedalMode, setPedalMode] = useState<'warm' | 'cold'>('warm');
  const [pedalBias, setPedalBias] = useState(0.3);
  const [pedalGain, setPedalGain] = useState(0.4);
  const [pedalFeedback, setPedalFeedback] = useState(0.5);

  return {
    pedalMode,
    setPedalMode,
    pedalBias,
    setPedalBias,
    pedalGain,
    setPedalGain,
    pedalFeedback,
    setPedalFeedback,
  };
}
