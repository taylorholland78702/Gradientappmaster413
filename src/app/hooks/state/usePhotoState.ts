import { useState, useRef } from 'react';

export function usePhotoState() {
  const [photoBlendMode, setPhotoBlendMode] = useState<'source-over' | 'multiply' | 'screen' | 'overlay'>('overlay');
  const [photoOpacity, setPhotoOpacity] = useState(80);
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoVersion, setPhotoVersion] = useState(0);
  // Holds either the raw uploaded image, or — for anything larger than the
  // downscale cap applied in InteractiveGradient.tsx's handlePhotoFileChange
  // — an already-downscaled offscreen canvas instead. applyPhoto.ts only
  // ever reads .width/.height and passes this straight to ctx.drawImage(),
  // both of which HTMLCanvasElement supports identically to
  // HTMLImageElement, so no downstream code needs to care which it got.
  const photoImageRef = useRef<HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [photoLook, setPhotoLook] = useState<'clean' | 'herringbone' | 'scanlines' | 'tear' | 'ghost' | 'chroma' | 'relief' | 'contour' | 'goop' | 'jelly' | 'blobs' | 'tracer' | 'echo' | 'echoquad' | 'mosaic' | 'mosaicquad'>('clean');
  const [photoLookAmount, setPhotoLookAmount] = useState(0.5);
  const [photoLookSize, setPhotoLookSize] = useState(1);

  const [photoLookPhase, setPhotoLookPhase] = useState(0);
  const [photoLookChroma, setPhotoLookChroma] = useState(1);
  const [photoLookGlow, setPhotoLookGlow] = useState(0);

  return {
    photoBlendMode,
    setPhotoBlendMode,
    photoOpacity,
    setPhotoOpacity,
    photoFileName,
    setPhotoFileName,
    photoVersion,
    setPhotoVersion,
    photoImageRef,
    photoInputRef,
    photoLook,
    setPhotoLook,
    photoLookAmount,
    setPhotoLookAmount,
    photoLookSize,
    setPhotoLookSize,
    photoLookPhase,
    setPhotoLookPhase,
    photoLookChroma,
    setPhotoLookChroma,
    photoLookGlow,
    setPhotoLookGlow,
  };
}
