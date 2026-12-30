import { expect, it } from 'vitest';
import gradientsTab from '../components/GradientsTab.tsx?raw';
import effectsTab from '../components/EffectsTab.tsx?raw';
import { LOOK_SLIDERS } from './lookSliders';
import { readSliders } from '../utils/readSliders';
import { MODULATABLE_PARAMS, resolveModulationKey } from './modulatableParams';

// The simple sliders of Look move the real ones, so they need each one's name and ends. lookSliders.ts is a copy of what the Gradient and
// Effects pages say: a slider added or changed there has to be changed here too.
it('knows the ends of every slider on the Gradient and Effects pages', () => {
  const real = new Set(MODULATABLE_PARAMS.map(p => resolveModulationKey(p.key)));
  const read = Object.fromEntries(Object.entries(readSliders(gradientsTab + effectsTab)).filter(([k]) => real.has(k)));
  expect(LOOK_SLIDERS).toEqual(read);
});
