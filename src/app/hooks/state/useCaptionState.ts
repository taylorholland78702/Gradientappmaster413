import { useState } from 'react';

export function useCaptionState() {
  const [captionText, setCaptionText] = useState('WĀV');
  const [captionSize, setCaptionSize] = useState(16);
  const [captionPosition, setCaptionPosition] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [captionSpacing, setCaptionSpacing] = useState(0.5);
  const [captionOpacity, setCaptionOpacity] = useState(0.85);

  return {
    captionText,
    setCaptionText,
    captionSize,
    setCaptionSize,
    captionPosition,
    setCaptionPosition,
    captionSpacing,
    setCaptionSpacing,
    captionOpacity,
    setCaptionOpacity,
  };
}
