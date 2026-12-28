import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CaptureButton, MobileBar, type MobileBarProps } from './MobileBar';
import { MorePopout } from './MorePopout';
import { ExportPopout } from './ExportPopout';

const noop = () => {};
const bar = (over: Partial<MobileBarProps> = {}) => renderToStaticMarkup(createElement(MobileBar, {
  activeTab: null, openPopout: null, isAboutOpen: false, isAutoShuffleOn: false, isWavPressed: false, isMicActive: false,
  liveSubBassLevel: 0, liveBassLevel: 0, liveMidsLevel: 0, liveTrebleLevel: 0, audioEnergy: 0, ...over,
} as MobileBarProps));
const pressed = (html: string) => [...html.matchAll(/<button[^>]*aria-label="([^"]+)"[^>]*aria-pressed="true"/g)].map(m => m[1]);

describe('MobileBar', () => {
  it('is six labelled buttons', () => {
    const html = bar();
    expect([...html.matchAll(/<span class="text-\[9px\][^"]*">([^<]+)</g)].map(m => m[1])).toEqual(['Shuffle', 'Gradient', 'Effects', 'Color', 'Audio', 'More']);
    expect(pressed(html)).toEqual([]);
  });
  it('highlights the open tab, and More for everything behind it', () => {
    expect(pressed(bar({ activeTab: 'effects' }))).toEqual(['Effects tab']);
    for (const over of [{ activeTab: 'presets' }, { isAboutOpen: true }, { openPopout: 'more' }, { openPopout: 'intensity' }, { openPopout: 'refine' }, { openPopout: 'autoShuffle' }, { openPopout: 'gestures' }] as Partial<MobileBarProps>[]) expect(pressed(bar(over))).toEqual(['More']);
    expect(pressed(bar({ openPopout: 'export' }))).toEqual([]);
  });
  it('says when Auto Shuffle is on', () => {
    expect(bar({ isAutoShuffleOn: true })).toContain('More (Auto Shuffle is on)');
  });
});

describe('CaptureButton', () => {
  const props = { isRecording: false, isEncoding: false, encodingProgress: 0, isRecordingGif: false, isFinalizingGif: false };
  const press = (over: Partial<typeof props>) => {
    const recordVideo = vi.fn(), toggleGifRecording = vi.fn(), openExportPopover = vi.fn();
    const el = CaptureButton({ ...props, ...over, recordVideo, toggleGifRecording, openExportPopover });
    el.props.onClick({ currentTarget: null });
    return [recordVideo, toggleGifRecording, openExportPopover].map(f => f.mock.calls.length);
  };
  it('opens Save & share, or stops whatever is recording', () => {
    expect(press({})).toEqual([0, 0, 1]);
    expect(press({ isRecording: true })).toEqual([1, 0, 0]);
    expect(press({ isRecordingGif: true })).toEqual([0, 1, 0]);
  });
  it('shows encoding progress and cannot be pressed meanwhile', () => {
    const html = renderToStaticMarkup(createElement(CaptureButton, { ...props, isEncoding: true, encodingProgress: 42, recordVideo: noop, toggleGifRecording: noop, openExportPopover: noop }));
    expect(html).toContain('42%');
    expect(html).toContain('disabled');
  });
});

it('More lists the ten things that are not on the bar', () => {
  const html = renderToStaticMarkup(createElement(MorePopout, { pickRecentLook: () => {}, openBrowse: () => {}, openLayers: () => {}, openTimeline: () => {}, openPresets: noop, openIntensity: noop, openRefine: noop, openAutoShuffle: noop, toggleFullscreen: noop, openGestures: noop, openAbout: noop, shuffleIntensity: 0.5, isAutoShuffleOn: true, autoShuffleIntervalSec: 10 }));
  expect([...html.matchAll(/font-semibold[^>]*>([^<]+)</g)].map(m => m[1])).toEqual(['Browse', 'Song timeline', 'Layers', 'Presets', 'Refine', 'Intensity', 'Auto Shuffle', 'Fullscreen', 'Gestures', 'About wāv']);
});

it('a video or a GIF can be started from Save & share, on a phone and on desktop', () => {
  const html = (isMobile: boolean, startKind: 'video' | 'gif') => renderToStaticMarkup(createElement(ExportPopout, { startTab: 'video', startKind, isMobile, closePopover: noop, videoTarget: 'screen', videoSize: '4k', takeLength: 0, audioOffset: 0, fadeIn: 0, fadeOut: 0, copiedKey: null, getHandoffLook: () => ({ colors: [], stops: null, gradientType: 'angle', angle: 0 }), getAudioAnalyser: () => null } as unknown as Parameters<typeof ExportPopout>[0]));
  for (const isMobile of [true, false]) {
    expect(html(isMobile, 'video')).toContain('>Record video<');
    expect(html(isMobile, 'gif')).toContain('>Record GIF<');
  }
});
