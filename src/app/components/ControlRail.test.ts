import { afterEach, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HoldButton } from './HoldButton';
import { ControlRail, type ControlRailProps } from './ControlRail';
import { LOOK_PARTS, setHold } from '../utils/shuffleHolds';

const labels = (html: string) => [...html.matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map(m => m[1]);
const rail = (over = {}) => renderToStaticMarkup(createElement(ControlRail, {
  activeTab: null, liveSubBassLevel: 0, undoDepth: 0, autoShuffleIntervalSec: 7, formatAutoShuffleInterval: (s: number) => `${s}s`, ...over,
} as unknown as ControlRailProps));
afterEach(() => LOOK_PARTS.forEach(p => setHold(p.id, false)));

describe('Desktop has one Shuffle and one Save', () => {
  it('has everything in the rail, Shuffle first and Save after the panels', () => {
    expect(labels(rail()).slice(1)).toEqual(['Shuffle to a new look', 'Auto Shuffle settings', 'Undo', 'Presets tab', 'Look tab', 'Audio tab', 'Save or record', 'Fullscreen']);
  });
  it('turns Save into Stop while recording, and shows encoding progress', () => {
    expect(labels(rail({ isRecording: true }))).toContain('Stop recording');
    expect(labels(rail({ isRecordingGif: true }))).toContain('Stop GIF recording');
    expect(rail({ isEncoding: true, encodingProgress: 42 })).toContain('42%');
  });
  it('shows how often Auto Shuffle runs, and cannot undo with nothing to undo', () => {
    expect(rail({ isAutoShuffleOn: true })).toContain('>7s</span>');
    expect(rail({ undoDepth: -1 })).toMatch(/disabled=""[^>]*aria-label="Undo"/);
    expect(rail({ undoDepth: 0 })).not.toContain('disabled=""');
  });
});

describe('Locks', () => {
  it('Shuffle says what is locked', () => {
    setHold('colors', true);
    expect(labels(rail())).toContain('Shuffle, keeping Colors');
    expect(renderToStaticMarkup(createElement(HoldButton, { part: 'colors', className: '' }))).toContain('aria-pressed="true"');
  });
  it('the last open part cannot be locked', () => {
    for (const id of ['colors', 'gradient', 'speed'] as const) setHold(id, true);
    expect(renderToStaticMarkup(createElement(HoldButton, { part: 'effects', className: '' }))).toContain('disabled=""');
  });
});
