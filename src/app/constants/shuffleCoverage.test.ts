import { describe, it, expect } from 'vitest';
import effectsTabSource from '../components/EffectsTab.tsx?raw';
import gradientsTabSource from '../components/GradientsTab.tsx?raw';
import randomizationSource from '../hooks/useRandomization.ts?raw';
import { ALL_EFFECTS, RETIRED_EFFECTS, EFFECT_IDS, EFFECT_MOD_CATEGORY } from './effectRegistry';
import { AUDIO_GRADIENTS, FEELING_LUCKY_GRADIENT_TYPES, FULL_GRADIENT_TYPES } from './gradientEffects';
import { MODULATABLE_PARAMS } from './modulatableParams';
import { modCategoriesFor } from './gradientModCategories';

describe('Shuffle and audio coverage', () => {
  it('every gradient can be picked by Shuffle, with or without audio', () => {
    for (const g of FULL_GRADIENT_TYPES) {
      expect(FEELING_LUCKY_GRADIENT_TYPES, `${g} in Shuffle`).toContain(g);
      expect(AUDIO_GRADIENTS, `${g} in audio Shuffle`).toContain(g);
    }
  });

  it('every effect that can be picked, except Photo, can also be picked by Shuffle', () => {
    expect(ALL_EFFECTS.length).toBe(EFFECT_IDS.length - 1 - RETIRED_EFFECTS.length);
  });

  it('every gradient has its own audio-bindable settings', () => {
    for (const g of FULL_GRADIENT_TYPES) {
      const c = modCategoriesFor(g, [], {});
      c.delete('Palette Mapping'); c.delete('Styled gradients');
      expect(MODULATABLE_PARAMS.some(p => c.has(p.category)), `${g} has audio settings`).toBe(true);
    }
  });

  it('every effect has audio-bindable settings', () => {
    const cats = new Set(MODULATABLE_PARAMS.map(p => p.category));
    for (const e of EFFECT_IDS) expect((EFFECT_MOD_CATEGORY[e] ?? []).some(c => cats.has(c)), `${e} has audio settings`).toBe(true);
  });

  it('every slider can be bound to audio and is moved by Shuffle', () => {
    const modKeys = new Set(MODULATABLE_PARAMS.flatMap(p => [p.key, p.target ?? p.key]));
    const rand = randomizationSource;
    // Not shuffled or bound by design: the video playback speed, and Photo's opacity (Shuffle never picks Photo).
    const exempt = new Set(['value', 'vcrPlaybackSpeed', 'photoOpacity']);
    const speedKeys = new Set(['crt', 'dither', 'dada', 'ascii', 'impasto']);
    const missing: string[] = [];
    for (const file of [effectsTabSource, gradientsTabSource]) {
      for (const m of file.matchAll(/<(?:SliderRow|Slider)\b[^>]*?value=\{([A-Za-z0-9_.]+)\}/g)) {
        let key = m[1];
        const sp = key.match(/^effectSpeeds\.(\w+)$/);
        if (sp && speedKeys.has(sp[1])) key = `${sp[1]}Speed`;
        if (exempt.has(key)) continue;
        const setter = 'set' + key[0].toUpperCase() + key.slice(1) + '(';
        if (!modKeys.has(key)) missing.push(`${key}: not audio-bindable`);
        if (!rand.includes(setter)) missing.push(`${key}: not moved by Shuffle`);
      }
    }
    expect(missing).toEqual([]);
  });
});
