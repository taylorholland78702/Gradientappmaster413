import { describe, expect, it } from 'vitest';
import { FULL_GRADIENT_TYPES } from './gradientEffects';
import { EFFECTS_UI_LIST } from './effectRegistry';
import { READY_LOOKS } from './readyLooks';
import { SCENES, findScenes, groupScenes } from './scenes';

const files = new Set(Object.keys(import.meta.glob('../../assets/loops/*.webp')).map(f => f.replace(/.*\/|\.webp/g, '')));

describe('scene browser list', () => {
  it('has every gradient, effect and look exactly once, each with a name', () => {
    const ids = (kind: string) => SCENES.filter(s => s.kind === kind).map(s => s.id).sort();
    expect(ids('gradients')).toEqual([...FULL_GRADIENT_TYPES].sort());
    expect(ids('effects')).toEqual([...EFFECTS_UI_LIST].sort());
    expect(ids('looks')).toEqual(READY_LOOKS.flatMap(g => g.looks.map(l => l.id)).sort());
    expect(new Set(SCENES.map(s => s.key)).size).toBe(SCENES.length);
    expect(SCENES.filter(s => !s.name || !s.group)).toEqual([]);
  });
  it('has a moving picture for each, except the two that need the person\'s own words or image, and no strays', () => {
    const none = ['e-caption', 'e-photo'];
    expect(SCENES.filter(s => !files.has(s.key)).map(s => s.key).sort()).toEqual(none);
    expect(files.size).toBe(SCENES.length - none.length);
  });
});

describe('scene search', () => {
  const names = (t: string) => findScenes(t).map(s => s.name);
  it('finds by name, group and kind, in any order and ignoring case', () => {
    expect(names('gzhel')).toEqual(['Gzhel Brush']);
    expect(names('RING eclipse')).toEqual(['Eclipse']);
    expect(findScenes('globe').some(s => s.kind === 'gradients' && s.group === 'Globe')).toBe(true);
    expect(findScenes('effect').every(s => s.kind === 'effects')).toBe(true);
  });
  it('puts names that start with the word first', () => expect(names('hal')[0].toLowerCase().startsWith('hal')).toBe(true));
  it('gives everything for no words and nothing for no match', () => {
    expect(findScenes('  ')).toHaveLength(SCENES.length);
    expect(findScenes('zzqx')).toEqual([]);
  });
  it('groups in order', () => expect(groupScenes(SCENES.filter(s => s.kind === 'effects')).map(g => g.label)).toEqual(['Light', 'Screen', 'Print', 'Texture', 'Warp', 'Collage']));
});
