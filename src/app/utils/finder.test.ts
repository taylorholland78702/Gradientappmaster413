import { describe, expect, it } from 'vitest';
import { FEATURES } from '../constants/features';
import { EFFECTS_UI_LIST, EFFECT_LABELS } from '../constants/effectRegistry';
import { FORMS } from '../constants/forms';
import { GRADIENT_DISPLAY_NAMES } from '../constants/gradientEffects';
import { READY_LOOKS } from '../constants/readyLooks';
import { find, understand } from './finder';

describe('Find', () => {
  it('finds every gradient, effect, ready-made look and feature by its own name', () => {
    const lost: string[] = [];
    const has = (name: string, key: string) => { if (!find(name, [], 14).some(f => f.key === key)) lost.push(`${key} (${name})`); };
    for (const id of FORMS.flatMap(f => f.items)) has(GRADIENT_DISPLAY_NAMES[id] ?? id, `g-${id}`);
    for (const id of EFFECTS_UI_LIST) has(EFFECT_LABELS[id as keyof typeof EFFECT_LABELS], `e-${id}`);
    for (const l of READY_LOOKS.flatMap(g => g.looks)) has(l.name, `l-${l.id}`);
    for (const f of FEATURES.flatMap(g => g.items)) has(f.label, `f-${f.label}`);
    expect(lost).toEqual([]);
  });
  it('finds sliders, the ones on screen first', () => {
    const hit = find('contrast', ['waves'])[0];
    expect(hit).toMatchObject({ kind: 'gradient', id: 'waves' });
  });
  it('has nothing to say to one letter', () => { expect(find('a')).toEqual([]); });
});

describe('Say it', () => {
  it('reads forms, finishes, colors and nudges', () => {
    const a = understand('slow warm waves with film grain')!;
    expect(a.form).toBe('waves'); expect(a.finishes).toEqual(['film']); expect(a.dials.motion).toBeLessThan(50); expect(a.colors?.length).toBeGreaterThan(1);
  });
  it('goes to the gradient a word shows best, not only the front of a form', () => {
    for (const [said, id] of [['stars', 'starfield'], ['ink', 'inkplume'], ['flowers', 'dandelion'], ['bokeh', 'bokeh'], ['corridor', 'corridor']]) expect(understand(said)!.form, said).toBe(id);
    for (const [said, id] of [['blurry', 'blur'], ['grainy', 'grain'], ['film grain', 'film'], ['crt', 'crt'], ['mirrored', 'mirror'], ['halftone', 'halftone']]) expect(understand(said)!.finishes, said).toEqual([id]);
  });
  it('leaves out what it is told to', () => {
    expect(understand('tunnel without glitch')!.finishes).toEqual([]);
    expect(understand('no effects')).toMatchObject({ clear: true });
  });
  it('says so when it knows none of the words', () => { expect(understand('zxcv')).toBeNull(); });
});
