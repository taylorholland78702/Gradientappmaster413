import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MobileBar, type MobileBarProps } from './MobileBar';
import { MorePopout } from './MorePopout';
import { ExportPopout } from './ExportPopout';

const noop = () => {};
const bar = (over: Partial<MobileBarProps> = {}) => renderToStaticMarkup(createElement(MobileBar, {
  activeTab: null, openPopout: null, isAboutOpen: false, isAutoShuffleOn: false, isWavPressed: false, isMicActive: false,
  liveSubBassLevel: 0, liveBassLevel: 0, liveMidsLevel: 0, liveTrebleLevel: 0, audioEnergy: 0, ...over,
} as MobileBarProps));
const pressed = (html: string) => [...html.matchAll(/<button[^>]*aria-label="([^"]+)"[^>]*aria-pressed="true"/g)].map(m => m[1]);

const labels = (html: string) => [...html.matchAll(/<span class="text-\[9px\][^"]*">([^<]+)</g)].map(m => m[1]);

describe('MobileBar', () => {
  it('has the same places as desktop, with Shuffle in the middle', () => {
    const html = bar();
    expect(labels(html)).toEqual(['Presets', 'Look', 'Audio', 'Save']);
    expect([...html.matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map(m => m[1])).toEqual(['Presets tab', 'Look tab', 'Shuffle to a new look', 'Audio tab', 'Save or record']);
    expect(pressed(html)).toEqual([]);
  });
  it('highlights the open place, and Look for each of its parts', () => {
    for (const activeTab of ['look', 'gradients', 'color', 'effects', 'layers'] as const) expect(pressed(bar({ activeTab }))).toEqual(['Look tab']);
    expect(pressed(bar({ activeTab: 'presets' }))).toEqual(['Presets tab']);
    expect(pressed(bar({ openPopout: 'export' }))).toEqual(['Save or record']);
    expect(pressed(bar({ openPopout: 'more' }))).toEqual([]);
  });
  it('says when Auto Shuffle is on', () => {
    expect(bar({ isAutoShuffleOn: true })).toContain('Shuffle to a new look (Auto Shuffle is on)');
  });
  it('turns Save into Stop while recording, and shows encoding progress', () => {
    expect(bar({ isRecording: true })).toContain('aria-label="Stop recording"');
    expect(labels(bar({ isRecordingGif: true }))).toContain('Stop');
    const html = bar({ isEncoding: true, encodingProgress: 42 });
    expect(html).toContain('42%');
    expect(html).toContain('disabled');
  });
});

it('the wāv mark lists the four things that are not on the bar', () => {
  const html = renderToStaticMarkup(createElement(MorePopout, { pickRecentLook: () => {}, openAutoShuffle: noop, toggleFullscreen: noop, openGestures: noop, openAbout: noop, isAutoShuffleOn: true, autoShuffleIntervalSec: 10 }));
  expect([...html.matchAll(/font-semibold[^>]*>([^<]+)</g)].map(m => m[1])).toEqual(['Auto Shuffle', 'Fullscreen', 'Gestures', 'About wāv']);
});

it('a video or a GIF can be started from Save & share, on a phone and on desktop', () => {
  const html = (isMobile: boolean, startKind: 'video' | 'gif') => renderToStaticMarkup(createElement(ExportPopout, { startTab: 'video', startKind, isMobile, closePopover: noop, videoTarget: 'screen', videoSize: '4k', takeLength: 0, audioOffset: 0, fadeIn: 0, fadeOut: 0, copiedKey: null, getHandoffLook: () => ({ colors: [], stops: null, gradientType: 'angle', angle: 0 }), getAudioAnalyser: () => null } as unknown as Parameters<typeof ExportPopout>[0]));
  for (const isMobile of [true, false]) {
    expect(html(isMobile, 'video')).toContain('>Record video<');
    expect(html(isMobile, 'gif')).toContain('>Record GIF<');
  }
});
