import { expect, it } from 'vitest';
import { TAB_AUDIO_ID } from '../constants/audioInput';
import { sourceNow, sourceOptions } from './AudioSource';

it('offers an even number of sources everywhere', () => {
  const ids = (tab: boolean, plugin: boolean) => sourceOptions(tab, plugin).map(o => o.id);
  expect(ids(true, false)).toEqual(['off', 'mic', 'song', 'tab']);
  expect(ids(false, false)).toEqual(['mic', 'song']);
  expect(ids(true, true)).toEqual(['mic', 'song']);
  expect(sourceOptions(true, true)[0].label).toBe('Track');
});

it('knows which one is on', () => {
  const now = (isMicActive: boolean, isTrackOn: boolean, deviceId = 'default') => sourceNow({ isMicActive, isTrackOn, deviceId });
  expect(now(false, false)).toBe('off');
  expect(now(true, false)).toBe('mic');
  expect(now(true, false, TAB_AUDIO_ID)).toBe('tab');
  expect(now(false, true, TAB_AUDIO_ID)).toBe('song');
});
