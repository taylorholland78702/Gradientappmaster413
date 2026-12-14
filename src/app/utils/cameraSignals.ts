import { useSyncExternalStore } from 'react';
import { findBlobs, trackBlobs, type Blob } from './blobTracker';

// The camera as a modulation source. While the camera is on, each frame is shrunk to a small grey picture and compared with the one
// before, which gives four signals, each 0 to 1, that any binding can listen to like a sound band, an LFO or a MIDI control:
//  - cam:motion  how much is moving (0 when still),
//  - cam:light   how bright the picture is,
//  - cam:x, cam:y  where the movement is, left to right and top to bottom (it holds where it last was, and drifts back to the middle).
// The picture is looked at on this device only; nothing is stored or sent.
export const CAMERA_BANDS = ['cam:motion', 'cam:light', 'cam:x', 'cam:y'] as const;
export type CameraBand = (typeof CAMERA_BANDS)[number];
export const isCameraBand = (band: string): band is CameraBand => (CAMERA_BANDS as readonly string[]).includes(band);
export const CAMERA_BAND_LABELS: Record<CameraBand, string> = { 'cam:motion': 'Camera motion', 'cam:light': 'Camera light', 'cam:x': 'Camera move X', 'cam:y': 'Camera move Y' };

const W = 32;
const H = 24;
export interface FrameSignals { motion: number; light: number; cx: number; cy: number; moved: boolean }

// Compares two grey pictures (one byte per pixel). Pure, so it can be tested without a camera.
export function analyzeFrames(prev: Uint8Array | null, cur: Uint8Array, w = W, h = H): FrameSignals {
  let sum = 0;
  let diffSum = 0;
  let wx = 0;
  let wy = 0;
  let wt = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      sum += cur[i];
      if (!prev) continue;
      const d = Math.abs(cur[i] - prev[i]);
      // Small differences are sensor noise, not movement.
      const m = d > 12 ? d : 0;
      diffSum += m;
      wx += m * x; wy += m * y; wt += m;
    }
  }
  const n = w * h;
  const motion = Math.min(1, (diffSum / n / 255) * 8);
  return { motion, light: sum / n / 255, cx: wt > 0 ? (wx / wt + 0.5) / w : 0.5, cy: wt > 0 ? (wy / wt + 0.5) / h : 0.5, moved: wt > n * 12 * 0.01 };
}

const values: Record<CameraBand, number> = { 'cam:motion': 0, 'cam:light': 0, 'cam:x': 0.5, 'cam:y': 0.5 };
export const getCameraValue = (band: string): number => (isCameraBand(band) ? values[band] : 0);
export const resetCameraValues = (): void => { values['cam:motion'] = 0; values['cam:light'] = 0; values['cam:x'] = 0.5; values['cam:y'] = 0.5; };

// The moving regions of the latest frame, for the Blobs and Tracer looks.
let blobs: Blob[] = [];
const blobIds = { n: 1 };
export const getBlobs = (): Blob[] => blobs;

let active = false;
const listeners = new Set<() => void>();
const setActive = (a: boolean) => { if (a !== active) { active = a; listeners.forEach(l => l()); } };
export const isCameraActive = (): boolean => active;
export function useCameraActive(): boolean {
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, isCameraActive, () => false);
}

let timer: number | undefined;
// Starts reading `video` about fifteen times a second. `mirrored` flips left and right so moving your hand to the right of the
// mirrored picture reads as moving right.
export function startCameraSignals(video: HTMLVideoElement, mirrored: boolean): void {
  stopCameraSignals();
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  let prev: Uint8Array | null = null;
  setActive(true);
  timer = window.setInterval(() => {
    if (!video.videoWidth) return;
    ctx.drawImage(video, 0, 0, W, H);
    const px = ctx.getImageData(0, 0, W, H).data;
    const cur = new Uint8Array(W * H);
    for (let i = 0; i < cur.length; i++) cur[i] = (px[i * 4] * 77 + px[i * 4 + 1] * 150 + px[i * 4 + 2] * 29) >> 8;
    const s = analyzeFrames(prev, cur);
    blobs = trackBlobs(blobs, prev ? findBlobs(prev, cur, W, H) : [], blobIds);
    prev = cur;
    // Quick to rise, slower to fall, so a wave reads as a swell and not a flicker.
    const a = s.motion > values['cam:motion'] ? 0.6 : 0.15;
    values['cam:motion'] += (s.motion - values['cam:motion']) * a;
    values['cam:light'] += (s.light - values['cam:light']) * 0.3;
    if (s.moved) {
      const x = mirrored ? 1 - s.cx : s.cx;
      values['cam:x'] += (x - values['cam:x']) * 0.4;
      values['cam:y'] += (s.cy - values['cam:y']) * 0.4;
    } else {
      values['cam:x'] += (0.5 - values['cam:x']) * 0.01;
      values['cam:y'] += (0.5 - values['cam:y']) * 0.01;
    }
  }, 66);
}
export function stopCameraSignals(): void {
  if (timer !== undefined) { window.clearInterval(timer); timer = undefined; }
  resetCameraValues();
  blobs = [];
  setActive(false);
}
