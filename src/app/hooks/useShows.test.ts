import { describe, it, expect, beforeEach } from 'vitest';
import { createShow, addSteps, removeStep, moveStep, setStepHold, deleteShow, renameShow, setShowOrder, getShows, getShow, stepHold, showSeconds, formatDuration, resetShowsForTest, sanitizeShows, STEP_HOLDS } from './useShows';

const look = (n: string) => ({ name: n, data: { gradientType: n } });

describe('shows', () => {
  beforeEach(() => resetShowsForTest([]));
  it('creates, renames and deletes a show', () => {
    const id = createShow('  Opening  ')!;
    expect(getShow(id)!.name).toBe('Opening');
    renameShow(id, 'Closing'); expect(getShow(id)!.name).toBe('Closing');
    renameShow(id, '   '); expect(getShow(id)!.name).toBe('Closing');
    deleteShow(id); expect(getShows()).toHaveLength(0);
  });
  it('keeps a full copy of each look, with its hold, and reorders and removes steps', () => {
    const id = createShow('A')!;
    expect(addSteps(id, [look('a'), look('b'), look('c')], 8)).toBe(3);
    const ids = getShow(id)!.steps.map(s => s.id);
    moveStep(id, ids[2], -1);
    expect(getShow(id)!.steps.map(s => s.name)).toEqual(['a', 'c', 'b']);
    moveStep(id, ids[0], -1);
    expect(getShow(id)!.steps.map(s => s.name)).toEqual(['a', 'c', 'b']);
    removeStep(id, ids[1]);
    expect(getShow(id)!.steps.map(s => s.name)).toEqual(['a', 'c']);
    setStepHold(id, ids[0], 30);
    expect(showSeconds(getShow(id)!)).toBe(38);
  });
  it('saves to storage, and reading back drops anything malformed', () => {
    const id = createShow('Keep')!; addSteps(id, [look('a')]); setShowOrder(id, 'shuffle');
    const back = sanitizeShows(JSON.parse(localStorage.getItem('wavShows')!));
    expect(back[0].order).toBe('shuffle');
    expect(back[0].steps[0].name).toBe('a');
    expect(sanitizeShows([{ id: 'x', steps: 'nope' }, null, 5, { id: 'y', name: 'ok', steps: [{ id: 's', name: 'n', data: null, hold: 5 }, { id: 't', name: 'n2', data: {}, hold: -3 }] }])).toEqual([
      { id: 'y', name: 'ok', order: 'order', timing: 'time', steps: [{ id: 't', name: 'n2', data: {}, builtin: false, hold: 1, bars: 8 }] },
    ]);
    expect(sanitizeShows('garbage')).toEqual([]);
  });
  it('steps the hold through the offered choices and stops at the ends', () => {
    expect(stepHold(15, 1)).toBe(30);
    expect(stepHold(15, -1)).toBe(8);
    expect(stepHold(4, -1)).toBe(4);
    expect(stepHold(120, 1)).toBe(120);
    expect(STEP_HOLDS.length % 2).toBe(0);
  });
  it('formats a length of time', () => {
    expect(formatDuration(45)).toBe('45s'); expect(formatDuration(120)).toBe('2m'); expect(formatDuration(95)).toBe('1m 35s');
  });
});

import { stepBars, STEP_BARS, setShowTiming, setStepBars, showLength, importShow } from './useShows';
describe('shows timed in bars', () => {
  beforeEach(() => resetShowsForTest([]));
  it('steps through the bar choices and stops at the ends', () => {
    expect(stepBars(8, 1)).toBe(16); expect(stepBars(8, -1)).toBe(4); expect(stepBars(1, -1)).toBe(1); expect(stepBars(32, 1)).toBe(32);
    expect(STEP_BARS.length % 2).toBe(0);
  });
  it('keeps the timing and each step\'s bars, and reports the length in the right unit', () => {
    const id = createShow('B')!; addSteps(id, [look('a'), look('b')]);
    expect(getShow(id)!.timing).toBe('time');
    setShowTiming(id, 'bars');
    const first = getShow(id)!.steps[0].id;
    setStepBars(id, first, 16);
    expect(showLength(getShow(id)!)).toBe('24 bars');
    setShowTiming(id, 'time');
    expect(showLength(getShow(id)!)).toBe('30s');
    expect(sanitizeShows(JSON.parse(localStorage.getItem('wavShows')!))[0].steps[0].bars).toBe(16);
  });
  it('imports a show with fresh ids and refuses an empty one', () => {
    expect(importShow({ name: 'x', steps: [] })).toBeNull();
    expect(importShow('nope')).toBeNull();
    const id = importShow({ name: 'In', order: 'shuffle', timing: 'bars', steps: [{ name: 'a', data: { g: 1 }, hold: 9, bars: 4 }] })!;
    const s = getShow(id)!;
    expect(s).toMatchObject({ name: 'In', order: 'shuffle', timing: 'bars' });
    expect(s.steps[0]).toMatchObject({ name: 'a', hold: 9, bars: 4 });
    expect(s.steps[0].id).not.toBe('i0');
  });
});
