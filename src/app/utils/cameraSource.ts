// The camera as a picture source for the Photo effect. A playing <video> is drawn exactly like an image, so the effect needs no
// special case beyond reading the right size and mirroring a front camera like a mirror.
export type CameraFacing = 'user' | 'environment';

export const isCameraSupported = (): boolean =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function';

// The size to lay a source out at: a video reports its picture size separately from its element size.
export function sourceSize(src: { width: number; height: number; videoWidth?: number; videoHeight?: number }): { w: number; h: number } {
  const w = src.videoWidth || src.width;
  const h = src.videoHeight || src.height;
  return { w: w > 0 ? w : 1, h: h > 0 ? h : 1 };
}

export const isMirrored = (src: unknown): boolean => typeof HTMLVideoElement !== 'undefined' && src instanceof HTMLVideoElement && src.dataset.mirror === '1';

// Opens the camera and resolves with a playing video, or rejects with a short reason fit to show the person.
export async function startCamera(facing: CameraFacing): Promise<HTMLVideoElement> {
  if (!isCameraSupported()) throw new Error('This browser can\'t open a camera.');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (err) {
    const name = (err as { name?: string })?.name;
    throw new Error(name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in the browser\'s site settings to use this.' : name === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not be opened.');
  }
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  video.dataset.mirror = facing === 'user' ? '1' : '0';
  await video.play().catch(() => { /* autoplay can refuse; metadata still arrives */ });
  if (!video.videoWidth) await new Promise<void>(res => { video.onloadedmetadata = () => res(); setTimeout(res, 3000); });
  return video;
}

export function stopCamera(video: unknown): void {
  if (typeof HTMLVideoElement === 'undefined' || !(video instanceof HTMLVideoElement)) return;
  (video.srcObject as MediaStream | null)?.getTracks().forEach(t => t.stop());
  video.srcObject = null;
}
