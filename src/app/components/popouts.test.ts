import { describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExportPopout } from './ExportPopout';
import { AutoShufflePopout } from './AutoShufflePopout';
import { DeviceSettings } from './DeviceSettings';
import { LOOK_PARTS } from '../utils/shuffleHolds';

const noop = () => {};

const exportProps = (over: Partial<Parameters<typeof ExportPopout>[0]> = {}) => ({
  isMobile: false,
  closePopover: noop,
  copiedKey: null, copyText: noop, currentPlayerUrl: () => 'http://x/?display=1',
  saveWallpaper: noop,
  videoSize: '4k' as const, setVideoSize: noop,
  videoTarget: 'screen' as const, setVideoTarget: noop, takeLength: 0 as const, setTakeLength: noop, audioOffset: 0, setAudioOffset: noop, fadeIn: 0, setFadeIn: noop, fadeOut: 0, setFadeOut: noop, startTrackTake: async () => {}, hasTrackFile: false, audioHasSource: false, getAudioAnalyser: () => null, recordVideo: noop, toggleGifRecording: noop,
  getHandoffLook: () => ({ colors: [{ r: 255, g: 0, b: 0 }, { r: 0, g: 0, b: 255 }], stops: null, gradientType: 'angle', angle: 90 }),
  ...over,
});

// Pulls the button labels out of the group with the given aria-label.
const groupLabels = (html: string, label: string) => {
  const start = html.indexOf(`aria-label="${label}"`);
  expect(start).toBeGreaterThan(-1);
  const end = html.indexOf('</div>', start);
  return [...html.slice(start, end).matchAll(/>([^<>]+)<\/button>/g)].map(m => m[1]);
};

describe('ExportPopout', () => {
  const render = (over: Partial<Parameters<typeof ExportPopout>[0]> = {}) => renderToStaticMarkup(createElement(ExportPopout, exportProps(over)));
  const image = render({ startTab: 'image' });
  const video = render({ startTab: 'video' });
  const gif = render({ startTab: 'video', startKind: 'gif' });
  const share = render({ startTab: 'share' });
  const all = [image, video, gif, share].join('');

  it('has three tabs, each with exactly one main button and only its own options', () => {
    for (const [html, main] of [[image, 'Save PNG'], [video, 'Record video'], [gif, 'Record GIF'], [share, 'Copy embed code']]) {
      expect(groupLabels(html, 'What to save')).toEqual(['Image', 'Video', 'Share']);
      expect([...html.matchAll(/<button[^>]*w-full[^>]*>([^<]+)<\/button>/g)].map(m => m[1])).toEqual([main]);
    }
    expect(video).not.toContain('GIF loop');
    for (const label of ['Record shape', 'Stop after', 'Audio sync']) expect(gif).not.toContain(label);
    expect(image).not.toContain('Record shape');
  });

  it('says what the main button will do while something is recording or being written out', () => {
    expect(render({ startTab: 'video', isRecording: true })).toContain('>Stop recording<');
    expect(render({ startTab: 'video', startKind: 'gif', isRecordingGif: true })).toContain('>Stop GIF<');
    expect(render({ startTab: 'video', isEncoding: true })).toMatch(/disabled=""[^>]*>Finishing video/);
    expect(render({ startTab: 'video', startKind: 'gif', isFinalizingGif: true })).toMatch(/disabled=""[^>]*>Finishing GIF/);
  });

  it('has a Design handoff row with CSS, tokens, SVG and Lottie', () => {
    expect(share).toContain('Design handoff');
    for (const l of ['Copy CSS', 'Copy tokens', 'Save SVG', 'Save Lottie']) expect(share).toContain(l);
  });

  it('offers Record shape (screen, square, 4:5, 9:16) and a Stop after length on every device, with the chosen ones pressed', () => {
    for (const isMobile of [false, true]) {
      const html = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video', isMobile, videoTarget: 'ig-portrait', takeLength: 30 })));
      expect(groupLabels(html, 'Record shape')).toEqual(['Screen', 'Square', '4:5', '9:16']);
      expect(groupLabels(html, 'Stop after')).toEqual(['Manual', '15s', '30s', '60s', '90s']);
      expect(html).toContain('1080 × 1350');
      expect(html).toContain('About 46 MB');
    }
  });

  it('offers Track to video (with fades) only when a track is loaded', () => {
    const without = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video' })));
    expect(without).not.toContain('Record whole track');
    const withFile = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video', hasTrackFile: true })));
    expect(withFile).toContain('Record whole track');
    expect(groupLabels(withFile, 'Intro fade')).toEqual(['In: none', 'In 1s', 'In 2s', 'In 3s']);
    expect(groupLabels(withFile, 'Outro fade')).toEqual(['Out: none', 'Out 1s', 'Out 2s', 'Out 3s']);
  });

  it('shows a sound meter and warns when there is no source', () => {
    const none = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video', audioHasSource: false })));
    expect(none).toContain('aria-label="Sound level"');
    expect(none).toContain('No sound source');
  });

  it('hides the 4K / 8K choice once an Instagram shape is picked, since that size is fixed', () => {
    const html = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video', videoTarget: 'ig-square' })));
    expect(html).not.toContain('aria-label="Video size"');
    expect(html).toContain('1080 × 1080');
  });

  it('has one Save PNG button and the embed choices', () => {
    expect(image).toContain('Save PNG');
    expect(all).not.toContain('Export size');
    expect(all).not.toContain('Export aspect');
    expect(all).not.toContain('Save as wallpaper');
    expect(groupLabels(share, 'Embed as')).toEqual(['Wide', 'Square', 'Tall', 'Background']);
    expect(image).not.toContain('recording');
    expect(all).not.toContain('Copy palette');
  });

  it('shows the key hint only on desktop', () => {
    expect(image).toContain('The S key saves it too');
    const mobile = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'image', isMobile: true })));
    expect(mobile).not.toContain('The S key saves it too');
  });

  it('has no separate looping-clip or MP4 controls; the loop setting is the length of the Record GIF button\'s clip', () => {
    for (const word of ['Looping clip', 'Record loop', 'Loop length', 'Loop format', 'MP4']) expect(all).not.toContain(word);
    expect(groupLabels(gif, 'GIF loop')).toEqual(['Manual', '3s', '5s', '8s']);
  });

  it('offers a live output window on desktop only', () => {
    expect(share).toContain('Open window');
    expect(renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'share', isMobile: true })))).not.toContain('Live output');
  });

  it('offers a 4K / 8K video size on desktop only, with the chosen one pressed', () => {
    expect(groupLabels(video, 'Video size')).toEqual(['4K', '8K']);
    expect(video).toMatch(/aria-pressed="true"[^>]*title="Up to 4K, with a high bitrate"/);
    const eight = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video', videoSize: '8k' })));
    expect(eight).toMatch(/aria-pressed="true"[^>]*title="Needs a computer that can encode 8K/);
    const mobile = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'video', isMobile: true })));
    expect(mobile).not.toContain('Video size');
  });

  it('shows Copied on the embed button that was just copied', () => {
    const h = renderToStaticMarkup(createElement(ExportPopout, exportProps({ startTab: 'share', copiedKey: 'embed-wide' })));
    expect(h).toContain('>Copied<');
  });
});

describe('AutoShufflePopout', () => {
  const base = {
    isAutoShuffleOn: false, setIsAutoShuffleOn: vi.fn(),
    autoShuffleIntervalSec: 7, setAutoShuffleIntervalSec: vi.fn(),
    autoShuffleScope: 'all' as const, setAutoShuffleScope: vi.fn(),
  };

  it('lists the scopes, with the interval in seconds and no preset buttons', () => {
    const html = renderToStaticMarkup(createElement(AutoShufflePopout, base));
    expect(groupLabels(html, 'What Auto Shuffle changes')).toEqual(['All', 'Gradient', 'Effects', 'Colors']);
    expect(html).not.toContain('Auto Shuffle interval presets');
    expect(html).toMatch(/aria-label="Auto Shuffle interval in seconds"[^>]*\/?>\s*<span[^>]*>sec</);
  });

  it('reflects on/off state and the chosen scope', () => {
    const on = renderToStaticMarkup(createElement(AutoShufflePopout, { ...base, isAutoShuffleOn: true, autoShuffleScope: 'colors' }));
    expect(on).toContain('Turn off Auto Shuffle');
    expect(on).toMatch(/aria-pressed="true"[^>]*title="Only roll a new palette"/);
    const off = renderToStaticMarkup(createElement(AutoShufflePopout, base));
    expect(off).toContain('Turn on Auto Shuffle');
  });
});

describe('Auto Shuffle: what stays', () => {
  it('has the parts to keep while shuffling', () => {
    const html = renderToStaticMarkup(createElement(AutoShufflePopout, {
      isAutoShuffleOn: false, setIsAutoShuffleOn: vi.fn(), autoShuffleIntervalSec: 7, setAutoShuffleIntervalSec: vi.fn(), autoShuffleScope: 'all', setAutoShuffleScope: vi.fn(),
    }));
    expect(groupLabels(html, 'Keep while shuffling')).toEqual(LOOK_PARTS.map(p => p.label));
  });
});

describe('DeviceSettings', () => {
  it('keeps the flash switch, which used to be under Intensity', () => {
    const html = renderToStaticMarkup(createElement(DeviceSettings, { reduceFlash: true, setReduceFlash: vi.fn() }));
    expect(html).toMatch(/aria-label="Reduce flashing"/);
    expect(html).toMatch(/aria-label="Smooth mode"/);
  });
});
