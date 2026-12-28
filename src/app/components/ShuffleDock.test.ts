import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ShuffleDock } from './ShuffleDock';
import { HoldButton } from './HoldButton';
import { ControlRail, type ControlRailProps } from './ControlRail';
import { LOOK_PARTS, setHold } from '../utils/shuffleHolds';

const labels = (html: string) => [...html.matchAll(/<button[^>]*aria-label="([^"]+)"/g)].map(m => m[1]);
const dock = (over = {}) => renderToStaticMarkup(createElement(ShuffleDock, {
  handleWavClick: vi.fn(), undoLastChange: vi.fn(), undoDepth: 0, isAutoShuffleOn: false, isNewPresetPending: false, autoShuffleIntervalSec: 7,
  formatAutoShuffleInterval: (s: number) => `${s}s`, openAutoShufflePopover: vi.fn(), ...over,
}));
const rail = (over = {}) => renderToStaticMarkup(createElement(ControlRail, { activeTab: null, liveSubBassLevel: 0, ...over } as unknown as ControlRailProps));
afterEach(() => LOOK_PARTS.forEach(p => setHold(p.id, false)));

describe('Desktop has one Shuffle and one Save', () => {
  it('has Shuffle over the picture and not in the rail', () => {
    expect(labels(dock())).toEqual(['Undo', 'Shuffle to a new look', 'Auto Shuffle settings']);
    expect(labels(rail()).filter(l => /shuffle|gif|png|record/i.test(l))).toEqual(['Save or record']);
  });
  it('turns Save into Stop while recording, and shows encoding progress', () => {
    expect(labels(rail({ isRecording: true }))).toContain('Stop recording');
    expect(labels(rail({ isRecordingGif: true }))).toContain('Stop GIF recording');
    expect(rail({ isEncoding: true, encodingProgress: 42 })).toContain('42%');
  });
  it('shows how often Auto Shuffle runs, and cannot undo with nothing to undo', () => {
    expect(dock({ isAutoShuffleOn: true })).toContain('7s</button>');
    expect(dock({ undoDepth: -1 })).toMatch(/disabled=""[^>]*aria-label="Undo"/);
    expect(dock({ undoDepth: 0 })).not.toContain('disabled=""');
  });
});

describe('Locks', () => {
  it('Shuffle says what is locked', () => {
    setHold('colors', true);
    expect(labels(dock())).toContain('Shuffle, keeping Colors');
    expect(renderToStaticMarkup(createElement(HoldButton, { part: 'colors', className: '' }))).toContain('aria-pressed="true"');
  });
  it('the last open part cannot be locked', () => {
    for (const id of ['colors', 'gradient', 'speed'] as const) setHold(id, true);
    expect(renderToStaticMarkup(createElement(HoldButton, { part: 'effects', className: '' }))).toContain('disabled=""');
  });
});
