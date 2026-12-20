import { describe, it, expect } from 'vitest';
import { lookFromPrompt } from './promptLook';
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
});
