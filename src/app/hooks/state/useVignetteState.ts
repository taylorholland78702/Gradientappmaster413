import { useState, useRef } from 'react';

export function useVignetteState() {
  const [vignetteStrength, setVignetteStrength] = useState(0.5);
  const [vignetteSoftness, setVignetteSoftness] = useState(50);

  const [vignetteMode, setVignetteMode] = useState<'edge' | 'spotlight'>('edge');
  const [vignetteSpotSize, setVignetteSpotSize] = useState(0.5);
  const [vignetteSpotSpeed, setVignetteSpotSpeed] = useState(0.6);

  return {
    vignetteStrength,
    setVignetteStrength,
    vignetteSoftness,
    setVignetteSoftness,
    vignetteMode,
    setVignetteMode,
    vignetteSpotSize,
    setVignetteSpotSize,
    vignetteSpotSpeed,
    setVignetteSpotSpeed,
  };
}
