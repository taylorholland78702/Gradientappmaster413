import { expandLook } from './shareLink';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { GRADIENT_FAMILIES } from '../constants/gradientEffects';

// Prompt to look: describe a vibe in a few words and get a look. This is plain word matching on this device, not an AI model:
// colour words pick a palette, mood words pick a gradient, texture words pick effects, and speed words set how lively it is. The
// same words always read the same way; a seed picks between equally good gradients so "Make another" gives a different one.
export interface PromptResult { name: string; data: ReturnType<typeof expandLook>; understood: string[]; matched: number }

const PALETTES: { name: string; words: string[]; colours: string[] }[] = [
  { name: 'sunset', words: ['sunset', 'sunrise', 'dusk', 'dawn', 'peach', 'coral'], colours: ['#1c0a1a', '#c4358a', '#ff7a3d', '#ffd98a'] },
  { name: 'ocean', words: ['ocean', 'sea', 'water', 'blue', 'aqua', 'wave', 'underwater', 'deep'], colours: ['#02101c', '#0f5a9a', '#23b4d8', '#e0faff'] },
  { name: 'forest', words: ['forest', 'green', 'moss', 'jungle', 'leaf', 'garden', 'nature', 'fern'], colours: ['#02100a', '#0f6a3a', '#59c070', '#f0ffd0'] },
  { name: 'neon', words: ['neon', 'cyber', 'synthwave', 'vapor', 'vaporwave', 'arcade', 'electric'], colours: ['#07020f', '#e0338a', '#2fe0ff', '#ffe24a'] },
  { name: 'pastel', words: ['pastel', 'candy', 'soft', 'sweet', 'baby', 'cotton'], colours: ['#2a2036', '#f4a6c8', '#a6d8f4', '#fff4c8'] },
  { name: 'mono', words: ['mono', 'monochrome', 'grey', 'gray', 'greyscale', 'silver', 'noir', 'black'], colours: ['#050505', '#3a3a3a', '#9a9a9a', '#ffffff'] },
  { name: 'fire', words: ['fire', 'ember', 'embers', 'lava', 'red', 'hot', 'flame', 'burning', 'volcano'], colours: ['#140202', '#b01c0b', '#ff7a1f', '#ffe08a'] },
  { name: 'ice', words: ['ice', 'icy', 'frost', 'frozen', 'cold', 'arctic', 'winter', 'snow'], colours: ['#04101c', '#2a6aa8', '#9fd8f0', '#ffffff'] },
  { name: 'gold', words: ['gold', 'golden', 'amber', 'honey', 'warm', 'brass'], colours: ['#120a02', '#b8620f', '#f2b134', '#fff1c9'] },
  { name: 'rose', words: ['rose', 'pink', 'blush', 'magenta', 'romantic'], colours: ['#1a0a10', '#b03a60', '#ff8fb0', '#fff0f4'] },
  { name: 'violet', words: ['violet', 'purple', 'lavender', 'indigo', 'amethyst', 'twilight'], colours: ['#0b0418', '#4a2bb0', '#b05fe0', '#f0e0ff'] },
  { name: 'midnight', words: ['midnight', 'night', 'dark', 'moon', 'space', 'galaxy', 'cosmic', 'stars', 'starry'], colours: ['#02021a', '#1a2a8a', '#4a6af0', '#c8d8ff'] },
  { name: 'earth', words: ['earth', 'desert', 'sand', 'clay', 'terracotta', 'autumn', 'rust', 'brown'], colours: ['#1a0e08', '#a8481f', '#e0a060', '#f6e6c8'] },
  { name: 'acid', words: ['acid', 'lime', 'toxic', 'radioactive', 'slime'], colours: ['#040a02', '#4ab010', '#b8f020', '#faffb0'] },
  { name: 'mint', words: ['mint', 'teal', 'turquoise', 'seafoam', 'fresh'], colours: ['#02100f', '#0fa88a', '#59e0b8', '#f4ffd9'] },
];
// When no colour is named, a mood suggests one.
const MOOD_PALETTE: Record<string, string> = { calm: 'ocean', energetic: 'neon', organic: 'forest', space: 'midnight', retro: 'gold', fiery: 'fire', dreamy: 'pastel', geometric: 'neon' };

const MOODS: { name: string; words: string[]; gradients: string[] }[] = [
  { name: 'calm', words: ['calm', 'peaceful', 'ambient', 'chill', 'gentle', 'relaxing', 'quiet', 'serene', 'meditation', 'sleep', 'lofi'], gradients: ['smoke', 'liquidlight', 'oilcells', 'caustics', 'mercury', 'drape', 'glass', 'contour'] },
  { name: 'dreamy', words: ['dreamy', 'dream', 'hazy', 'misty', 'foggy', 'ethereal', 'soft', 'floaty', 'cloud', 'clouds'], gradients: ['bokeh', 'smoke', 'holographic', 'iridescent', 'glass', 'curtains', 'liquidlight'] },
  { name: 'energetic', words: ['energetic', 'energy', 'club', 'rave', 'party', 'dance', 'dancing', 'techno', 'house', 'festival', 'bass', 'loud', 'banger', 'hype', 'frantic', 'wild'], gradients: ['lightrails', 'prismspokes', 'starfield', 'vortex', 'rays', 'spectral', 'wake', 'epicycle'] },
  { name: 'organic', words: ['organic', 'alive', 'living', 'creature', 'creatures', 'tentacle', 'tentacles', 'sea', 'flower', 'flowers', 'bloom', 'plant', 'plants', 'roots', 'seed', 'seeds', 'jellyfish'], gradients: ['anemone', 'dandelion', 'parasite', 'wake', 'flow', 'ribbon', 'phyllo', 'curtains'] },
  { name: 'space', words: ['space', 'galaxy', 'cosmic', 'stars', 'starry', 'universe', 'nebula', 'orbit', 'planet', 'night'], gradients: ['starfield', 'constellation', 'eclipse', 'wake', 'epicycle', 'orbfield', 'bokeh'] },
  { name: 'geometric', words: ['geometric', 'grid', 'pattern', 'architecture', 'tiles', 'minimal', 'clean', 'lines', 'structured', 'crystal', 'facets'], gradients: ['facetdrift', 'isogrid', 'linemaze', 'warpgrid', 'capsulestack', 'petaltiles', 'phyllo', 'beadspokes'] },
  { name: 'fiery', words: ['fire', 'ember', 'embers', 'lava', 'flame', 'burning', 'volcano', 'inferno', 'hot'], gradients: ['embers', 'rays', 'vortex', 'smoke', 'lightrails'] },
  { name: 'watery', words: ['water', 'ocean', 'sea', 'rain', 'rippling', 'ripple', 'pool', 'underwater', 'river', 'liquid'], gradients: ['caustics', 'waves', 'liquid', 'oilcells', 'liquidlight', 'mercury', 'glass'] },
  { name: 'retro', words: ['retro', 'vintage', 'nostalgic', 'nostalgia', 'analog', 'analogue', 'old', '80s', '90s', '70s', 'throwback'], gradients: ['lightrails', 'starfield', 'bands', 'prismspokes', 'holographic', 'wake'] },
];

const EFFECTS: { name: string; words: string[]; ids: string[] }[] = [
  { name: 'grain', words: ['grain', 'grainy', 'film', 'gritty', 'analog', 'analogue', 'texture', 'textured', 'dusty'], ids: ['grain'] },
  { name: 'glow', words: ['glow', 'glowing', 'bloom', 'radiant', 'luminous', 'shining', 'dreamy', 'bright'], ids: ['bloom'] },
  { name: 'vignette', words: ['vignette', 'moody', 'cinematic', 'dark', 'dim', 'shadowy'], ids: ['vignette'] },
  { name: 'VHS', words: ['vhs', 'tape', 'retro', 'vintage', '80s', '90s', 'camcorder'], ids: ['vhs'] },
  { name: 'cathode screen', words: ['crt', 'tv', 'television', 'monitor', 'screen', 'scanlines', 'cathode'], ids: ['crt', 'screenshot'] },
  { name: 'signal loss', words: ['glitch', 'glitchy', 'broken', 'static', 'corrupted', 'distorted', 'interference', 'noisy', 'signal'], ids: ['signalloss'] },
  { name: 'soft focus', words: ['blur', 'blurry', 'foggy', 'hazy', 'misty', 'soft', 'out-of-focus'], ids: ['frostglass'] },
  { name: 'feedback', words: ['trails', 'trailing', 'feedback', 'tunnel', 'echo', 'infinite', 'psychedelic', 'trippy'], ids: ['pedal'] },
];

const SLOW = ['slow', 'slowly', 'calm', 'gentle', 'ambient', 'sleepy', 'lazy', 'drifting', 'peaceful', 'chill', 'lofi'];
const FAST = ['fast', 'quick', 'frantic', 'wild', 'rave', 'club', 'hype', 'intense', 'energetic', 'techno', 'frenetic', 'manic'];

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const words = (text: string): string[] => text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean);
const bind = (param: string, band: 'sub' | 'mids' | 'treble' | 'energy', amount: number) => ({ id: `pl-${param}-${band}`, param, band, amount });

const MOD_KEYS = new Set(MODULATABLE_PARAMS.map(p => p.key));
const GRADIENT_LABEL = new Map(GRADIENT_FAMILIES.flatMap(f => f.members.map(m => [m.type as string, `${f.label} ${m.label}`] as const)));

/** Turns a description into a look. `seed` varies the pick among equally good gradients. Returns null for an empty description. */
export function lookFromPrompt(text: string, seed = 0): PromptResult | null {
  const ws = words(text);
  if (!ws.length) return null;
  const has = (list: string[]) => ws.filter(w => list.includes(w)).length;
  const understood: string[] = [];
  let matched = 0;

  // Mood first: it picks the gradient (and, if no colour is named, the palette).
  const moods = MOODS.map(m => ({ m, n: has(m.words) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const mood = moods[0]?.m;
  // Colour: the best-matching palette, else one suggested by the mood, else one chosen from the words.
  const pal = PALETTES.map(p => ({ p, n: has(p.words) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n)[0]?.p
    ?? PALETTES.find(p => p.name === MOOD_PALETTE[mood?.name ?? '']) ?? PALETTES[hash(ws.join(' ')) % PALETTES.length];
  if (has(pal.words)) { understood.push(`${pal.name} colours`); matched++; } else understood.push(`${pal.name} colours (a guess)`);
  if (mood) { understood.push(`${mood.name} mood`); matched++; }
  const pool = (mood?.gradients ?? MOODS.flatMap(m => m.gradients)).filter(g => MOD_KEYS.has(`${g}Scale`) && MOD_KEYS.has(`${g}Speed`));
  const gradient = pool[(hash(ws.join(' ')) + seed) % pool.length];
  understood.push(GRADIENT_LABEL.get(gradient) ?? gradient);

  const effects: string[] = [];
  for (const e of EFFECTS) if (has(e.words)) { for (const id of e.ids) if (!effects.includes(id)) effects.push(id); understood.push(e.name); matched++; }
  const speed = has(FAST) > has(SLOW) ? 1.9 : has(SLOW) > 0 ? 0.6 : 1.4;
  if (has(FAST) || has(SLOW)) { understood.push(speed > 1 ? 'lively' : 'slow'); matched++; }

  const audioBindings = [bind(`${gradient}Scale`, 'sub', 1.2), bind(`${gradient}Speed`, 'treble', speed)];
  const name = ws.slice(0, 4).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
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
