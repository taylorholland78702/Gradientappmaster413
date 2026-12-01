import { useState } from 'react';

export function useFloorState() {
  const [floorMode, setFloorMode] = useState<'sharp' | 'soft'>('sharp');
  const [floorHorizon, setFloorHorizon] = useState(0.65);
  const [floorFade, setFloorFade] = useState(0.6);

  return {
    floorMode,
    setFloorMode,
    floorHorizon,
    setFloorHorizon,
    floorFade,
    setFloorFade,
  };
}
