import { describe, it, expect, beforeEach } from 'vitest';
import { getRecentLooks, leaveLook, RECENT_MAX, resetRecentForTest, sanitizeRecent } from './recentLooks';

const look = (n: string) => ({ gradientType: n, activeEffects: [], gradientColors: [] });
const url = 'data:image/jpeg,x';
const types = () => getRecentLooks().looks.map(l => l.data.gradientType).join();
const idOf = (n: string) => getRecentLooks().looks.find(l => l.data.gradientType === n)!.id;

describe('recent looks', () => {
  beforeEach(() => resetRecentForTest());
  it('lists what you left, newest first, twelve at most, and keeps it for next time', () => {
    for (let i = 0; i < 15; i++) leaveLook(look(`g${i}`), url);
    expect(getRecentLooks().looks).toHaveLength(RECENT_MAX);
    expect(types().startsWith('g14,g13')).toBe(true);
    expect(sanitizeRecent(JSON.parse(localStorage.getItem('wavRecentLooks')!))).toHaveLength(RECENT_MAX);
  });
  it('does not list the same look twice, or one that could not be pictured', () => {
    leaveLook(look('a'), url); leaveLook(look('b'), url); leaveLook(look('a'), url); leaveLook(look('c'), null);
    expect(types()).toBe('a,b');
  });
  it('stepping between recent looks leaves the row in order; shuffling from one moves it to the front', () => {
    for (const n of ['a', 'b', 'c']) leaveLook(look(n), url);
    leaveLook(look('now'), url, idOf('b'));
    expect(types()).toBe('now,c,b,a');
    expect(getRecentLooks().current).toBe(idOf('b'));
    leaveLook(look('b'), url, idOf('a'));
    expect(types()).toBe('now,c,b,a');
    leaveLook(look('a'), url);
    expect(types()).toBe('a,now,c,b');
    expect(getRecentLooks().current).toBeNull();
  });
  it('changing a look that was tapped back does not overwrite the original', () => {
    leaveLook(look('a'), url); leaveLook(look('b'), url, idOf('a'));
    leaveLook({ ...look('a'), activeEffects: ['bloom'] }, url);
    expect(types()).toBe('a,b,a');
  });
  it('never drops the look being opened when the row is full', () => {
    for (let i = 0; i < RECENT_MAX; i++) leaveLook(look(`g${i}`), url);
    const id = idOf('g0');
    leaveLook(look('now'), url, id);
    expect(getRecentLooks().looks.some(l => l.id === id)).toBe(true);
    expect(getRecentLooks().looks).toHaveLength(RECENT_MAX);
  });
  it('drops anything damaged when read back', () => {
    expect(sanitizeRecent('x')).toEqual([]);
    expect(sanitizeRecent([null, { id: 'a' }, { id: 'a', url: 'https://x', data: {} }, { id: 'a', url, data: [] }, { id: 'ok', url, data: {} }]).map(r => r.id)).toEqual(['ok']);
  });
});
