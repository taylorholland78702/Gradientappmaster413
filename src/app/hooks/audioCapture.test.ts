import { describe, it, expect } from 'vitest';
import { RAW_AUDIO } from './useAudioReactivity';
import source from './useAudioReactivity.ts?raw';

describe('audio capture settings', () => {
  it('turns off echo cancellation, noise suppression and auto gain', () => {
    expect(RAW_AUDIO).toEqual({ echoCancellation: false, noiseSuppression: false, autoGainControl: false });
  });
  it('is used for both the microphone and shared-tab capture', () => {
    expect(source).toMatch(/getDisplayMedia\(\{ video: true, audio: RAW_AUDIO \}\)/);
    expect(source).toMatch(/\.\.\.RAW_AUDIO, deviceId: \{ exact: deviceId \}/);
    expect(source).not.toMatch(/audio: true \}/);
  });
});
