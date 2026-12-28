import { afterEach, describe, expect, it, vi } from 'vitest';
import { DISPLAY_SYNC_KEY } from '../constants/displayMode';
import { shareStorage } from './pluginStore';

const set = Storage.prototype.setItem, remove = Storage.prototype.removeItem;
afterEach(() => { Storage.prototype.setItem = set; Storage.prototype.removeItem = remove; localStorage.clear(); vi.useRealTimers(); });

describe('shareStorage', () => {
  it('starts with what was kept, and hands over the last value of each change', () => {
    vi.useFakeTimers();
    const send = vi.fn();
    shareStorage(localStorage, JSON.stringify({ a: '1', bad: 5 }), send);
    expect(localStorage.getItem('a')).toBe('1');
    expect(localStorage.getItem('bad')).toBeNull();
    localStorage.setItem('a', '2'); localStorage.setItem('a', '3'); localStorage.setItem('b', 'x'); localStorage.removeItem('b');
    localStorage.setItem(DISPLAY_SYNC_KEY, 'z'); sessionStorage.setItem('c', '1');
    vi.runAllTimers();
    expect(send.mock.calls).toEqual([['a', '3'], ['b', null]]);
  });
  it('leaves the storage alone when the kept file cannot be read', () => {
    localStorage.setItem('a', '1');
    shareStorage(localStorage, '{oops', () => {});
    expect(localStorage.getItem('a')).toBe('1');
  });
});
