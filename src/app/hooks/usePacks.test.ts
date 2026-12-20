import { describe, it, expect, beforeEach } from 'vitest';
import { installPack, removePack, isPackInstalled, installedPackPresets, sanitizePacks } from './usePacks';
import { getShows } from './useShows';
import { PACKS, STARTER_LOOPS } from '../constants/packs';
import { STARTER_PACK_PRESETS, STARTER_SPECS } from '../constants/starterPackPresets';
import { ANALOG_PACK_PRESETS, ANALOG_SPECS } from '../constants/analogPackPresets';
import { ANALOG_LOOPS } from '../constants/packs';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';

describe('packs', () => {
  beforeEach(() => { removePack('starter'); removePack('analog'); });
  it('lists a free pack and one that is not on sale', () => {
    expect(PACKS.map(p => p.price)).toEqual(['free', 'free', 'soon']);
    expect(PACKS.find(p => p.price === 'soon')!.folder).toBeUndefined();
  });
  it('the starter pack has twelve looks with working bindings and an even loop list', () => {
    expect(STARTER_PACK_PRESETS).toHaveLength(12);
    const keys = new Set(MODULATABLE_PARAMS.map(m => m.key));
    for (const s of STARTER_SPECS) { expect(keys.has(`${s.gradient}Scale`)).toBe(true); expect(keys.has(`${s.gradient}Speed`)).toBe(true); }
    expect(PACKS[0].loops).toBe(STARTER_LOOPS.length);
    expect(PACKS[0].looks).toBe(STARTER_PACK_PRESETS.length);
  });
  it('adding it makes the looks and loops, removing it takes them away again', () => {
    const before = getShows().length;
    expect(installPack('starter')).toBe(true);
    expect(installPack('starter')).toBe(false);
    expect(isPackInstalled('starter')).toBe(true);
    expect(installedPackPresets()).toHaveLength(12);
    expect(getShows().length).toBe(before + 2);
    expect(getShows().some(s => s.name === 'Starter: Quick Cuts' && s.order === 'shuffle' && s.steps.length === 8)).toBe(true);
    removePack('starter');
    expect(isPackInstalled('starter')).toBe(false);
    expect(installedPackPresets()).toHaveLength(0);
    expect(getShows().length).toBe(before);
  });
  it('cannot add a pack that is not on sale', () => { expect(installPack('studio')).toBe(false); expect(sanitizePacks({ studio: { showIds: [] } })).toEqual({}); });
  it('the analog pack has twelve looks whose bindings all exist, and adds and removes cleanly', () => {
    expect(ANALOG_PACK_PRESETS).toHaveLength(12);
    const keys = new Set(MODULATABLE_PARAMS.map(m => m.key));
    for (const s of ANALOG_SPECS) {
      expect(keys.has(`${s.gradient}Scale`), `${s.slug} scale`).toBe(true);
      expect(keys.has(`${s.gradient}Speed`), `${s.slug} speed`).toBe(true);
      expect(keys.has(s.ride[0]), `${s.slug} ${s.ride[0]}`).toBe(true);
    }
    const analog = PACKS.find(p => p.id === 'analog')!;
    expect(analog.looks).toBe(12); expect(analog.loops).toBe(ANALOG_LOOPS.length);
    const before = getShows().length;
    expect(installPack('analog')).toBe(true);
    expect(installedPackPresets()).toHaveLength(12);
    expect(getShows().length).toBe(before + 2);
    expect(getShows().find(s => s.name === 'Analog: Bad Signal')!.steps).toHaveLength(8);
    removePack('analog');
    expect(getShows().length).toBe(before);
  });
});
