import { useState } from 'react';

export function useLayerState() {
  const [layerMode, setLayerMode] = useState<'screen' | 'multiply'>('screen');
  const [layerStyle, setLayerStyle] = useState(1);
  const [layerOpacity, setLayerOpacity] = useState(0.6);

  return {
    layerMode,
    setLayerMode,
    layerStyle,
    setLayerStyle,
    layerOpacity,
    setLayerOpacity,
  };
}
