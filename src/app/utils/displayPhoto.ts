// The picture the Photo effect uses (an image, a clip, or the camera) lives only in the controller window. The live output window is
// a separate page, so the controller sends it small copies over a BroadcastChannel: a clip or camera as a stream of frames, a still
// once. Nothing is sent until an output window says hello, and it stops a few seconds after the last hello.
export const DISPLAY_PHOTO_KEY = 'wav-display-photo';
export const HELLO_EVERY_MS = 2000;
export const HELLO_TTL_MS = 5000;
export const FRAME_MAX_WIDTH = 960;
export const FRAME_FPS = 15;

export type PhotoMessage = { kind: 'hello' } | { kind: 'frame'; bitmap: ImageBitmap } | { kind: 'clear' };

// The size to send a source at: no wider than the cap, never enlarged, never zero.
export function frameSize(w: number, h: number, maxW = FRAME_MAX_WIDTH): { w: number; h: number } {
  if (!(w > 0) || !(h > 0)) return { w: 1, h: 1 };
  const s = Math.min(1, maxW / w);
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

export interface SendState { lastSend: number; sentVersion: number; sentClear: boolean }
// What the controller should do on this tick: send a frame, tell the output the picture is gone, or nothing.
export function planSend(p: { watched: boolean; hasSource: boolean; isLive: boolean; ready: boolean; now: number; version: number; s: SendState; fps?: number }): 'frame' | 'clear' | null {
  if (!p.watched) return null;
  if (!p.hasSource) return p.s.sentClear ? null : 'clear';
  if (!p.ready) return null;
  if (p.isLive) return p.now - p.s.lastSend >= 1000 / (p.fps ?? FRAME_FPS) ? 'frame' : null;
  return p.s.sentVersion !== p.version ? 'frame' : null;
}
