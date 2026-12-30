import { FEATURES, type Feature } from '../constants/features';
import { EFFECTS_UI_LIST, EFFECT_LABELS, EFFECT_MOD_CATEGORY, type EffectType } from '../constants/effectRegistry';
import { FORMS, FINISHES, finishOf, formOf } from '../constants/forms';
import { familyOf, GRADIENT_DISPLAY_NAMES, type GradientType } from '../constants/gradientEffects';
import { PALETTE_GROUPS } from '../constants/palettePresets';
import { READY_LOOKS } from '../constants/readyLooks';
import type { BuiltInPreset } from '../constants/ratPackPresets';
import { DIALS, dialControls, type DialId } from './dials';

/** One thing the find line can come up with. `control` is the words on the slider to point at once its page is open. */
export type Found =
  | { kind: 'gradient'; key: string; name: string; note: string; id: GradientType; control?: string }
  | { kind: 'effect'; key: string; name: string; note: string; id: EffectType; control?: string }
  | { kind: 'look'; key: string; name: string; note: string; look: BuiltInPreset }
  | { kind: 'palette'; key: string; name: string; note: string; colors: string[] }
  | { kind: 'feature'; key: string; name: string; note: string; feature: Feature };

const nameOf = (g: string) => GRADIENT_DISPLAY_NAMES[g] ?? g;
let index: { it: Found; name: string; all: string; weight: number }[] | null = null;
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Built the first time someone types: every gradient, effect, slider, ready-made look, palette and feature. */
function build() {
  const out: NonNullable<typeof index> = [];
  const add = (it: Found, weight: number, more = '') => out.push({ it, name: plain(it.name), all: plain(`${it.name} ${it.note} ${more}`), weight });
  for (const f of FORMS) for (const id of f.items) add({ kind: 'gradient', key: `g-${id}`, name: nameOf(id), note: `Gradient, ${f.label}`, id }, 0, familyOf(id)?.label);
  for (const f of FINISHES) for (const id of f.items) add({ kind: 'effect', key: `e-${id}`, name: EFFECT_LABELS[id], note: `Effect, ${f.label}`, id }, 0);
  for (const g of FEATURES) for (const feature of g.items) add({ kind: 'feature', key: `f-${feature.label}`, name: feature.label, note: g.group, feature }, 1);
  for (const g of READY_LOOKS) for (const look of g.looks) add({ kind: 'look', key: `l-${look.id}`, name: look.name, note: `Ready-made look, ${g.label}`, look }, 2);
  for (const g of PALETTE_GROUPS) for (const p of g.palettes) add({ kind: 'palette', key: `p-${p.name}`, name: p.name, note: `Palette, ${g.group}`, colors: p.colors }, 2);
  const slider = (kind: 'gradient' | 'effect', id: string, owner: string, labels: Set<string>) => {
    for (const label of labels) add({ kind, id, control: label, key: `c-${kind}-${id}-${label}`, name: label, note: `Slider in ${owner}` } as Found, 3);
  };
  const labelsOf = (c: ReturnType<typeof dialControls>) => new Set(Object.values(c).flat().map(x => x.label));
  for (const f of FORMS) for (const id of f.items) slider('gradient', id, nameOf(id), labelsOf(dialControls(id, [])));
  const shared = labelsOf(dialControls('none', []));
  for (const id of EFFECTS_UI_LIST as EffectType[]) if (EFFECT_MOD_CATEGORY[id]?.length) slider('effect', id, EFFECT_LABELS[id], new Set([...labelsOf(dialControls('none', [id]))].filter(l => !shared.has(l))));
  return out;
}

/** What is typed, found by every word in its name or where it lives. What is on screen now comes first among sliders of the same name. */
export function find(text: string, onScreen: readonly string[] = [], limit = 9): Found[] {
  const words = plain(text).split(/[^a-z0-9-]+/).filter(Boolean);
  if (plain(text).trim().length < 2 || !words.length) return [];
  index ??= build();
  const score = (e: NonNullable<typeof index>[number]) => {
    const n = e.name, w = words.join(' ');
    const fit = n === w ? 0 : n.startsWith(w) ? 1 : n.split(/[\s-]+/).some(x => x.startsWith(words[0])) ? 2 : n.includes(words[0]) ? 3 : 5;
    const here = 'control' in e.it && e.it.control && onScreen.includes(e.it.id) ? -2.5 : 0;
    return fit * 1.5 + e.weight + here;
  };
  return index.filter(e => words.every(w => e.all.includes(w))).map((e, i) => ({ e, i, s: score(e) }))
    .sort((a, b) => a.s - b.s || a.i - b.i).slice(0, limit).map(x => x.e.it);
}

/** What a few plain words ask for: a form, finishes, colors, and nudges of the simple sliders. It is word matching on this device, not an
 *  AI model, and it changes the look you have. Words it does not know are left for Find or for a whole new look (promptLook.ts). */
export interface Asked { form?: GradientType; finishes: EffectType[]; colors?: string[]; dials: Partial<Record<DialId, number>>; clear: boolean; says: string[] }
/** A word goes to the gradient that shows it best, which need not be the one on the front of its form. */
export const FORM_WORDS: [RegExp, GradientType][] = [
  [/\b(blends?|smooth|mesh)\b/, 'flow-mesh'], [/\b(waves?|wavy|ribbons?)\b/, 'waves'], [/\b(oceans?|seas?)\b/, 'metalsea'], [/\b(liquids?|blobs?|melt(ing|ed)?|mercury)\b/, 'metalblobs'], [/\blava\b/, 'lava-lamp'], [/\boil\b/, 'oilcells'],
  [/\b(clouds?|cloudy|sky)\b/, 'cloudsunrise'], [/\bink\b/, 'inkplume'], [/\b(smoky?e?|fog(gy)?|mist(y)?)\b/, 'smoke'], [/\b(lights|bokeh)\b/, 'bokeh'], [/\b(rays|bursts?|sunburst)\b/, 'rays'], [/\bbeams\b/, 'beams'],
  [/\b(rings?|halos?|circles?)\b/, 'vortex'], [/\bspirals?\b/, 'wormhole'], [/\bplanets?\b/, 'planet'], [/\b(spheres?|balls?|globes?)\b/, 'globe'], [/\b(tunnels?|portals?|wormhole)\b/, 'tunnel'], [/\bcorridors?\b/, 'corridor'],
  [/\b(crystals?|gems?)\b/, 'crystalcluster'], [/\b(patterns?|grids?|tiles?|geometric)\b/, 'warpgrid'], [/\b(flowers?|dandelions?)\b/, 'dandelion'], [/\b(plants?|organic|grow(th|ing)?|coral)\b/, 'growth'],
  [/\b(stars?|starry|space|galaxy)\b/, 'starfield'], [/\b(dust|particles)\b/, 'particles'],
];
/** The same for effects. Only the first word of each finish counts, so "film grain" is one effect and not two. */
const FINISH_WORDS: [RegExp, EffectType][] = [
  [/\bneon (edges?|lines?|outlines?)\b/, 'neon-edges'], [/\b(glow(ing)?|dreamy?|haz[ey]|bloom)\b/, 'bloom'], [/\b(frost(ed|y)?|glass)\b/, 'frostglass'], [/\bblur(ry|red)?\b/, 'blur'], [/\b(films?|vintage|cinematic)\b/, 'film'], [/\bgrainy?\b/, 'grain'], [/\bvignette\b/, 'vignette'],
  [/\b(tapes?|vhs|retro|80s)\b/, 'vhs'], [/\b(crt|tv|scan ?lines?)\b/, 'crt'], [/\b(glitch(y|ed)?|broken|corrupted)\b/, 'glitch'], [/\b(rgb|chromatic|aberration)\b/, 'chromatic'], [/\b(halftone|print(ed)?|comic)\b/, 'halftone'], [/\b(dots|dotted)\b/, 'beads'],
  [/\b(pixels?|pixelated|blocky|8-?bit)\b/, 'pixelate'], [/\b(paint(ed|ing|erly)?|brush)\b/, 'oil-paint'], [/\bkaleidoscop(e|ic)\b/, 'kaleidoscope'], [/\b(mirror(ed)?|symmetr(y|ical))\b/, 'mirror'],
  [/\b(echo|infinite|psychedelic|trippy)\b/, 'droste'], [/\b(bent|warp(ed)?|wobbly)\b/, 'liquid'], [/\bcollage\b/, 'dada'], [/\b(cut|shatter(ed)?|torn)\b/, 'shatter'],
];
const COLOR_WORDS: [RegExp, string][] = [
  [/\b(warm(er)?|sunset|fire|fiery|gold(en)?|autumn|orange|red)\b/, 'Warm'], [/\b(cool(er)?|cold(er)?|oceans?|icy?e?|blue|night)\b/, 'Cool'], [/\b(green|forest|moss|nature|natural)\b/, 'Nature'], [/\b(neon|candy|electric|pink)\b/, 'Neon'],
  [/\b(pastels?|soft(er)?|pale)\b/, 'Pastel'], [/\b(dark(er)?|moody)\b/, 'Dark & Moody'], [/\b(mono(chrome)?|earthy?|gr[ae]y)\b/, 'Mono & Earth'], [/\b(pearl(y|escent)?|iridescent)\b/, 'Pearl'],
];
const DIAL_WORDS: [RegExp, DialId, number, string][] = [
  [/\b(slow(er|ly)?|calm(er)?|gentle|relax(ed|ing)?|sleepy|still)\b/, 'motion', 24, 'slower'], [/\b(fast(er)?|quick(er)?|energetic|wild(er)?|party|club)\b/, 'motion', 76, 'faster'],
  [/\b(big(ger)?|large(r)?|closer|zoom(ed)? in)\b/, 'scale', 82, 'bigger'], [/\b(small(er)?|tiny|farther|zoom(ed)? out)\b/, 'scale', 18, 'smaller'],
  [/\b(more detail|detailed|busy|busier|intricate|complex)\b/, 'detail', 84, 'more detail'], [/\b(less detail|simple(r)?|minimal|clean(er)?)\b/, 'detail', 16, 'less detail'],
  [/\b(contrast(y|ier)?|punch(y|ier)|bold(er)?)\b/, 'range', 78, 'more contrast'], [/\b(flat(ter)?|faded|muted)\b/, 'range', 22, 'less contrast'],
  [/\b(strong(er)?|heav(y|ier)|intense)\b/, 'finish', 80, 'stronger finish'], [/\b(subtle(r)?|light(er)? touch|weaker)\b/, 'finish', 20, 'lighter finish'],
];

export function understand(text: string, seed = 0): Asked | null {
  const t = plain(text);
  const out: Asked = { finishes: [], dials: {}, clear: /\b(no|without|remove( all)?) (effects?|finish(es)?)\b/.test(t), says: [] };
  const words = t.replace(/\b(no|without) \w+/g, ' ');
  const f = FORM_WORDS.find(([re]) => re.test(words));
  if (f) { out.form = f[1]; out.says.push(nameOf(f[1])); }
  for (const [re, id] of FINISH_WORDS) if (re.test(words) && !out.finishes.some(f => finishOf(f) === finishOf(id))) { out.finishes.push(id); out.says.push(EFFECT_LABELS[id]); }
  for (const [re, id, at, says] of DIAL_WORDS) if (re.test(words) && out.dials[id] === undefined) { out.dials[id] = at; out.says.push(says); }
  const c = COLOR_WORDS.find(([re]) => re.test(words)), g = c && PALETTE_GROUPS.find(x => x.group === c[1]);
  if (g) { const p = g.palettes[seed % g.palettes.length]; out.colors = p.colors; out.says.push(`${g.group === 'Mono & Earth' ? 'one-color' : g.group === 'Dark & Moody' ? 'dark' : g.group.toLowerCase()} colors`); }
  if (out.clear) out.says.push('no effects');
  return out.says.length ? out : null;
}
/** For the tests and the panel's screen-reader names. */
export const dialName = (id: DialId): string => DIALS.find(d => d.id === id)!.label;
export const whereIs = (kind: 'gradient' | 'effect', id: string): string | undefined => (kind === 'gradient' ? formOf(id) : finishOf(id))?.label;
