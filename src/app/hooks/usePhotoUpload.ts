import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { startCamera, stopCamera, type CameraFacing } from '../utils/cameraSource';
import { startCameraSignals, stopCameraSignals } from '../utils/cameraSignals';
import { totalCost, costOf, MULTI_FX_COST_BUDGET } from '../constants/effectCost';
import { notify } from '../utils/notify';
import { currentClipId, loadClip, newClipId, setCurrentClip, type ClipRef } from '../utils/clipStore';
import type { EffectType } from '../constants/gradientEffects';

// Photo upload: file picker change, drag-and-drop anywhere on the window, downscaling and auto-activating the Photo effect.
// Moved out of InteractiveGradient unchanged.
export function usePhotoUpload({ setPhotoFileName, setPhotoVersion, photoImageRef, setActiveEffects, isMultiFxMode }: {
  setPhotoFileName: (name: string) => void;
  setPhotoVersion: (update: (v: number) => number) => void;
  photoImageRef: MutableRefObject<CanvasImageSource | null>;
  setActiveEffects: (update: (prev: EffectType[]) => EffectType[]) => void;
  isMultiFxMode: boolean;
}) {
  // A phone photo commonly runs 4000-8000px on the long edge — used at
  // native resolution, applyPhoto.ts's ctx.drawImage() call would composite
  // that many source pixels into the effect stack every single frame
  // regardless of what's actually visible on screen. Downscaling once here
  // (rather than leaving it to whatever the browser's drawImage
  // downsampling does per-frame) caps that cost permanently at upload time.
  // MAX_DIMENSION is comfortably above typical display resolution (most
  // screens/canvases stay under ~2560px on their long edge even at 2x DPR)
  // while still a small fraction of what a modern camera produces.
  const MAX_PHOTO_DIMENSION = 2048;
  // A video as the picture (a camera, or a clip from a file). Letting one go stops its tracks or playback and the motion reading.
  // Opening a file or the camera takes a moment. Only the latest one asked for is put on screen, whichever finishes first.
  const loadSeq = useRef(0);
  const [cameraFacing, setCameraFacing] = useState<CameraFacing | null>(null);
  const releaseVideoSource = useCallback(() => {
    const cur = photoImageRef.current;
    if (typeof HTMLVideoElement === 'undefined' || !(cur instanceof HTMLVideoElement)) return;
    stopCameraSignals();
    stopCamera(cur);
    cur.pause();
    if (cur.dataset.objectUrl) URL.revokeObjectURL(cur.dataset.objectUrl);
    cur.removeAttribute('src');
    setCameraFacing(null);
  }, [photoImageRef]);
  const activatePhotoEffect = useCallback(() => {
    setActiveEffects(prev => {
      if (prev.includes('photo')) return prev;
      if (isMultiFxMode) return totalCost(prev) + costOf('photo') > MULTI_FX_COST_BUDGET ? prev : [...prev, 'photo'];
      return ['photo'];
    });
  }, [isMultiFxMode, setActiveEffects]);
  // A clip from a file plays muted, on a loop, and its movement feeds the Camera motion sources like a live camera does.
  const loadVideoFile = useCallback(async (file: File, clipId: string, activate: boolean) => {
    const seq = ++loadSeq.current;
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.dataset.mirror = '0';
    video.dataset.objectUrl = url;
    video.src = url;
    const ready = await new Promise<boolean>(resolve => {
      video.onloadedmetadata = () => resolve(true);
      video.onerror = () => resolve(false);
      setTimeout(() => resolve(video.videoWidth > 0), 8000);
    });
    if (seq !== loadSeq.current) { video.removeAttribute('src'); URL.revokeObjectURL(url); return; }
    if (!ready || !video.videoWidth) {
      URL.revokeObjectURL(url);
      notify(`Couldn't open "${file.name}". This browser can't play that kind of video.`);
      return;
    }
    await video.play().catch(() => { /* autoplay can refuse; the loop starts on the next frame request */ });
    if (seq !== loadSeq.current) { video.pause(); video.removeAttribute('src'); URL.revokeObjectURL(url); return; }
    releaseVideoSource();
    photoImageRef.current = video;
    setCurrentClip({ id: clipId, file });
    startCameraSignals(video, false);
    setPhotoFileName(file.name);
    setPhotoVersion(v => v + 1);
    if (activate) activatePhotoEffect();
  }, [photoImageRef, releaseVideoSource, activatePhotoEffect, setPhotoFileName, setPhotoVersion]);
  // Shared by both entry points — the hidden file-input's onChange and the
  // canvas's onDrop — so drag-and-drop isn't a second, divergent upload
  // path with its own bugs.
  // A clip that comes back with a saved look keeps its id, and leaves the look's own effects as they were saved.
  const loadPhotoFile = useCallback((file: File, clipId = newClipId(), activate = true) => {
    if (file.type.startsWith('video/')) { void loadVideoFile(file, clipId, activate); return; }
    if (!file.type.startsWith('image/')) return;
    const seq = ++loadSeq.current;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (seq !== loadSeq.current) return;
      releaseVideoSource();
      setCurrentClip({ id: clipId, file });
      setPhotoFileName(file.name);
      if (img.width <= MAX_PHOTO_DIMENSION && img.height <= MAX_PHOTO_DIMENSION) {
        photoImageRef.current = img;
        setPhotoVersion(v => v + 1);
        return;
      }
      const scale = MAX_PHOTO_DIMENSION / Math.max(img.width, img.height);
      const scaledCanvas = document.createElement('canvas');
      scaledCanvas.width = Math.max(1, Math.round(img.width * scale));
      scaledCanvas.height = Math.max(1, Math.round(img.height * scale));
      const scaledCtx = scaledCanvas.getContext('2d');
      if (!scaledCtx) {
        // Fall back to the native-resolution image rather than dropping
        // the upload entirely — this path should be unreachable in any
        // real browser, but a slow frame beats a silently-ignored upload.
        photoImageRef.current = img;
        setPhotoVersion(v => v + 1);
        return;
      }
      scaledCtx.drawImage(img, 0, 0, scaledCanvas.width, scaledCanvas.height);
      photoImageRef.current = scaledCanvas;
      setPhotoVersion(v => v + 1);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      if (seq !== loadSeq.current) return;
      if (!photoImageRef.current) setPhotoFileName('');
      if (!photoImageRef.current) setActiveEffects(prev => prev.filter(e => e !== 'photo'));
      notify(`Couldn't open "${file.name}" — it isn't a readable image.`);
    };
    img.src = url;
    if (!activate) return;
    // Auto-activate the Photo effect so a drop (or a picker upload) shows
    // up immediately instead of needing a separate trip to the Effects tab
    // to turn it on — in Multi-FX mode it's added alongside whatever's
    // already active (if the cost budget allows), otherwise it becomes the
    // sole active effect like any other single-FX selection.
    setActiveEffects(prev => {
      if (prev.includes('photo')) return prev;
      if (isMultiFxMode) {
        return totalCost(prev) + costOf('photo') > MULTI_FX_COST_BUDGET ? prev : [...prev, 'photo'];
      }
      return ['photo'];
    });
  }, [isMultiFxMode, loadVideoFile, releaseVideoSource, photoImageRef, setActiveEffects, setPhotoFileName, setPhotoVersion]);
  const handlePhotoFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadPhotoFile(file);
  }, [loadPhotoFile]);
  // Window-level drag-and-drop rather than a handler on one specific
  // element — a React onDrop/onDragOver pair scoped to the canvas wrapper
  // div wasn't reliably catching the browser's default action (dropping a
  // file anywhere the listener wasn't attached, or during the split second
  // before an event finished bubbling, fell through to the browser's own
  // "navigate to this file" behavior instead of being caught). Listening
  // on window and preventing default on EVERY dragover unconditionally
  // (not just when a file is present) is what actually suppresses that
  // reliably — matches the standard pattern for whole-page drop zones.
  useEffect(() => {
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file) loadPhotoFile(file);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [loadPhotoFile]);
  // Camera as the picture: a live video takes the place of the photo, so the Photo effect (blend, opacity, bass shatter) works on it.
  const stopCameraSource = useCallback(() => {
    loadSeq.current++;
    setCurrentClip(null);
    releaseVideoSource();
    if (photoImageRef.current && typeof HTMLVideoElement !== 'undefined' && photoImageRef.current instanceof HTMLVideoElement) {
      photoImageRef.current = null;
      setPhotoFileName('');
    }
    setCameraFacing(null);
    setPhotoVersion(v => v + 1);
  }, [photoImageRef, releaseVideoSource, setPhotoFileName, setPhotoVersion]);
  const startCameraSource = useCallback(async (facing: CameraFacing) => {
    const seq = ++loadSeq.current;
    try {
      const video = await startCamera(facing);
      if (seq !== loadSeq.current) { stopCamera(video); return; }
      releaseVideoSource();
      photoImageRef.current = video;
      setCurrentClip('camera');
      startCameraSignals(video, facing === 'user');
      setPhotoFileName('Camera');
      setCameraFacing(facing);
      setPhotoVersion(v => v + 1);
      setActiveEffects(prev => {
        if (prev.includes('photo')) return prev;
        if (isMultiFxMode) return totalCost(prev) + costOf('photo') > MULTI_FX_COST_BUDGET ? prev : [...prev, 'photo'];
        return ['photo'];
      });
    } catch (err) {
      notify((err as Error).message);
    }
  }, [isMultiFxMode, photoImageRef, releaseVideoSource, setActiveEffects, setPhotoFileName, setPhotoVersion]);
  // Closing the page's camera when the app unmounts keeps the camera light from staying on.
  useEffect(() => () => { stopCameraSignals(); stopCamera(photoImageRef.current); setCurrentClip(null); }, [photoImageRef]);
  // Brings back the picture or video a look was saved with. A look without one leaves whatever is loaded alone. When looks change
  // quickly (a show, or a few taps) only the last one's clip is opened.
  const restoreSeq = useRef(0);
  const restoringLoad = useRef(-1);
  const restoreClip = useCallback(async (clip: ClipRef | undefined) => {
    const seq = ++restoreSeq.current;
    // An earlier look's clip that is still opening is dropped. A file the person is opening themselves is not.
    if (restoringLoad.current === loadSeq.current) loadSeq.current++;
    if (!clip || (currentClipId() === clip.id && photoImageRef.current)) return;
    const loadsBefore = loadSeq.current;
    const file = await loadClip(clip);
    if (!file || seq !== restoreSeq.current || loadsBefore !== loadSeq.current) return;
    loadPhotoFile(file, clip.id, false);
    restoringLoad.current = loadSeq.current;
  }, [loadPhotoFile, photoImageRef]);
  return { loadPhotoFile, restoreClip, handlePhotoFileChange, cameraFacing, startCameraSource, stopCameraSource };
}
