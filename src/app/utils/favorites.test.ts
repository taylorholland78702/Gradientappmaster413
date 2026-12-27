import { describe, expect, it } from 'vitest';
import { readFavorites, toggled } from './favorites';

describe('favorites', () => {
  it('puts a new one first and takes an old one out', () => {
    expect(toggled(['a'], 'b')).toEqual(['b', 'a']);
    expect(toggled(['b', 'a'], 'a')).toEqual(['b']);
  });
  it('reads what was saved, dropping repeats and anything damaged', () => {
    expect(readFavorites('["a","b","a",3,null]')).toEqual(['a', 'b']);
    expect(readFavorites('{"a":1}')).toEqual([]);
    expect(readFavorites('not json')).toEqual([]);
    expect(readFavorites(null)).toEqual([]);
  });
});
