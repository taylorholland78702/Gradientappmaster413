import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LookRows, lookSummary, type LookSummary } from './LookRows';
import { ControlRail, type ControlRailProps } from './ControlRail';
import { PALETTE_PRESETS } from '../constants/palettePresets';
import { hexToRgb } from '../utils/color';
import { EFFECT_GROUPS } from '../constants/effectGroups';
import { EFFECTS_UI_LIST } from '../constants/effectRegistry';

const look = (over: Partial<LookSummary> = {}): LookSummary => ({
  gradientType: 'angle', getGradientDisplayName: t => t, gradientColors: PALETTE_PRESETS[0].colors.map(hexToRgb), activeEffects: [], layers: {}, ...over,
});

describe('Look', () => {
  it('says what is on in each row', () => {
    expect(lookSummary(look())).toMatchObject({ color: PALETTE_PRESETS[0].name, effects: 'None', layers: 'None' });
    expect(lookSummary(look({ activeEffects: ['grain', 'bloom'], layers: { words: {} as never } }))).toMatchObject({ gradients: 'Ramps: Angle', effects: 'Grain, Bloom', layers: 'Text' });
  });
  it('keeps all four rows in sight, with a lock on the three that Shuffle changes', () => {
    const html = renderToStaticMarkup(createElement(LookRows, { open: 'color', onOpen: vi.fn(), shuffleOne: { gradients: vi.fn(), color: vi.fn(), effects: vi.fn(), audio: vi.fn() }, summary: look(), children: 'SETTINGS' }));
    expect(html.match(/aria-expanded="(true|false)"/g)).toEqual(['aria-expanded="false"', 'aria-expanded="true"', 'aria-expanded="false"', 'aria-expanded="false"']);
    expect(html.match(/while shuffling/g)).toHaveLength(3);
    expect([...html.matchAll(/aria-label="(Shuffle [^"]+)"/g)].map(m => m[1])).toEqual(['Shuffle Gradient', 'Shuffle Colors', 'Shuffle Effects']);
    expect(html.match(/SETTINGS/g)).toHaveLength(1);
  });
  it('is one button in the rail, on for every one of its rows', () => {
    const rail = (activeTab: string | null) => renderToStaticMarkup(createElement(ControlRail, { activeTab, liveSubBassLevel: 0 } as unknown as ControlRailProps));
    expect([...rail(null).matchAll(/<span class="text-\[9px\][^"]*">([^<]+)</g)].map(m => m[1])).toEqual(['Shuffle', 'Auto', 'Undo', 'Presets', 'Look', 'Audio', 'Save', 'Fullscreen']);
    for (const row of ['gradients', 'color', 'effects', 'layers']) expect(rail(row)).toMatch(/aria-pressed="true"[^>]*aria-label="Look tab"/);
  });
  it('can pick every effect the old list had', () => {
    expect(EFFECT_GROUPS.flatMap(g => g.items).sort()).toEqual([...EFFECTS_UI_LIST].sort());
  });
});
