import { describe, it, expect } from 'vitest';
import { nextIndex, folderItems, PLAYLIST_HOLDS, PLAYLIST_ORDERS } from './usePlaylist';

describe('playlist', () => {
  it('goes through a folder in order and wraps', () => {
    expect(nextIndex(3, -1, 'order')).toBe(0);
    expect(nextIndex(3, 0, 'order')).toBe(1);
    expect(nextIndex(3, 2, 'order')).toBe(0);
  });
  it('never repeats the same look when shuffling', () => {
    for (let cur = 0; cur < 4; cur++) for (const r of [0, 0.3, 0.6, 0.99]) expect(nextIndex(4, cur, 'shuffle', () => r)).not.toBe(cur);
  });
  it('stays in range', () => { for (const r of [0, 0.5, 0.9999]) { const n = nextIndex(5, 2, 'shuffle', () => r); expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThan(5); } });
  it('lists a folder the way the Presets panel does, with unfiled looks under Uncategorized', () => {
    const p = [{ name: 'b', folder: 'X' }, { name: 'a', folder: 'X' }, { name: 'c' }, { name: 'd', folder: 'Y' }];
    expect(folderItems(p, 'X').map(i => i.name)).toEqual(['a', 'b']);
    expect(folderItems(p, 'Uncategorized').map(i => i.name)).toEqual(['c']);
  });
  it('offers an even number of holds and orders', () => { expect(PLAYLIST_HOLDS.length % 2).toBe(0); expect(PLAYLIST_ORDERS.length % 2).toBe(0); });
});

import { barsDue, BAR_POLL_MS } from './usePlaylist';
describe('bar-timed steps', () => {
  it('is due once the bar count has moved on by the step length', () => {
    expect(barsDue(10, 13.9, 4)).toBe(false);
    expect(barsDue(10, 14, 4)).toBe(true);
    expect(barsDue(10.5, 18.5, 8)).toBe(true);
  });
  it('polls often enough to land close to the downbeat', () => { expect(BAR_POLL_MS).toBeLessThanOrEqual(100); });
});
