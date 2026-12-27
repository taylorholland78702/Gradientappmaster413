import { EFFECT_GROUPS } from './effectGroups';
import { EFFECT_LABELS } from './effectRegistry';
import { GRADIENT_DISPLAY_NAMES, GRADIENT_FAMILIES, type GradientType } from './gradientEffects';
import { GRADIENT_GROUPS } from './gradientGroups';
import { READY_LOOKS } from './readyLooks';

export type SceneKind = 'gradients' | 'effects' | 'looks';
/** One thing the scene browser can turn on. `key` is also the name of its moving picture, src/assets/loops/<key>.webp. */
export interface Scene { key: string; kind: SceneKind; id: string; name: string; group: string }

const byName = <T extends { label: string }>(list: T[]) => [...list].sort((a, b) => a.label.localeCompare(b.label));
const inFamily = new Set(GRADIENT_FAMILIES.map(f => f.id));

const gradients: Scene[] = [
  // Every mode is its own scene, under its gradient's name.
  ...byName(GRADIENT_FAMILIES).flatMap(f => byName(f.members).map(m => ({ key: `g-${m.type}`, kind: 'gradients' as const, id: m.type, name: m.label, group: f.label }))),
  ...byName(GRADIENT_GROUPS.flatMap(g => g.items).filter(id => !inFamily.has(id)).map(id => ({ id, label: GRADIENT_DISPLAY_NAMES[id as GradientType] })))
    .map(g => ({ key: `g-${g.id}`, kind: 'gradients' as const, id: g.id, name: g.label, group: 'More gradients' })),
];
const effects: Scene[] = EFFECT_GROUPS.flatMap(g => byName(g.items.map(id => ({ id, label: EFFECT_LABELS[id] })))
  .map(e => ({ key: `e-${e.id}`, kind: 'effects' as const, id: e.id, name: e.label, group: g.label })));
const looks: Scene[] = READY_LOOKS.flatMap(g => g.looks.map(l => ({ key: `l-${l.id}`, kind: 'looks' as const, id: l.id, name: l.name, group: g.label })));

export const SCENES: Scene[] = [...gradients, ...effects, ...looks];

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const KIND_WORDS: Record<SceneKind, string> = { gradients: 'gradient', effects: 'effect', looks: 'look' };

/** The scenes that have every word typed in their name, group or kind, those whose name starts with it first. */
export function findScenes(text: string, scenes: Scene[] = SCENES): Scene[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return scenes;
  const found = scenes.filter(s => { const all = plain(`${s.name} ${s.group} ${KIND_WORDS[s.kind]}s`); return words.every(w => all.includes(w)); });
  const rank = (s: Scene) => { const n = plain(s.name); return n.startsWith(words[0]) ? 0 : n.includes(words[0]) ? 1 : 2; };
  return found.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i).map(x => x.s);
}

/** In order, under their group names. */
export function groupScenes(scenes: Scene[]): { label: string; items: Scene[] }[] {
  const out: { label: string; items: Scene[] }[] = [];
  for (const s of scenes) {
    const last = out[out.length - 1];
    if (last?.label === s.group && last.items[0].kind === s.kind) last.items.push(s); else out.push({ label: s.group, items: [s] });
  }
  return out;
}
