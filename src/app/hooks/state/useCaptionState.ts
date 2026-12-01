import { useState } from 'react';

export function useCaptionState() {
  const [captionText, setCaptionText] = useState('WĀV');
  const [captionSize, setCaptionSize] = useState(16);
  const [captionPosition, setCaptionPosition] = useState<'top' | 'center' | 'bottom' | 'corner'>('bottom');
  const [captionSpacing, setCaptionSpacing] = useState(0.5);
  const [captionOpacity, setCaptionOpacity] = useState(0.85);

  const [captionReveal, setCaptionReveal] = useState<'static' | 'type' | 'fade' | 'scroll'>('static');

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
    captionReveal,
    setCaptionReveal,
  };
}
