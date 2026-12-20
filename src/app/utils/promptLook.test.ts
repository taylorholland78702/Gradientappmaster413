import { describe, it, expect } from 'vitest';
import { lookFromPrompt, stems } from './promptLook';
import { PALETTES, MOODS, EFFECTS, SLOW, FAST } from '../constants/promptVocab';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { EFFECT_LABELS } from '../constants/effectRegistry';

describe('prompt to look', () => {
  it('returns nothing for an empty description', () => { expect(lookFromPrompt('   ')).toBeNull(); });
  it('reads colour, mood, effects and speed from the words', () => {
    const r = lookFromPrompt('slow dreamy ocean with film grain and glow')!;
    expect(r.understood).toEqual(expect.arrayContaining(['ocean colours', 'dreamy mood', 'grain', 'glow', 'slow']));
    const d = r.data as Record<string, unknown>;
    expect(d.activeEffects).toEqual(expect.arrayContaining(['grain', 'bloom']));
    expect(r.matched).toBeGreaterThanOrEqual(4);
  });
  it('is repeatable, and a new seed can change the gradient', () => {
    const a = lookFromPrompt('calm night', 0)!, b = lookFromPrompt('calm night', 0)!;
    expect(a.data).toEqual(b.data);
    const types = new Set([0, 1, 2, 3, 4, 5].map(s => (lookFromPrompt('calm night', s)!.data as { gradientType: string }).gradientType));
    expect(types.size).toBeGreaterThan(1);
  });
  it('only uses gradients with Scale and Speed knobs and effects that exist', () => {
    const keys = new Set(MODULATABLE_PARAMS.map(p => p.key));
    for (const prompt of ['rave in a neon club', 'glitchy crt tv static', 'jellyfish in the deep sea', 'burning desert', 'minimal grid', 'zzz qqq', 'retro 80s vhs', 'trippy tunnel trails']) {
      for (let s = 0; s < 4; s++) {
        const d = lookFromPrompt(prompt, s)!.data as { gradientType: string; activeEffects: string[] };
        expect(keys.has(`${d.gradientType}Scale`), `${prompt} ${d.gradientType}`).toBe(true);
        for (const e of d.activeEffects) expect(Object.keys(EFFECT_LABELS), e).toContain(e);
      }
    }
  });
  it('guesses a palette when no words are understood', () => {
    const r = lookFromPrompt('zzz qqq')!;
    expect(r.matched).toBe(0);
    expect(r.understood[0]).toMatch(/\(a guess\)/);
  });

  it('reads plurals, endings and whole phrases', () => {
    expect(stems('glowing')).toEqual(expect.arrayContaining(['glow', 'glowe']));
    expect(stems('embers')).toContain('ember');
    expect(stems('cloudy')).toContain('cloud');
    expect(lookFromPrompt('golden hour on an old tv')!.understood).toEqual(expect.arrayContaining(['sunset colours', 'cathode screen']));
    expect(lookFromPrompt('northern lights over the water')!.understood).toContain('aurora colours');
    expect(lookFromPrompt('late night drive')!.understood).toContain('neon colours');
    expect(lookFromPrompt('jellyfishes drifting')!.understood).toContain('organic mood');
  });
  it('leaves out what is negated', () => {
    const r = lookFromPrompt('ocean with no grain and without glitch')!;
    expect(r.understood).not.toContain('grain');
    expect(r.understood).not.toContain('signal loss');
    expect(r.understood.join(' ')).toContain('left out grain, glitch');
    expect((r.data as { activeEffects: string[] }).activeEffects).toEqual([]);
  });
  it('mixes two moods and strengthens very slow or very fast', () => {
    expect(lookFromPrompt('dark and dreamy')!.understood.filter(u => u.endsWith('mood')).length).toBe(2);
    const speed = (t: string) => ((lookFromPrompt(t)!.data as { audioBindings: { param: string; amount: number }[] }).audioBindings.find(b => b.param.endsWith('Speed'))!.amount);
    expect(speed('very slow')).toBeLessThan(speed('slow'));
    expect(speed('very fast')).toBeGreaterThan(speed('fast'));
  });
  it('has a broad word list that holds together', () => {
    const all = new Set<string>();
    for (const e of [...PALETTES, ...MOODS, ...EFFECTS]) for (const w of e.words) all.add(w);
    for (const w of [...SLOW, ...FAST]) all.add(w);
    expect(all.size).toBeGreaterThan(900);
    for (const p of PALETTES) { expect(p.colours).toHaveLength(4); for (const c of p.colours) expect(c).toMatch(/^#[0-9a-f]{6}$/i); }
    const keys = new Set(MODULATABLE_PARAMS.map(m => m.key));
    for (const m of MOODS) expect(m.gradients.filter(g => keys.has(`${g}Scale`) && keys.has(`${g}Speed`)).length, m.name).toBeGreaterThanOrEqual(3);
    for (const e of EFFECTS) for (const id of e.ids) expect(Object.keys(EFFECT_LABELS), id).toContain(id);
    expect(SLOW.filter(w => FAST.includes(w))).toEqual([]);
  });
  it('every word in the list reads as itself', () => {
    for (const e of [...PALETTES, ...MOODS, ...EFFECTS]) for (const w of e.words.filter(x => /^[a-z]+$/.test(x))) expect(stems(w)).toContain(w);
  });
});
