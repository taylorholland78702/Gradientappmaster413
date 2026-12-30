import { describe, expect, it } from 'vitest';
import { FORMS, FINISHES } from './forms';
import { FULL_GRADIENT_TYPES, familyOf, GRADIENT_FAMILIES } from './gradientEffects';
import { EFFECTS_UI_LIST } from './effectRegistry';
import { gradientPicture } from './pictureSheets';

const every = [...new Set([...FULL_GRADIENT_TYPES, ...GRADIENT_FAMILIES.flatMap(f => f.members.map(m => m.type))])].sort();
describe('forms and finishes', () => {
  it('hold every gradient and every effect once', () => {
    expect(FORMS.flatMap(f => f.items).sort()).toEqual(every);
    expect(FINISHES.flatMap(f => f.items).sort()).toEqual([...EFFECTS_UI_LIST].sort());
  });
  it('are twelve on the front, each standing for one of its own', () => {
    expect(FORMS).toHaveLength(12);
    expect(FINISHES.filter(f => f.front)).toHaveLength(12);
    for (const f of [...FORMS, ...FINISHES]) if (f.front) expect(f.items, f.label).toContain(f.front);
  });
  it('have an even number of members, or full rows of three', () => {
    for (const f of [...FORMS, ...FINISHES]) expect(f.items.length % 2 === 0 || f.items.length % 3 === 0, `${f.label} ${f.items.length}`).toBe(true);
  });
  it('have a picture for every gradient', () => {
    for (const t of every) { const { sheet, id } = gradientPicture(t); expect(sheet.order, `${t} ${familyOf(t)?.id}`).toContain(id); }
  });
});
