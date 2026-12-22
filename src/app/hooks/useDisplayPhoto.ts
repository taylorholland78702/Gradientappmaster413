import { useEffect, useRef, type MutableRefObject } from 'react';
import { IS_DISPLAY_MODE, IS_STANDALONE_DISPLAY } from '../constants/displayMode';
import { DISPLAY_PHOTO_KEY, HELLO_EVERY_MS, HELLO_TTL_MS, frameSize, planSend, type PhotoMessage, type SendState } from '../utils/displayPhoto';
import { sourceSize, isMirrored } from '../utils/cameraSource';

// Carries the photo / clip / camera to the live output window (see utils/displayPhoto.ts). In the controller it sends; in the
// output window (?display=1 following a controller) it receives and puts the picture where the Photo effect looks for it.
export function useDisplayPhoto({ photoImageRef, photoVersion, setPhotoVersion }: {
  photoImageRef: MutableRefObject<CanvasImageSource | null>;
  photoVersion: number;
  setPhotoVersion: (update: (v: number) => number) => void;
}) {
  const versionRef = useRef(photoVersion); versionRef.current = photoVersion;
  const setVersionRef = useRef(setPhotoVersion); setVersionRef.current = setPhotoVersion;

  // Output window: say hello now and every couple of seconds, and take whatever picture arrives.
  useEffect(() => {
    if (!IS_DISPLAY_MODE || IS_STANDALONE_DISPLAY || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(DISPLAY_PHOTO_KEY);
    let had = false;
    ch.onmessage = (e: MessageEvent<PhotoMessage>) => {
      const m = e.data;
      if (m?.kind === 'frame' && m.bitmap) {
        const old = photoImageRef.current;
        photoImageRef.current = m.bitmap;
        if (old && typeof ImageBitmap !== 'undefined' && old instanceof ImageBitmap) old.close();
        if (!had) { had = true; setVersionRef.current(v => v + 1); }
      } else if (m?.kind === 'clear') {
        photoImageRef.current = null; had = false;
        setVersionRef.current(v => v + 1);
      }
    };
    const hello = () => ch.postMessage({ kind: 'hello' } satisfies PhotoMessage);
    hello();
    const t = setInterval(hello, HELLO_EVERY_MS);
    return () => { clearInterval(t); ch.close(); };
  }, [photoImageRef]);

  // Controller: while an output window is listening, send the picture (a still once, a clip or camera at ~15 fps).
  useEffect(() => {
    if (IS_DISPLAY_MODE || typeof BroadcastChannel === 'undefined' || typeof createImageBitmap === 'undefined') return;
    const ch = new BroadcastChannel(DISPLAY_PHOTO_KEY);
    const state: SendState = { lastSend: 0, sentVersion: -1, sentClear: false };
    let lastHello = -Infinity;
    let busy = false;
    const scratch = document.createElement('canvas');
    ch.onmessage = (e: MessageEvent<PhotoMessage>) => {
      if (e.data?.kind !== 'hello') return;
      const now = performance.now();
      // A window that has just opened (or woke up) needs the still again.
      if (now - lastHello > HELLO_TTL_MS) { state.sentVersion = -1; state.sentClear = false; }
      lastHello = now;
    };
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (busy) return;
      const now = performance.now();
      const src = photoImageRef.current;
      const isVideo = typeof HTMLVideoElement !== 'undefined' && src instanceof HTMLVideoElement;
      const sz = src ? sourceSize(src as { width: number; height: number; videoWidth?: number; videoHeight?: number }) : { w: 1, h: 1 };
      const plan = planSend({
        watched: now - lastHello < HELLO_TTL_MS, hasSource: !!src, isLive: isVideo,
        ready: !src || !isVideo || (src as HTMLVideoElement).readyState >= 2, now, version: versionRef.current, s: state,
      });
      if (plan === 'clear') { ch.postMessage({ kind: 'clear' } satisfies PhotoMessage); state.sentClear = true; state.sentVersion = -1; return; }
      if (plan !== 'frame' || !src) return;
      busy = true;
      const f = frameSize(sz.w, sz.h);
      scratch.width = f.w; scratch.height = f.h;
      const ctx = scratch.getContext('2d');
      if (!ctx) { busy = false; return; }
      ctx.save();
      // A front camera is shown like a mirror in the controller; do the same here, since the copy is a plain picture.
      if (isMirrored(src)) { ctx.translate(f.w, 0); ctx.scale(-1, 1); }
      try { ctx.drawImage(src, 0, 0, f.w, f.h); } catch { ctx.restore(); busy = false; return; }
      ctx.restore();
      state.lastSend = now; state.sentVersion = versionRef.current; state.sentClear = false;
      createImageBitmap(scratch).then(bitmap => { ch.postMessage({ kind: 'frame', bitmap } satisfies PhotoMessage); bitmap.close(); }).catch(() => { /* a frame lost is fine */ }).finally(() => { busy = false; });
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ch.close(); };
  }, [photoImageRef]);
}
