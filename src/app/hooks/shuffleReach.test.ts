import { beforeAll, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useRandomization } from './useRandomization';
import audioPanel from '../components/AudioPanel.tsx?raw';
import effectsTab from '../components/EffectsTab.tsx?raw';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { SHARE_OWNED_BY } from '../constants/shareRelevance';
import { motionSettings, setMotionSettings } from '../utils/audioMotion';
import { partsOf } from '../utils/shuffleHolds';
import { rollColorCount, rollStops } from '../utils/rollPalette';

// Runs the real Shuffle a great many times and records every value it gives each setting. A setting it never changes,
// or a mode it never picks, has to be listed here with a reason.
const STAYS: Record<string, string> = {
  captionText: 'your own words',
  photoOpacity: 'Shuffle leaves Photo alone: it needs a picture of yours', photoBlendMode: 'the same',
  photoLookPhase: 'only used by saved looks', photoLookChroma: 'only used by saved looks', photoLookGlow: 'only used by saved looks',
  filmBurnFlash: 'flashing is never switched on for you', invertStrobe: 'flashing is never switched on for you',
  angleCenterX: 'off-center on purpose only', angleCenterY: 'off-center on purpose only',
  zoom: 'the view, not the look', targetZoom: 'the view, not the look',
  fieldShapeA: 'set together as fieldShapes', fieldShapeB: 'set together as fieldShapes', fieldShapeC: 'set together as fieldShapes',
  baseAIColors: 'cleared', submittedAIPrompt: 'cleared', isMultiFxMode: 'not a look setting', showRatingUI: 'not a look setting',
  // Shuffle Colors places the stops itself (rollPalette).
  paletteStops: 'reset with new colors', paletteBias: 'has no control', paletteSharp: 'has no control',
};

type Seen = Map<string, Set<string>>;
const look: Seen = new Map(), sound: Seen = new Map(), levels = new Set<string>();
let into = look;
let shuffle: ReturnType<typeof useRandomization>;
const note = (key: string, value: string) => { const s = into.get(key) ?? new Set(); s.add(value); into.set(key, s); };

beforeAll(() => {
  const given: Record<string, unknown> = {
    colorFamilyRef: { current: { enabled: false, anchor: null } }, activeEffects: [], adjustColorArrayLength: (c: unknown) => c, gradientAngle: 0,
    gradientColors: [{ r: 1, g: 2, b: 3 }, { r: 200, g: 2, b: 3 }, { r: 1, g: 200, b: 3 }], gradientType: 'noise', isAudioEnabled: false, isAudioReactive: false,
    isMobile: false, ratedResults: [], randomColor: () => ({ r: 1, g: 1, b: 1 }), randomHexColor: () => `#${Math.floor(Math.random() * 1e6)}`, saveCurrentState: () => {},
    resolutionMultiplier: 1, applyLookValues: (l: { params?: object }) => { for (const [k, v] of Object.entries(l.params ?? {})) note(k, JSON.stringify(v)); },
  };
  const params = new Proxy(given, {
    get: (t, k: string) => (k in t ? t[k] : !k.startsWith('set') ? 1
      : (v: unknown) => note(k[3].toLowerCase() + k.slice(4), typeof v === 'function' ? `${Math.random()}` : JSON.stringify(v))),
  });
  const Host = () => { shuffle = useRandomization(params as unknown as Parameters<typeof useRandomization>[0]); return null; };
  renderToStaticMarkup(createElement(Host));
  for (let i = 0; i < 1200; i++) shuffle.evolveWithFactor(1);
  into = sound;
  for (let i = 0; i < 200; i++) { const was = motionSettings.level; shuffle.shuffleAudiovisuals(); expect(motionSettings.level).not.toBe(was); levels.add(motionSettings.level); }
}, 60_000);

describe('what Shuffle reaches', () => {
  it('changes every setting of a look', () => {
    const keys = new Set([...MODULATABLE_PARAMS.filter(m => !m.target).map(m => m.key), ...Object.keys(SHARE_OWNED_BY), ...look.keys()]);
    expect([...keys].filter(k => partsOf(k).length && (look.get(k)?.size ?? 0) < 2 && !(k in STAYS))).toEqual([]);
  });
  it('stays inside every slider', () => {
    const out = MODULATABLE_PARAMS.filter(m => !m.target && look.has(m.key)).filter(m => [...look.get(m.key)!].map(Number).some(v => v < m.min - 1e-6 || v > m.max + 1e-6)).map(m => m.key);
    expect(out).toEqual([]);
  });
  it('picks every mode the Effects panel offers', () => {
    const missed: string[] = [];
    let rows = 0;
    for (const [, setter, options] of effectsTab.matchAll(/<TabGrid [^\n]*?onChange=\{set(\w+)\} options=\{\[(.*?)\]\}/g)) {
      const key = setter[0].toLowerCase() + setter.slice(1);
      if (key in STAYS) continue;
      rows++;
      for (const [, id] of options.matchAll(/id: '([^']+)'/g)) if (!look.get(key)?.has(JSON.stringify(id))) missed.push(`${key}: ${id}`);
    }
    expect(rows).toBeGreaterThan(40);
    expect(missed).toEqual([]);
  });
  it('changes how much sound moves the picture, but never switches it off', () => {
    expect([...levels].sort()).toEqual(['gentle', 'normal', 'strong']);
  });
  it('changes the sound settings of the Audio panel', () => {
    for (const k of ['audioHueDrift', 'audioBindings', 'bassMultiplier', 'zoomBeatEnabled', 'shakeBeatEnabled', 'contrastBeatEnabled', 'paletteBeatEnabled', 'subBassBeatSync', 'bassBeatSync', 'midsBeatSync', 'trebleBeatSync']) expect(sound.get(k)?.size ?? 0, k).toBeGreaterThan(1);
    // Yours, not the look's: never touched.
    for (const k of ['reduceFlash', 'audioLatencyMs', 'audioSource']) expect(sound.has(k), k).toBe(false);
    expect(audioPanel).toContain('useSyncExternalStore(subscribeMotion');
  });
  it('cuts Shuffle Colors to 3 to 6 colors, in order from end to end', () => {
    const counts = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const n = rollColorCount(), stops = rollStops(n);
      counts.add(n);
      if (!stops) continue;
      expect([stops.length, stops[0], stops[n - 1]]).toEqual([n, 0, 1]);
      for (let k = 1; k < n; k++) expect(stops[k] - stops[k - 1]).toBeGreaterThan(0.05);
    }
    expect([...counts].sort()).toEqual([3, 4, 5, 6]);
  });
  it('leaves a turned-off level off when a whole look is shuffled', () => {
    setMotionSettings({ level: 'off' });
    shuffle.shuffleAudiovisuals('noise');
    expect(motionSettings.level).toBe('off');
    shuffle.shuffleAudiovisuals();
    expect(motionSettings.level).not.toBe('off');
  });
});
