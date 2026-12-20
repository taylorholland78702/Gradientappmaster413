import { useState } from 'react';

export function useScreenState() {
  const [screenMode, setScreenMode] = useState<'slow' | 'fast'>('slow');
  const [screenBar, setScreenBar] = useState(0.5);
  const [screenPump, setScreenPump] = useState(0.4);
  const [screenVignette, setScreenVignette] = useState(0.4);

  return {
    screenMode,
    setScreenMode,
    screenBar,
    setScreenBar,
    screenPump,
    setScreenPump,
    screenVignette,
    setScreenVignette,
  };
}
