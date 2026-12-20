import { expandLook } from './shareLink';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { GRADIENT_FAMILIES } from '../constants/gradientEffects';
import { PALETTES, MOOD_PALETTE, MOODS, EFFECTS, SLOW, FAST, NEGATORS, MORE } from '../constants/promptVocab';

// Prompt to look: describe a vibe in a few words and get a look. This is plain word matching on this device, not an AI model:
// colour words pick a palette, mood words pick a gradient, texture words pick effects, and speed words set how lively it is. The
// same words always read the same way (plurals and endings like -ing and -ed count; phrases like "golden hour" and "old tv" are
// read as a whole; "no grain" or "without glitch" leaves that out); a seed picks between equally good gradients so "Make another" gives a different one.
export interface PromptResult { name: string; data: ReturnType<typeof expandLook>; understood: string[]; matched: number }

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const words = (text: string): string[] => text.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').split(/\s+/).filter(Boolean);
const bind = (param: string, band: 'sub' | 'mids' | 'treble' | 'energy', amount: number) => ({ id: `pl-${param}-${band}`, param, band, amount });

// The forms a word might be listed under: itself, without a plural, -ing, -ed, -ly or -y ending.
export function stems(w: string): string[] {
  const out = new Set([w]);
  if (w.length > 3) {
    if (w.endsWith('ies')) out.add(w.slice(0, -3) + 'y');
    if (w.endsWith('es')) out.add(w.slice(0, -2));
    if (w.endsWith('s')) out.add(w.slice(0, -1));
    if (w.endsWith('ing')) { out.add(w.slice(0, -3)); out.add(w.slice(0, -3) + 'e'); }
    if (w.endsWith('ed')) { out.add(w.slice(0, -2)); out.add(w.slice(0, -1)); }
    if (w.endsWith('ly')) out.add(w.slice(0, -2));
    if (w.endsWith('y')) out.add(w.slice(0, -1));
    if (w.endsWith('ier') || w.endsWith('est')) out.add(w.slice(0, -3));
  }
  return [...out];
}

const MOD_KEYS = new Set(MODULATABLE_PARAMS.map(p => p.key));
const GRADIENT_LABEL = new Map(GRADIENT_FAMILIES.flatMap(f => f.members.map(m => [m.type as string, `${f.label} ${m.label}`] as const)));

/** Turns a description into a look. `seed` varies the pick among equally good gradients. Returns null for an empty description. */
export function lookFromPrompt(text: string, seed = 0): PromptResult | null {
  const all = words(text);
  if (!all.length) return null;
  // A negator switches off the word after it ("no grain", "without glitch"); those words are set aside and reported.
  const left: string[] = [];
  const ws: string[] = [];
  for (let i = 0; i < all.length; i++) {
    if (NEGATORS.includes(all[i]) && i + 1 < all.length) { left.push(all[i + 1]); i++; continue; }
    ws.push(all[i]);
  }
  // Phrases are matched on the cleaned text, so a negated word cannot complete one.
  const flat = ` ${ws.join(' ')} `;
  const count = (e: { words: string[]; phrases?: string[] }) =>
    ws.filter(w => stems(w).some(s => e.words.includes(s))).length + (e.phrases ?? []).filter(p => flat.includes(` ${p} `)).length * 2;
  const understood: string[] = [];
  let matched = 0;

  const moods = MOODS.map(m => ({ m, n: count(m) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const mood = moods[0]?.m;
  const palScores = PALETTES.map(p => ({ p, n: count(p) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const named = palScores[0]?.p;
  const pal = named ?? PALETTES.find(p => p.name === MOOD_PALETTE[mood?.name ?? '']) ?? PALETTES[hash(ws.join(' ')) % PALETTES.length];
  if (named) { understood.push(`${pal.name} colours`); matched++; } else understood.push(`${pal.name} colours (a guess)`);
  if (mood) { understood.push(`${mood.name} mood`); matched++; }
  // A second mood adds its gradients too, so "dark and dreamy" draws from both.
  const second = moods[1] && moods[1].n >= (moods[0]?.n ?? 0) ? moods[1].m : null;
  if (second) understood.push(`${second.name} mood`);
  const poolIds = mood ? [...mood.gradients, ...(second?.gradients ?? [])] : MOODS.flatMap(m => m.gradients);
  const pool = [...new Set(poolIds)].filter(g => MOD_KEYS.has(`${g}Scale`) && MOD_KEYS.has(`${g}Speed`));
  const gradient = pool[(hash(ws.join(' ')) + seed) % pool.length];
  understood.push(GRADIENT_LABEL.get(gradient) ?? gradient);

  const effects: string[] = [];
  for (const e of EFFECTS) if (count(e) > 0) { for (const id of e.ids) if (!effects.includes(id)) effects.push(id); understood.push(e.name); matched++; }
  const slowN = ws.filter(w => stems(w).some(s => SLOW.includes(s))).length, fastN = ws.filter(w => stems(w).some(s => FAST.includes(s))).length;
  const strong = ws.some((w, i) => MORE.includes(w) && i + 1 < ws.length && stems(ws[i + 1]).some(s => SLOW.includes(s) || FAST.includes(s)));
  const speed = fastN > slowN ? (strong ? 2.4 : 1.9) : slowN > 0 ? (strong ? 0.4 : 0.6) : 1.4;
  if (slowN || fastN) { understood.push(speed > 1 ? 'lively' : 'slow'); matched++; }
  if (left.length) understood.push(`left out ${left.join(', ')}`);

  const audioBindings = [bind(`${gradient}Scale`, 'sub', 1.2), bind(`${gradient}Speed`, 'treble', speed)];
  const name = all.slice(0, 4).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  return {
    name,
    understood,
    matched,
    data: expandLook({
      gradientType: gradient,
      gradientColors: pal.colours, targetColors: pal.colours, baseAIColors: pal.colours,
      activeEffects: effects.slice(0, 3),
      isAudioEnabled: true, isAudioReactive: true, autoGainEnabled: true, audioHueDrift: 0,
      audioBindings,
    }),
  };
}
