import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { usePresets } from './usePresets';
import { setClipBackendForTest, setCurrentClip } from '../utils/clipStore';
import * as notifyModule from '../utils/notify';

const base = () => ({ getCurrentState: () => ({}), applyPresetData: vi.fn(), uid: null });

describe('usePresets (local storage path)', () => {
  let notify: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { localStorage.clear(); notify = vi.spyOn(notifyModule, 'notify').mockImplementation(() => {}); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('loads stored presets and gives older ones an id', () => {
    localStorage.setItem('gradientPresets', JSON.stringify([{ name: 'Old', data: { zoom: 1 } }, { id: 'x', name: 'New', data: {} }]));
    const h = renderHook(usePresets, base());
    expect(h.current.savedPresets.map(p => p.name)).toEqual(['Old', 'New']);
    expect(h.current.savedPresets.every(p => !!p.id)).toBe(true);
    expect(h.current.savedPresets[1].id).toBe('x');
    h.unmount();
  });

  it('does not crash when local storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError'); });
    const h = renderHook(usePresets, base());
    expect(h.current.savedPresets).toEqual([]);
    h.unmount();
  });

  it('tells the user when the stored presets are corrupted, and keeps the data', () => {
    localStorage.setItem('gradientPresets', '{not json');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = renderHook(usePresets, base());
    expect(h.current.savedPresets).toEqual([]);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('gradientPresets')).toBe('{not json');
    h.unmount();
  });

  it('asks for a name instead of saving an empty one', async () => {
    const h = renderHook(usePresets, base());
    await h.act(async () => { await h.current.savePreset(); });
    expect(notify).toHaveBeenCalledWith('Please enter a preset name');
    expect(h.current.savedPresets).toEqual([]);
    h.unmount();
  });

  it('saves a named preset to local storage', async () => {
    const h = renderHook(usePresets, { ...base(), getCurrentState: () => ({ zoom: 2 }) });
    await h.act(async () => { await h.current.savePresetWithName('Mine'); });
    expect(h.current.savedPresets.map(p => p.name)).toEqual(['Mine']);
    expect(JSON.parse(localStorage.getItem('gradientPresets')!)[0].data.zoom).toBe(2);
    h.unmount();
  });

  it('a preset that cannot be applied shows a notice instead of crashing', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const p = { ...base(), applyPresetData: vi.fn(() => { throw new Error('bad'); }) };
    const h = renderHook(usePresets, p);
    h.act(() => h.current.loadPreset({ id: '1', name: 'Broken', data: {} } as never));
    expect(notify).toHaveBeenCalledTimes(1);
    h.unmount();
  });
});

describe('presets with a picture or video', () => {
  const files = new Map<string, { name: string; type: string; blob: Blob }>();
  const stub = { get: async (id: string) => files.get(id), has: async (id: string) => files.has(id), put: async (id: string, r: never) => { files.set(id, r); }, remove: async (id: string) => { files.delete(id); } };
  const withPhoto = (data: object = { activeEffects: ['photo'] }) => ({ getCurrentState: () => data, applyPresetData: vi.fn(), uid: null });
  const stored = () => JSON.parse(localStorage.getItem('gradientPresets')!) as { id: string; clip?: { id: string; name: string; kind: string } }[];
  const loadFile = (id: string, name = `${id}.webm`) => setCurrentClip({ id, file: new File(['x'], name, { type: 'video/webm' }) });
  let notify: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { localStorage.clear(); files.clear(); setClipBackendForTest(stub); setCurrentClip(null); notify = vi.spyOn(notifyModule, 'notify').mockImplementation(() => {}); vi.spyOn(window, 'confirm').mockReturnValue(true); });
  afterEach(() => { setClipBackendForTest(null); setCurrentClip(null); vi.restoreAllMocks(); });

  it('stores the file once and keeps it until the last preset using it is deleted', async () => {
    loadFile('c1');
    const h = renderHook(usePresets, withPhoto());
    await h.act(async () => { await h.current.savePresetWithName('A'); });
    await h.act(async () => { await h.current.savePresetWithName('B'); });
    expect(stored().map(p => p.clip)).toEqual([{ id: 'c1', name: 'c1.webm', kind: 'video' }, { id: 'c1', name: 'c1.webm', kind: 'video' }]);
    expect([...files.keys()]).toEqual(['c1']);
    const [a, b] = stored();
    await h.act(async () => { await h.current.deletePreset(a.id); });
    expect(files.has('c1')).toBe(true);
    await h.act(async () => { await h.current.deletePreset(b.id); });
    expect(files.has('c1')).toBe(false);
    h.unmount();
  });

  it('leaves out a file the look does not use, and the camera', async () => {
    loadFile('c1');
    const plain = renderHook(usePresets, withPhoto({ activeEffects: ['bloom'], gradientType: 'angle' }));
    await plain.act(async () => { await plain.current.savePresetWithName('Plain'); });
    plain.unmount();
    setCurrentClip('camera');
    const cam = renderHook(usePresets, withPhoto());
    await cam.act(async () => { await cam.current.savePresetWithName('Camera'); });
    expect(stored().some(p => 'clip' in p)).toBe(false);
    expect(files.size).toBe(0);
    cam.unmount();
  });

  it('updating swaps the file, and keeps the old one when nothing is loaded', async () => {
    loadFile('c1');
    const h = renderHook(usePresets, withPhoto());
    await h.act(async () => { await h.current.savePresetWithName('A'); });
    const { id } = stored()[0];
    setCurrentClip(null);
    await h.act(async () => { await h.current.updatePreset(id); });
    expect(stored()[0].clip?.id).toBe('c1');
    loadFile('c2');
    await h.act(async () => { await h.current.updatePreset(id); });
    expect(stored()[0].clip?.id).toBe('c2');
    expect([...files.keys()]).toEqual(['c2']);
    h.unmount();
  });

  it('still saves the look, and says so, when there is no room for the file', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    setClipBackendForTest({ ...stub, put: async () => { throw new DOMException('full', 'QuotaExceededError'); } });
    loadFile('c1');
    const h = renderHook(usePresets, withPhoto());
    await h.act(async () => { await h.current.savePresetWithName('A'); });
    expect(stored()).toHaveLength(1);
    expect(stored()[0].clip).toBeUndefined();
    expect(notify).toHaveBeenCalledTimes(1);
    h.unmount();
  });
});
