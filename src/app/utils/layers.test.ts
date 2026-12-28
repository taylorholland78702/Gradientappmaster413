import { describe, expect, it } from 'vitest';
import { LOGO_FILLS, MAX_LINES, MAX_WORDS, SCENE_MIXES, WORD_FILLS, WORD_FONTS, canBeScene, cleanLayers, isSceneInside, mixLayers, newLogo, newScene, newWords, shareableLayers, type Layers, PLAIN_MODEL, modelFileOf } from './layers';
import { compactLook } from './shareLink';
import { sanitizeSnapshot } from './sanitizeSnapshot';
import { blendLooks } from './blendLooks';
import { partsOf } from './shuffleHolds';
import { layOut, readableColors, letterAt } from '../hooks/layers/drawTitles';

const file = { id: 'a1', name: 'mark.svg', kind: 'image' as const };
const full: Layers = { scene: newScene('smoke'), words: { ...newWords(), text: 'NIGHT\nDRIVE' }, logo: newLogo(file) };

describe('layers', () => {
  it('offers an even number of choices everywhere', () => {
    for (const list of [SCENE_MIXES, WORD_FONTS, WORD_FILLS, LOGO_FILLS]) expect(list.length % 2).toBe(0);
  });
  it('never starts with the scene that is already the background', () => {
    expect(newScene('metalblobs').type).not.toBe('metalblobs');
    for (const b of ['smoke', 'metalblobs']) expect(canBeScene(newScene(b).type)).toBe(true);
  });
  it('keeps good layers as they are and repairs or drops bad ones', () => {
    expect(cleanLayers(JSON.parse(JSON.stringify(full)))).toEqual(full);
    expect(cleanLayers({ scene: { type: 'angle' }, words: { text: 4 }, logo: { size: 1 } })).toEqual({});
    expect(cleanLayers('x')).toEqual({});
    const odd = cleanLayers({ scene: { ...full.scene, mix: 'nope', amount: 9, scale: NaN, shapes: ['a'], colors: [{ r: 900, g: -4, b: 1 }] }, words: { text: 'x\n'.repeat(90), size: 50, x: -3, font: 'comic' } });
    expect(odd.scene).toMatchObject({ mix: 'light', amount: 1, scale: 1, colors: null });
    expect(odd.scene?.shapes.every(Number.isFinite)).toBe(true);
    expect(odd.words).toMatchObject({ size: 0.4, x: 0, font: 'grotesk' });
    expect(odd.words?.text.split('\n').length).toBeLessThanOrEqual(MAX_LINES);
    expect(cleanLayers({ words: { text: 'a'.repeat(500) } }).words?.text.length).toBe(MAX_WORDS);
  });
  it('travels in a link without the logo, and not at all when empty', () => {
    const small = compactLook({ gradientType: 'smoke', activeEffects: [], layers: full });
    expect(small.layers).not.toHaveProperty('logo');
    expect(sanitizeSnapshot(small)).toMatchObject({ layers: { words: { text: 'NIGHT\nDRIVE' }, scene: { type: full.scene?.type } } });
    for (const layers of [{}, { logo: full.logo }]) { expect(compactLook({ gradientType: 'smoke', layers })).not.toHaveProperty('layers'); expect(shareableLayers(layers)).toBeNull(); }
  });
  it('are left alone by a shuffle', () => expect(partsOf('layers')).toEqual([]));
  it('play inside a title once it is filled with the scene', () => {
    expect(isSceneInside(full)).toBe(false);
    expect(isSceneInside({ ...full, words: { ...newWords(), fill: 'scene' } })).toBe(true);
    expect(isSceneInside({ ...full, words: { ...newWords(), text: '  ', fill: 'scene' } })).toBe(false);
    expect(isSceneInside({ words: { ...newWords(), fill: 'scene' } })).toBe(false);
  });
  it('move across a blend when they are the same, and fade when they are not', () => {
    const a: Layers = { words: { ...newWords(), x: 10 } }, b: Layers = { words: { ...newWords(), x: 90 } }, c: Layers = { words: { ...newWords(), text: 'Other' } };
    expect(mixLayers(a, b, 0.25).words).toMatchObject({ x: 30, opacity: 1 });
    expect(mixLayers(a, c, 0.25).words).toMatchObject({ text: 'Your text', opacity: 0.5 });
    expect(mixLayers(a, c, 0.75).words).toMatchObject({ text: 'Other', opacity: 0.5 });
    expect(mixLayers(a, {}, 0.75).words).toBeUndefined();
    const look = (layers: Layers) => ({ gradientType: 'smoke', activeEffects: [], layers });
    expect((blendLooks(look(a), look(b), 0.5, {}).layers as Layers).words?.x).toBe(50);
    expect(blendLooks(look(a), look(b), 1, {}).layers).toEqual(b);
  });
});

describe('titles', () => {
  const widthOf = (s: string) => s.length * 10;
  it('centers every line and spreads the letters when asked', () => {
    const plain = layOut('AB\nABCD', 20, 0, widthOf);
    expect(plain.width).toBe(40);
    expect(plain.pieces.map(p => [p.s, p.x])).toEqual([['AB', -10], ['ABCD', -20]]);
    expect(plain.pieces[0].y).toBeCloseTo(-plain.pieces[1].y);
    const wide = layOut('AB', 20, 0.5, widthOf);
    expect(wide.pieces).toHaveLength(2);
    expect(wide.width).toBe(28);
  });
  it('leaves near-black colors out of a title', () => {
    expect(readableColors([{ r: 0, g: 0, b: 0 }, { r: 255, g: 80, b: 0 }])).toHaveLength(1);
    expect(readableColors([{ r: 0, g: 0, b: 0 }])[0].r).toBe(255);
  });
});

describe('the 3D model of a look', () => {
  const file = { id: 'clip-1', name: 'duck.glb', kind: 'model' as const };
  it('is kept with the look and cleaned, but never put in a link', () => {
    const model = { file, turn: 40, tip: 999, motion: 'nonsense' };
    expect(cleanLayers({ model }).model).toEqual({ file, turn: 40, tip: 180, motion: 'spin' });
    expect(modelFileOf({ layers: { model } })).toEqual(file);
    expect(shareableLayers({ model })).toBeNull();
    expect(shareableLayers({ model: { ...PLAIN_MODEL, motion: 'sway' } })).toEqual({ model: { ...PLAIN_MODEL, motion: 'sway' } });
  });
  it('turns on its way to another look with the same model, and changes over halfway to another', () => {
    const a = { model: { ...PLAIN_MODEL, file } }, b = { model: { ...PLAIN_MODEL, file, turn: 90 } }, c = { model: PLAIN_MODEL };
    expect(mixLayers(a, b, 0.5).model).toMatchObject({ file, turn: 45 });
    expect(mixLayers(a, c, 0.4).model?.file).toEqual(file);
    expect(mixLayers(a, c, 0.6).model?.file).toBeUndefined();
  });
});

it('brings text in letter by letter, holds it and starts over', () => {
  expect(letterAt('none', 5, 9, 0)).toEqual({ alpha: 1, drop: 0 });
  for (const how of ['type', 'fade', 'rise'] as const) {
    expect(letterAt(how, 6, 7, 0).alpha).toBe(0);
    expect(letterAt(how, 6, 7, 2)).toEqual({ alpha: 1, drop: 0 });
    expect(letterAt(how, 0, 7, 3.9).alpha).toBe(0);
    expect(letterAt(how, 79, 80, 4).alpha).toBe(1); // the longest text is in within about three seconds
  }
  expect(letterAt('rise', 0, 7, 0.1).drop).toBeGreaterThan(0);
  expect(cleanLayers({ words: { text: 'a', reveal: 'spin' } }).words?.reveal).toBe('none');
});
