import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { asClipRef, keepCurrentClip, loadClip, lookUsesPicture, MAX_CLIP_BYTES, releaseClip, setClipBackendForTest, setCurrentClip } from './clipStore';
import { addSteps, createShow, deleteShow, getShow, removeStep, resetShowsForTest, sanitizeShows } from '../hooks/useShows';
import { showPayload } from './showShare';
import * as notifyModule from './notify';

const ref = { id: 'c1', name: 'a.webm', kind: 'video' as const };
describe('clip store', () => {
  const files = new Map<string, { name: string; type: string; blob: Blob }>();
  let notify: ReturnType<typeof vi.spyOn>;
  const flush = () => new Promise(r => setTimeout(r, 0));
  beforeEach(() => {
    localStorage.clear(); resetShowsForTest([]); setCurrentClip(null);
    files.clear(); files.set('c1', { name: 'a.webm', type: 'video/webm', blob: new Blob(['x']) });
    setClipBackendForTest({ get: async id => files.get(id), has: async id => files.has(id), put: async (id, r) => { files.set(id, r); }, remove: async id => { files.delete(id); } });
    notify = vi.spyOn(notifyModule, 'notify').mockImplementation(() => {});
  });
  afterEach(() => { setClipBackendForTest(null); setCurrentClip(null); vi.restoreAllMocks(); });

  it('reads a reference and drops anything else', () => {
    expect(asClipRef(ref)).toEqual(ref);
    expect(asClipRef({ id: 'x' })).toEqual({ id: 'x', name: 'clip', kind: 'video' });
    for (const bad of [null, undefined, 'c1', {}, { id: 5 }, { id: '' }]) expect(asClipRef(bad)).toBeUndefined();
  });
  it('knows which looks show the picture', () => {
    const g = ['contentdrum'];
    expect(lookUsesPicture({ activeEffects: ['bloom', 'photo'] }, g)).toBe(true);
    expect(lookUsesPicture({ activeEffects: [], gradientType: 'contentdrum' }, g)).toBe(true);
    expect(lookUsesPicture({ activeEffects: ['bloom'], gradientType: 'angle' }, g)).toBe(false);
    expect(lookUsesPicture(null, g)).toBe(false);
  });
  it('gives the file back, and says once when it is not here', async () => {
    const f = await loadClip(ref);
    expect([f!.name, f!.type]).toEqual(['a.webm', 'video/webm']);
    const gone = { ...ref, id: 'elsewhere' };
    expect(await loadClip(gone)).toBeNull(); expect(await loadClip(gone)).toBeNull();
    expect(notify).toHaveBeenCalledTimes(1);
  });
  it('does not keep a file that is too big', async () => {
    const file = new File(['x'], 'big.mp4', { type: 'video/mp4' });
    Object.defineProperty(file, 'size', { value: MAX_CLIP_BYTES + 1 });
    setCurrentClip({ id: 'big', file });
    expect(await keepCurrentClip()).toBeUndefined();
    expect(files.has('big')).toBe(false);
    expect(notify).toHaveBeenCalledTimes(1);
  });
  it('a show step holds on to its clip after the preset is gone, until the step goes too', async () => {
    const id = createShow('S')!;
    addSteps(id, [{ name: 'one', data: { gradientType: 'a' }, clip: ref }, { name: 'two', data: { gradientType: 'b' }, clip: ref }]);
    expect(sanitizeShows(JSON.parse(localStorage.getItem('wavShows')!))[0].steps[0].clip).toEqual(ref);
    await releaseClip(ref); expect(files.has('c1')).toBe(true);
    removeStep(id, getShow(id)!.steps[0].id); await flush(); expect(files.has('c1')).toBe(true);
    deleteShow(id); await flush(); expect(files.has('c1')).toBe(false);
  });
  it('a shared show does not mention the clip', () => {
    const id = createShow('S')!; addSteps(id, [{ name: 'one', data: { gradientType: 'a' }, clip: ref }]);
    expect(JSON.stringify(showPayload(getShow(id)!))).not.toContain('c1');
  });
});
