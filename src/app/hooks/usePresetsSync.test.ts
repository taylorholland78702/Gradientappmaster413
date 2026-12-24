import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { ANON, mergePresets, readSync, type SyncState } from '../utils/presetSync';
import { usePresets } from './usePresets';

// A small stand-in for the cloud: one folder of presets per user. `online` false means nothing ever answers.
const cloud = vi.hoisted(() => ({
  user: null as { uid: string; isAnonymous: boolean } | null,
  docs: new Map<string, Record<string, unknown>>(),
  online: true,
  gate: null as Promise<void> | null,
}));
const answer = <T,>(f: () => T) => (cloud.online ? Promise.resolve().then(f) : new Promise<T>(() => {}));
vi.mock('../../firebase', () => ({ getFirebase: async () => ({ db: {}, auth: { get currentUser() { return cloud.user; } } }) }));
vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...path: string[]) => path.join('/'),
  doc: (at: unknown, ...path: string[]) => (typeof at === 'string' ? `${at}/${path[0]}` : path.join('/')),
  getDoc: async () => ({ exists: () => false }),
  getDocsFromServer: async (at: string) => {
    if (!cloud.online) throw new Error('offline');
    const docs = [...cloud.docs].filter(([k]) => k.startsWith(`${at}/`)).map(([k, v]) => ({ id: k.split('/').pop()!, data: () => v }));
    await cloud.gate;
    return { docs, empty: docs.length === 0 };
  },
  setDoc: (at: string, v: Record<string, unknown>) => answer(() => {
    if (Object.values(v).includes(undefined)) throw new Error('undefined value');
    cloud.docs.set(at, JSON.parse(JSON.stringify(v)));
  }),
  deleteDoc: (at: string) => answer(() => { cloud.docs.delete(at); }),
}));

const wait = () => new Promise(r => setTimeout(r, 20));
const visit = async (user: typeof cloud.user) => {
  cloud.user = user;
  const h = renderHook(usePresets, { getCurrentState: () => ({ zoom: 1 }), applyPresetData: vi.fn(), uid: user?.uid ?? null } as never);
  await h.act(wait);
  const names = () => h.current.savedPresets.map(p => p.name).sort().join();
  const id = (n: string) => h.current.savedPresets.find(p => p.name === n)!.id;
  const switchTo = async (u: NonNullable<typeof cloud.user>) => { cloud.user = u; h.rerender({ getCurrentState: () => ({ zoom: 1 }), applyPresetData: vi.fn(), uid: u.uid } as never); await h.act(wait); };
  return { h, names, id, switchTo, save: (n: string) => h.act(async () => { await h.current.savePresetWithName(n); await wait(); }), do: (f: () => unknown) => h.act(async () => { await f(); await wait(); }) };
};
const inCloud = (uid: string) => [...cloud.docs].filter(([k]) => k.startsWith(`users/${uid}/presets/`)).map(([, v]) => v.name).sort().join();
const A = { uid: 'A', isAnonymous: false }, B = { uid: 'B', isAnonymous: false }, X = { uid: 'x', isAnonymous: true };

describe('presets and the cloud', () => {
  beforeEach(() => {
    localStorage.clear(); cloud.docs.clear(); cloud.online = true; cloud.user = null; cloud.gate = null;
    vi.spyOn(window, 'confirm').mockReturnValue(true); vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it('keeps a preset saved before sign-in finished, and sends it once it has', async () => {
    const v = await visit(null);
    await v.save('Early');
    cloud.docs.set('users/A/presets/z', { name: 'Older', data: {} });
    await v.switchTo(A);
    expect(v.names()).toBe('Early,Older');
    expect(inCloud('A')).toBe('Early,Older');
    expect(readSync().pending).toEqual({});
    v.h.unmount();
  });

  it('keeps what was saved, renamed and deleted offline, and catches up on the next visit', async () => {
    let v = await visit(A);
    await v.save('One'); await v.save('Two');
    cloud.online = false;
    await v.save('Offline');
    await v.do(() => v.h.current.renamePreset(v.id('One'), 'Uno'));
    await v.do(() => v.h.current.deletePreset(v.id('Two')));
    v.h.unmount();
    expect(inCloud('A')).toBe('One,Two');
    cloud.online = true;
    v = await visit(A);
    expect(v.names()).toBe('Offline,Uno');
    expect(inCloud('A')).toBe('Offline,Uno');
    expect(readSync()).toMatchObject({ pending: {}, deleted: {} });
    v.h.unmount();
  });

  it('catches up as soon as the connection is back', async () => {
    cloud.online = false;
    const v = await visit(A); await v.save('Offline');
    cloud.online = true;
    await v.do(() => window.dispatchEvent(new Event('online')));
    expect(inCloud('A')).toBe('Offline');
    v.h.unmount();
  });

  it('a preset deleted on another device goes from here too', async () => {
    let v = await visit(A); await v.save('One'); await v.save('Two'); const gone = v.id('Two'); v.h.unmount();
    cloud.docs.delete(`users/A/presets/${gone}`);
    v = await visit(A);
    expect(v.names()).toBe('One');
    v.h.unmount();
  });

  it('a slow answer does not undo what was saved or deleted while waiting for it', async () => {
    let v = await visit(A); await v.save('One'); await v.save('Two'); v.h.unmount();
    let open = () => {}; cloud.gate = new Promise(r => { open = r; });
    v = await visit(A);
    await v.save('Three');
    await v.do(() => v.h.current.deletePreset(v.id('Two')));
    await v.do(() => open());
    expect(v.names()).toBe('One,Three');
    expect(inCloud('A')).toBe('One,Three');
    v.h.unmount();
  });

  it('what was made before signing in to an existing account comes along', async () => {
    cloud.docs.set('users/A/presets/z', { name: 'Account', data: {} });
    const v = await visit(X); await v.save('Guest');
    await v.switchTo(A);
    expect(v.names()).toBe('Account,Guest');
    expect(inCloud('A')).toBe('Account,Guest');
    v.h.unmount();
  });

  it("one account's presets are never sent to another, and deleting them after signing out leaves the account alone", async () => {
    const v = await visit(A); await v.save('Mine'); await v.save('Also mine');
    await v.switchTo(X);
    expect(v.names()).toBe('Also mine,Mine');
    await v.do(() => v.h.current.deletePreset(v.id('Mine')));
    expect(inCloud('A')).toBe('Also mine,Mine');
    await v.switchTo(B);
    expect(v.names()).toBe('');
    expect(inCloud('B')).toBe('');
    await v.switchTo(A);
    expect(v.names()).toBe('Also mine,Mine');
    v.h.unmount();
  });

  it('presets from before this was tracked are all kept', async () => {
    localStorage.setItem('gradientPresets', JSON.stringify([{ id: 'a', name: 'Only here', data: {} }, { id: 'b', name: 'Both', data: {} }]));
    cloud.docs.set('users/A/presets/b', { name: 'Both', data: {} });
    const v = await visit(A);
    expect(v.names()).toBe('Both,Only here');
    expect(inCloud('A')).toBe('Both,Only here');
    v.h.unmount();
  });

  it('an empty cloud does not empty the device', () => {
    const sync: SyncState = { owner: { a: 'A' }, pending: {}, deleted: {} };
    expect(mergePresets({ local: [{ id: 'a' }], cloud: [], sync, me: 'A', changed: () => false })).toEqual({ presets: [{ id: 'a' }], send: [], remove: [] });
    expect(ANON).not.toBe('A');
  });
});
