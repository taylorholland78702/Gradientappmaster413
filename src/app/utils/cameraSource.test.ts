import { describe, it, expect } from 'vitest';
import { sourceSize, isMirrored } from './cameraSource';

describe('camera source', () => {
  it('uses the picture size of a video and the plain size of an image', () => {
    expect(sourceSize({ width: 0, height: 0, videoWidth: 1280, videoHeight: 720 })).toEqual({ w: 1280, h: 720 });
    expect(sourceSize({ width: 800, height: 600 })).toEqual({ w: 800, h: 600 });
  });
  it('never returns a zero size, so the aspect ratio stays finite', () => {
    expect(sourceSize({ width: 0, height: 0 })).toEqual({ w: 1, h: 1 });
  });
  it('only mirrors a front-camera video', () => {
    expect(isMirrored({})).toBe(false);
    expect(isMirrored(null)).toBe(false);
  });
});
