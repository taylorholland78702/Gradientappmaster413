import { afterEach, describe, expect, it } from 'vitest';
import { FINISHES, finishOf, FORMS, formOf } from '../../constants/forms';
import { chooseEffect, chooseGradient, choosePalette, colorsApart, effectCount, paletteCharacter } from './choose';
import { EAR_CLASSES, EAR_SAMPLES } from './ear';
import { createHearing, type EarNote, type Heard } from './hear';
import { clearLive, heldByHand, listenLive, takeByHand, withListen } from './listenState';
import { resample } from './measure';

/** What the ear says for these classes, and one kind of sound's fingerprint. */
const note = (said: Record<number, number>, over: Partial<EarNote> = {}, kind = 0): EarNote => ({
  db: -18, bright: 0.4, busy: 0.1, scores: EAR_CLASSES.map(id => said[id] ?? 0), embedding: Array.from({ length: 64 }, (_, i) => (i % 4 === kind ? 1 : 0.1)), ...over,
});
const PIANO = { 132: 0.9, 148: 0.6 }, METAL = { 132: 0.9, 215: 0.3 }, QUIET = note({}, { db: -90 }), TALKING = note({ 0: 0.95, 132: 0.02 });
const play = (h: ReturnType<typeof createHearing>, n: EarNote, seconds: number): Heard => { let r!: Heard; for (let i = 0; i < seconds; i++) r = h.push(n); return r; };

describe('What Listen hears', () => {
  it('names it, and knows tender from heavy', () => {
    const piano = play(createHearing(), note(PIANO), 12), metal = play(createHearing(), note(METAL, { busy: 0.2, bright: 0.8 }, 1), 12);
    expect([piano.kind, piano.name, metal.name]).toEqual(['music', 'Piano', 'Heavy metal']);
    expect(piano.character.hard).toBeLessThan(-0.2);
    expect(metal.character.hard).toBeGreaterThan(0.6);
    expect(metal.drive).toBeGreaterThan(piano.drive);
  });
  it('hears a new part, but not one every few seconds', () => {
    const h = createHearing();
    expect(play(h, note(PIANO), 30).part).toBe(0);
    const near = { embedding: note({}).embedding }, chorus = note(PIANO, { db: -6, busy: 0.35, bright: 0.8, embedding: Array.from(near.embedding, (v, i) => v + (i % 4 === 1 ? 0.75 : 0)) });
    expect(play(h, chorus, 10)).toMatchObject({ part: 1, song: 0 });
    expect(play(h, note(PIANO), 4).part).toBe(1);
  });
  it('waits through talking and silence, and knows another song from the same one going on', () => {
    const h = createHearing();
    play(h, note(PIANO), 20);
    expect(h.push(QUIET).kind).toBe('music'); // a breath
    expect(play(h, QUIET, 4).kind).toBe('quiet');
    expect(play(h, note(PIANO), 8)).toMatchObject({ kind: 'music', song: 0 });
    expect(play(h, TALKING, 6).kind).toBe('talk');
    expect(play(h, note(METAL, {}, 2), 8)).toMatchObject({ kind: 'music', song: 1 });
  });
  it('hears the next song on a shuffled playlist: with no gap, a short one, or only the room between them', () => {
    for (const gap of [[], [QUIET], [note({}, { db: -48 }), note({}, { db: -48 })]]) {
      const h = createHearing();
      expect(play(h, note(PIANO), 40).song).toBe(0);
      for (const g of gap) h.push(g);
      const next = play(h, note(METAL, { busy: 0.2, bright: 0.8 }, 1), 7);
      expect(next).toMatchObject({ song: 1, name: 'Heavy metal' });
      expect(next.heard).toBeGreaterThanOrEqual(4); // enough to choose by at once
      expect(play(h, note(METAL, { busy: 0.2, bright: 0.8 }, 1), 40).song).toBe(1);
    }
  });
  it('hears a soft song after a loud one', () => {
    const h = createHearing();
    play(h, note(METAL, { db: -12, busy: 0.2 }, 1), 30); h.push(QUIET);
    expect(play(h, note(PIANO, { db: -42 }), 7)).toMatchObject({ song: 1, name: 'Piano' });
  });
  it('takes a pause, or the same song getting louder, for the same song', () => {
    const h = createHearing();
    play(h, note(PIANO), 30); h.push(QUIET);
    expect(play(h, note(PIANO, { db: -8, busy: 0.2 }), 30).song).toBe(0);
  });
  it('says so when it can’t tell', () => { expect(play(createHearing(), note({ 132: 0.05 }), 8).kind).toBe('unsure'); });
  it('takes the newest second at any rate', () => {
    const rate = 48000, tone = Float32Array.from({ length: rate * 1.1 }, (_, i) => Math.sin((2 * Math.PI * 440 * i) / rate)), out = resample(tone, rate);
    expect(out.length).toBe(EAR_SAMPLES);
    expect(Math.sqrt(out.slice(200, -200).reduce((s, v) => s + v * v, 0) / (EAR_SAMPLES - 400))).toBeCloseTo(Math.SQRT1_2, 1);
  });
});

describe('What Listen chooses', () => {
  const calm = play(createHearing(), note(PIANO, { busy: 0.05 }), 20), loud = play(createHearing(), note(METAL, { busy: 0.25, bright: 0.85, db: -8 }, 1), 20);
  const share = (of: () => boolean, n = 400) => { let hits = 0; for (let i = 0; i < n; i++) if (of()) hits++; return hits / n; };
  it('suits the music without always being the same', () => {
    const soft = new Set(FORMS.filter(f => ['blend', 'cloud', 'waves', 'growth'].includes(f.id)).flatMap(f => f.items));
    expect(share(() => soft.has(chooseGradient(calm)))).toBeGreaterThan(share(() => soft.has(chooseGradient(loud))) + 0.2);
    expect(new Set(Array.from({ length: 100 }, () => chooseGradient(calm))).size).toBeGreaterThan(15);
    const harsh = new Set(FINISHES.filter(f => ['glitch', 'cut'].includes(f.id)).flatMap(f => f.items));
    expect(share(() => harsh.has(chooseEffect(calm, [], false, false)!))).toBeLessThan(0.05);
    expect(share(() => harsh.has(chooseEffect(loud, [], false, false)!))).toBeGreaterThan(0.2);
    expect(effectCount(calm.drive)).toBeLessThan(effectCount(loud.drive));
  });
  it('never tears the picture with Reduce flashing on, or recolors kept colors', () => {
    for (let i = 0; i < 300; i++) expect(['glitch', 'datamosh', 'signalloss', 'duotone', 'thin-film']).not.toContain(chooseEffect(loud, [], true, true));
  });
  it('gives another song nothing like the last look, even when it is the same kind of music', () => {
    for (const h of [calm, loud]) for (let i = 0; i < 150; i++) {
      const a = { gradient: chooseGradient(h), colors: choosePalette(h, 'waves').colors, effects: [chooseEffect(h, [], false, false)!] }, away = { away: a };
      const g = chooseGradient(h, away);
      expect(formOf(g)?.id).not.toBe(formOf(a.gradient)?.id);
      expect(finishOf(chooseEffect(h, [], false, false, away)!)?.id).not.toBe(finishOf(a.effects[0])?.id);
      expect(colorsApart(choosePalette(h, 'waves', away).colors, a.colors)).toBeGreaterThan(0.1);
    }
  });
  it('leans warm for warm music', () => {
    const warm = { ...calm, character: { hard: 0, warm: 0.9, dark: 0, electric: 0 } }, cool = { ...warm, character: { ...warm.character, warm: -0.8 } };
    const mean = (h: Heard) => Array.from({ length: 200 }, () => paletteCharacter(choosePalette(h, 'waves').colors).warm).reduce((a, b) => a + b, 0) / 200;
    expect(mean(warm)).toBeGreaterThan(mean(cool) + 0.4);
  });
});

describe('Keeping a look while Listen moves it', () => {
  afterEach(clearLive);
  it('keeps what is on screen, not where the sliders were', () => {
    Object.assign(listenLive, { on: true, values: { fieldScale: 2, fieldShapeB: 1.5 }, weights: { bloom: 0.4, film: 0.01 } });
    const look = { gradientType: 'waves', fieldScale: 1, fieldShapes: { waves: [0.8, 1] }, activeEffects: ['bloom', 'film', 'grain'], blendEffects: {} };
    expect(withListen(look)).toEqual({ gradientType: 'waves', fieldScale: 2, fieldShapes: { waves: [0.8, 1.5] }, activeEffects: ['bloom', 'grain'], blendEffects: { bloom: 0.4 } });
    takeByHand('fieldScale');
    expect([listenLive.values.fieldScale, heldByHand.has('fieldScale')]).toEqual([undefined, true]);
  });
});
