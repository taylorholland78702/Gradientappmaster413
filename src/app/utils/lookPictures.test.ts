import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { usePresets } from '../hooks/usePresets';
import { colorsOf, getPicture, removePicture, setPicture, takePicture } from './lookPictures';

describe('pictures of saved presets', () => {
  it('stands in with the colors of the look, and copes with a look that has none', () => {
    expect(colorsOf({ gradientColors: [{ r: 255, g: 0, b: 0 }, { r: 0, g: 0, b: 254.6 }] })).toBe('linear-gradient(90deg, rgb(255 0 0), rgb(0 0 255))');
    expect(colorsOf({ gradientColors: [{ r: 1, g: 2, b: 3 }] })).toBe('rgb(1 2 3)');
    for (const bad of [null, {}, { gradientColors: [] }, { gradientColors: [{ r: NaN, g: 0, b: 0 }] }]) expect(colorsOf(bad)).toBeUndefined();
  });
  it('takes nothing from an empty canvas', () => {
    expect(takePicture(null)).toBeNull();
    const c = document.createElement('canvas'); c.width = 0;
    expect(takePicture(c)).toBeNull();
  });
  it('is kept and forgotten by id', () => {
    setPicture('a', { url: 'data:image/jpeg,x', of: 's' });
    expect(getPicture('a')?.of).toBe('s');
    removePicture('a');
    expect(getPicture('a')).toBeUndefined();
  });
  it('is taken on save, replaced on update and removed on delete, and never becomes part of the preset', async () => {
    localStorage.clear(); vi.spyOn(window, 'confirm').mockReturnValue(true);
    let shot = 'data:image/jpeg,one', type = 'angle';
    const h = renderHook(usePresets, { getCurrentState: () => ({ gradientType: type }), applyPresetData: () => {}, takePicture: () => shot, uid: null } as never);
    await h.act(async () => { await h.current.savePresetWithName('A'); });
    const { id } = h.current.savedPresets[0];
    expect(getPicture(id)?.url).toBe(shot);
    const before = getPicture(id)!.of;
    shot = 'data:image/jpeg,two'; type = 'noise';
    await h.act(async () => { await h.current.updatePreset(id); });
    expect(getPicture(id)?.url).toBe(shot);
    expect(getPicture(id)!.of).not.toBe(before);
    expect(localStorage.getItem('gradientPresets')).not.toContain('data:image');
    await h.act(async () => { await h.current.deletePreset(id); });
    expect(getPicture(id)).toBeUndefined();
    h.unmount(); vi.restoreAllMocks();
  });
});
