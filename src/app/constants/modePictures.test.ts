import { describe, expect, it } from 'vitest';
import { GRADIENT_FAMILIES } from './gradientEffects';
import { MODE_PICTURE_ORDER } from './modePictures';

const files = Object.keys(import.meta.glob('../../assets/mode-pictures/*.webp')).map(f => f.replace(/.*\/|\.webp/g, ''));

describe('mode pictures', () => {
  it('has a file for every family', () => {
    expect(files.sort()).toEqual(GRADIENT_FAMILIES.map(f => f.id).sort());
  });

  it('has a picture for every mode of every family', () => {
    for (const f of GRADIENT_FAMILIES) expect([...(MODE_PICTURE_ORDER[f.id] ?? [])].sort(), f.label).toEqual(f.members.map(m => m.type).sort());
  });
});
