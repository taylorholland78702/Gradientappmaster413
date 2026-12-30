import { MIDDLE, dialValue, type DialControl, type DialControls, type DialId } from '../dials';
import type { Heard } from './hear';

// How Listen moves the sliders. Nothing jumps: every slider is always gliding towards somewhere, and where that is comes from two things.
// A plan, drawn up for each part of the song and nudged every little while, sends a few sliders far and the rest a little way; and the
// music itself pushes groups of them, so louder opens the picture up and calmer slows it down.

type Dial = Exclude<DialId, 'color' | 'music'>;
const DIAL_LIST: Dial[] = ['scale', 'detail', 'motion', 'finish', 'range'];
/** How far from where it rests each kind may go, as a share of the way to its end. */
const ROOM: Record<Dial, number> = { scale: 0.6, detail: 0.75, motion: 0.6, finish: 0.65, range: 0.6 };
/** All of it scaled by the How far slider, 0 to 1. */
const reach = (howFar: number): number => 0.4 + 0.85 * howFar;
/** Seconds between changes of plan inside a part, from intense to calm. */
const NEXT_FAST = 7, NEXT_SLOW = 16;
/** Each of the two steps that smooth a glide, in seconds. A slider is most of the way after about three times this. */
const GLIDE = 2.2;
const LEADS = 4;

/** Whole numbers with only a few places to be, and counts, would show as a jump, so they stay put. */
export const canGlide = (c: DialControl): boolean => c.turn !== 0 && !(c.step >= 1 && (c.max - c.min) / c.step <= 14) && !/(Count|Iterations|Octaves|Symmetry|Sides|Segments|Seed|PatternScale)$/i.test(c.key);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** What the music asks of each kind of slider, about -1 to 1. */
export function pushOf(h: Heard): Record<Dial, number> {
  return {
    motion: (h.drive - 0.42) * 2.2 + (h.level - 0.5) * 0.5, finish: (h.drive - 0.42) * 1.2 + (h.level - 0.5) * 1.1, detail: (h.busy - 0.4) * 1.4 + (h.level - 0.5) * 0.4,
    scale: (h.level - 0.5) * 1.5, range: (h.bright - 0.45) * 1.5,
  };
}

interface Track { rest: number; plan: number; /** The two smoothing steps, -1 to 1. */ near: number; at: number; to: number; seen: number }
export interface Step { values: Record<string, number>; dials: Partial<Record<DialId, number>>; moving: string[] }

export function createEvolver(random: () => number = Math.random) {
  let tracks = new Map<string, Track>(), look = '', part = -1, sinceNudge = 0;
  const far = () => (random() < 0.5 ? -1 : 1) * (0.6 + random() * 0.4), little = () => (random() * 2 - 1) * 0.3;

  /** A new plan: the ones that lead go somewhere clearly different from where they are. */
  function plan(leads: number, all: boolean) {
    const keys = [...tracks.keys()].map(k => ({ k, r: random() })).sort((a, b) => a.r - b.r).map(x => x.k);
    keys.forEach((k, i) => {
      const t = tracks.get(k)!;
      if (i < leads) { const v = far(); t.plan = Math.abs(v - t.plan) < 0.7 ? -v : v; } else if (all) t.plan = little();
    });
  }

  /** `base` is what the settings themselves say. `held` are left to the hand; `frozen` stay exactly where they are. */
  function step(dt: number, id: string, controls: DialControls, base: Record<string, number>, heard: Heard | null, howFar: number, held: Set<string>, isFrozen: (key: string) => boolean = () => false): Step {
    const list = DIAL_LIST.flatMap(dial => {
      const own = controls[dial].filter(canGlide);
      // An effect's part that is off (dust, a tint) stays off.
      return own.filter(c => !held.has(c.key) && Number.isFinite(base[c.key]) && !(dial === 'finish' && c.min === 0 && base[c.key] === 0)).map(c => ({ c, dial, share: own.length }));
    });
    const isNew = id !== look;
    if (isNew) { look = id; held.clear(); }
    const kept = new Map<string, Track>();
    let added = false;
    for (const { c } of list) {
      const rest = base[c.key], old = isNew ? undefined : tracks.get(c.key);
      if (old && Math.abs(old.seen - rest) < 1e-6) { kept.set(c.key, old); continue; }
      kept.set(c.key, { rest, seen: rest, plan: 0, near: 0, at: 0, to: 0 });
      added = true;
    }
    // Settings that changed under it: one or two is a hand on a slider, which is then theirs; many is another look (undo, a preset).
    if (!isNew && tracks.size) {
      const changed = [...tracks].filter(([k, t]) => Number.isFinite(base[k]) && Math.abs(t.seen - base[k]) >= 1e-6 && kept.has(k)).map(([k]) => k);
      if (changed.length && changed.length <= Math.max(2, tracks.size * 0.4)) for (const k of changed) { held.add(k); kept.delete(k); }
    }
    tracks = kept;
    if (isNew || added) plan(isNew ? LEADS : 1, isNew);

    const isMusic = !!heard && (heard.kind === 'music' || heard.kind === 'unsure');
    if (heard && isMusic) {
      sinceNudge += dt;
      if (heard.part !== part) { if (part >= 0) plan(LEADS, true); part = heard.part; sinceNudge = 0; }
      else if (sinceNudge > NEXT_SLOW + (NEXT_FAST - NEXT_SLOW) * heard.drive) { plan(2, false); sinceNudge = 0; }
    }
    const push = heard && isMusic ? pushOf(heard) : null, k = 1 - Math.exp(-dt / GLIDE);
    const out: Step = { values: {}, dials: {}, moving: [] }, sums: Partial<Record<DialId, number[]>> = {}, going: { label: string; by: number }[] = [];
    for (const { c, dial, share } of list) {
      const t = tracks.get(c.key);
      if (!t) continue;
      // While nobody is playing, everything holds where it is.
      if (isFrozen(c.key)) t.to = t.near = t.at;
      else if (push) t.to = clamp(clamp(t.plan * (dial === 'motion' ? 0.3 : 0.75) + push[dial] * 0.7, -1, 1) * ROOM[dial] * reach(howFar), -0.9, 0.9);
      t.near += (t.to - t.near) * k;
      t.at += (t.near - t.at) * k;
      out.values[c.key] = dialValue(dial, MIDDLE + MIDDLE * t.at, t.rest, c.step < 1 ? { ...c, step: c.step / 1000 } : c, share);
      (sums[dial] ??= []).push(t.at);
      going.push({ label: c.label, by: Math.abs(t.to - t.at) });
    }
    for (const d in sums) { const s = sums[d as DialId]!; out.dials[d as DialId] = MIDDLE + MIDDLE * s.reduce((a, b) => a + b, 0) / s.length; }
    out.moving = [...new Set(going.filter(g => g.by > 0.05).sort((a, b) => b.by - a.by).map(g => g.label))].slice(0, 3);
    return out;
  }
  return { step };
}

/** Effects come and go by fading. Where each one that is on its way is, 0 to 1. */
export function createFades(seconds = 5) {
  const at = new Map<string, { v: number; to: 0 | 1 }>();
  return {
    in(id: string) { at.set(id, { v: at.get(id)?.v ?? 0, to: 1 }); },
    out(id: string) { at.set(id, { v: at.get(id)?.v ?? 1, to: 0 }); },
    isGoing: (id: string) => at.get(id)?.to === 0,
    get busy() { return at.size > 0; },
    clear() { at.clear(); },
    /** What to draw them at, and which have gone. Those keep a weight of nothing until they are really off, so none flashes back. */
    step(dt: number, active: readonly string[]): { weights: Record<string, number>; gone: string[] } {
      const weights: Record<string, number> = {}, gone: string[] = [];
      for (const [id, f] of at) {
        f.v = clamp(f.v + (f.to ? dt : -dt) / seconds, 0, 1);
        if (f.to === 1 && f.v >= 1 && active.includes(id)) { at.delete(id); continue; }
        if (f.to === 0 && f.v <= 0) { if (!active.includes(id)) { at.delete(id); continue; } gone.push(id); }
        weights[id] = f.v * f.v * (3 - 2 * f.v);
      }
      return { weights, gone };
    },
  };
}
