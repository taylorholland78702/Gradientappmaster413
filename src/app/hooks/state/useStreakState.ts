import { useState } from 'react';

export function useStreakState() {
  const [streakAmount, setStreakAmount] = useState(0.6);
  const [streakLength, setStreakLength] = useState(0.6);
  const [streakThreshold, setStreakThreshold] = useState(0.6);
  const [streakTint, setStreakTint] = useState(0.5);

  return {
    streakAmount,
    setStreakAmount,
    streakLength,
    setStreakLength,
    streakThreshold,
    setStreakThreshold,
    streakTint,
    setStreakTint,
  };
}
