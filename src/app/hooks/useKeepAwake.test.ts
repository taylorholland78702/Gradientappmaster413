import { describe, it, expect, beforeEach } from 'vitest';
import { getKeepAwake, setKeepAwake, canKeepAwake } from './useKeepAwake';

describe('keep screen awake setting', () => {
  beforeEach(() => setKeepAwake(false));
  it('starts off and remembers the choice on this device', () => {
    expect(getKeepAwake()).toBe(false);
    setKeepAwake(true);
    expect(getKeepAwake()).toBe(true);
    expect(localStorage.getItem('wavKeepAwake')).toBe('1');
    setKeepAwake(false);
    expect(localStorage.getItem('wavKeepAwake')).toBe('0');
  });
  it('reports no support when the browser has no wake lock', () => {
    expect(canKeepAwake()).toBe(false);
  });
});
