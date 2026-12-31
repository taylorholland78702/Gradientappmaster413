import { EAR_CLASSES } from './ear';
import type { Measured } from './measure';

// From the ear's answers, one about every second, to what Listen works with: what is playing, what it is like, how strong it is right
// now against the rest of the song, and when it moves on to a new part.

/** What music is like, each from -1 to 1. */
export interface Character { /** Tender to aggressive. */ hard: number; /** Cool to warm. */ warm: number; /** Light to dark. */ dark: number; /** Played by hand to made by machine. */ electric: number }
export type HeardKind = 'quiet' | 'talk' | 'music' | 'unsure';
export interface Heard {
  kind: HeardKind;
  /** 'Piano', 'Heavy metal', or 'Music' when nothing stands out. */
  name: string;
  character: Character;
  /** Loudness against the song so far, 0 to 1. */ level: number;
  bright: number; /** How much is going on, 0 to 1. */ busy: number;
  /** 0 calm to 1 intense, from all of it together. */ drive: number;
  /** Counts up when a new part of the song begins, and when another song does. */
  part: number; song: number;
  /** Seconds of music heard since the song began. */ heard: number;
}
export interface EarNote extends Measured { scores: ArrayLike<number>; embedding: ArrayLike<number> }

type Trait = [name: string, classes: number[], least: number, hard: number, warm: number, dark: number, electric: number];
/** What it can name: which classes say so (numbers from AudioSet), how sure they have to be, and what such music is like. The ear is
 *  much surer about instruments than about styles, so a style needs far less. */
const NAMES: Trait[] = [
  ['Heavy metal', [215, 275], 0.05, 1, -0.2, 0.9, 0.3], ['Punk', [216], 0.07, 0.9, 0.2, 0.3, 0.2], ['Rock', [214, 217, 218, 219, 220], 0.06, 0.6, 0.3, 0.2, 0.1],
  ['Hip hop', [212, 31, 213], 0.05, 0.4, 0.1, 0.4, 0.6], ['Reggae', [223, 258], 0.06, -0.1, 0.9, -0.3, 0], ['Disco', [231, 269], 0.06, 0.3, 0.6, -0.5, 0.5],
  ['Funk', [227], 0.05, 0.3, 0.8, -0.2, 0.1], ['Soul', [221, 222], 0.05, -0.2, 0.8, 0, -0.2], ['Jazz', [230, 225], 0.05, -0.2, 0.6, 0.3, -0.6],
  ['Blues', [246], 0.05, 0, 0.5, 0.5, -0.5], ['Country', [224, 226], 0.05, -0.1, 0.8, -0.4, -0.8], ['Folk music', [228], 0.05, -0.4, 0.6, -0.2, -0.9],
  ['Classical music', [232], 0.06, -0.3, 0.2, 0, -0.9], ['Opera', [233], 0.05, 0.1, 0.4, 0.3, -0.9], ['Electronic music', [234, 239, 240], 0.08, 0.2, -0.5, 0.2, 1],
  ['House', [235], 0.05, 0.4, -0.1, 0, 1], ['Techno', [236], 0.04, 0.6, -0.6, 0.6, 1], ['Dubstep', [237], 0.06, 0.9, -0.5, 0.7, 1],
  ['Drum and bass', [238], 0.06, 0.8, -0.3, 0.5, 1], ['Trance', [242], 0.05, 0.4, -0.6, 0, 1], ['Ambient music', [241, 248], 0.05, -0.9, -0.4, 0.2, 0.6],
  ['Latin music', [243, 244], 0.08, 0.3, 0.9, -0.5, -0.4], ['Flamenco', [245], 0.05, 0.3, 0.9, 0.2, -0.9], ['Gospel', [254], 0.05, 0, 0.8, -0.4, -0.5],
  ['A lullaby', [266], 0.05, -1, 0.3, -0.3, -0.4], ['Game music', [267], 0.06, 0.2, 0, -0.4, 0.9],
  ['Guitar', [135, 138, 139, 141], 0.12, -0.2, 0.6, -0.1, -0.7], ['Electric guitar', [136], 0.12, 0.5, 0.2, 0.2, 0.2], ['Piano', [148, 149], 0.12, -0.5, 0, 0.1, -0.6],
  ['Organ', [150, 151, 152], 0.12, 0, 0.3, 0.4, -0.3], ['Synths', [153], 0.12, 0, -0.5, 0.1, 1], ['Strings', [184, 185, 186, 188, 189], 0.2, -0.4, 0.4, 0.2, -0.9],
  ['An orchestra', [179], 0.14, 0.1, 0.3, 0.2, -0.9], ['Brass', [180, 181, 182, 183], 0.2, 0.3, 0.7, 0, -0.7], ['Saxophone', [192], 0.14, -0.1, 0.7, 0.3, -0.7],
  ['Woodwinds', [191, 193], 0.12, -0.5, 0.3, -0.3, -0.8], ['Harmonica', [203], 0.12, 0, 0.6, 0.2, -0.8], ['Accordion', [204], 0.12, 0, 0.7, -0.2, -0.8],
  ['Bells', [176, 195, 196, 200, 201], 0.1, -0.6, -0.2, -0.5, -0.4], ['Marimba', [175, 177], 0.1, -0.4, 0.4, -0.4, -0.6], ['Harp', [194], 0.1, -0.8, 0.1, -0.4, -0.8],
  ['Harpsichord', [155], 0.12, -0.1, 0.3, 0.2, -0.9], ['Sitar', [143], 0.1, -0.2, 0.7, 0.2, -0.8], ['Drums', [157, 158, 159, 163, 165], 0.14, 0.5, 0.1, 0.1, 0.3],
  ['A choir', [25, 250], 0.12, -0.5, 0.1, 0.1, -0.8], ['Singing', [24, 29], 0.15, -0.2, 0.3, 0, -0.4],
];
/** Not worth saying, but it says what the music is like. */
const MOODS: Trait[] = [
  ['', [271], 0.02, 0.1, 0.5, -1, 0], ['', [272], 0.02, -0.6, -0.3, 0.8, 0], ['', [273], 0.02, -1, 0.3, 0, -0.2], ['', [274], 0.02, 0.8, 0.1, 0, 0.3], ['', [276], 0.02, 0.3, -0.7, 1, 0.1],
  ['', [251, 252], 0.05, 0.1, 0.8, -0.3, -0.3], ['', [247], 0.05, -0.4, 0.4, -0.9, 0], ['', [268], 0.05, -0.3, 0.4, -0.5, -0.4], ['', [211], 0.05, 0.1, 0.1, -0.4, 0.4],
];
const at = (id: number) => EAR_CLASSES.indexOf(id);
const placed = (t: Trait[]) => t.map(([name, ids, least, hard, warm, dark, electric]) => ({ name, at: ids.map(at), least, hard, warm, dark, electric }));
const NAMED = placed(NAMES), FELT = placed(MOODS);
const MUSIC = at(132), TALK = [0, 2, 3, 1].map(at);

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const unit = (v: number, lo: number, hi: number) => clamp((v - lo) / (hi - lo));
const AXES = ['hard', 'warm', 'dark', 'electric'] as const;

const QUIET_DB = -58;
/** Parts closer together than this are taken for one, unless the music truly turns. */
const MIN_PART = 14, NOW = 4, BEFORE = 10;
/** How unlike what came before it another song sounds (1 less the cosine of the two). Inside a song it is about 0.1, and across a join
 *  about 0.6. A gap or a dip in loudness between the two is a clue of its own, so then it takes less. */
const OTHER_SONG = 0.34, AFTER_GAP = 0.2, DIP_DB = 11;
/** The quickest one song can follow another with a gap between them, and without one, and how far back it compares with. */
const MIN_SONG = 9, MIN_TURN = 12, SONG_BEFORE = 16;

export function createHearing() {
  let scores: Float32Array | null = null;
  let said = 'Music', next = '', nextFor = 0;
  let notes: { e: Float32Array; db: number; busy: number; bright: number; scores: Float32Array }[] = [];
  let changes: number[] = [];
  let sincePart = 0, silent = 0, sinceGap = 99, hush = 0, talk = 0, unsure = 0, heard = 0, part = 0, song = 0, loud = -30, soft = -45, before: Float32Array | null = null;
  let level = 0.5, bright = 0.4, busy = 0.3, kind: HeardKind = 'quiet';
  const character: Character = { hard: 0, warm: 0, dark: 0, electric: 0 };

  const restart = () => { scores = null; notes = []; changes = []; sincePart = 0; heard = 0; loud = -30; soft = -45; nextFor = 0; said = 'Music'; };
  const mean = (list: typeof notes) => {
    const e = new Float32Array(list[0].e.length);
    let db = 0, b = 0, br = 0;
    for (const n of list) { for (let i = 0; i < e.length; i++) e[i] += n.e[i] / list.length; db += n.db; b += n.busy; br += n.bright; }
    return { e, db: db / list.length, busy: b / list.length, bright: br / list.length };
  };

  /** How different the last few seconds are from the ones before them. About 0.2 within a part, 0.7 and more across a change. */
  function turn(): number {
    if (notes.length < NOW + 6) return 0;
    const a = mean(notes.slice(-NOW)), b = mean(notes.slice(-NOW - BEFORE, -NOW));
    return (1 - cosine(a.e, b.e)) * 1.6 + Math.min(0.25, Math.abs(a.db - b.db) / 28) + Math.min(0.2, Math.abs(a.busy - b.busy) * 0.7) + Math.min(0.15, Math.abs(a.bright - b.bright) * 0.4);
  }

  /** Whether another song has begun, and how many of the last seconds are it. Players leave a second or two between songs, or none, or fade
   *  one into the next, so it goes by the sound and not by the silence. A song that turns into something else altogether counts too. */
  function otherSong(): number {
    if (heard < MIN_SONG) return 0;
    const isAfterGap = sinceGap >= NOW && sinceGap <= NOW + 5, now = isAfterGap ? sinceGap : NOW + 1;
    if (!isAfterGap && heard < MIN_TURN) return 0;
    const old = notes.slice(-now - SONG_BEFORE - 1, -now - 1); // the second they share belongs to neither
    if (old.length < 4) return 0;
    return 1 - cosine(mean(notes.slice(-now)).e, mean(old).e) > (isAfterGap ? AFTER_GAP : OTHER_SONG) ? now : 0;
  }
  /** Starts over with the last `n` seconds as all there is of the song. */
  function begin(n: number) {
    const own = notes.slice(-n), m = mean(own);
    restart();
    notes = own; heard = n; sincePart = n; song++; sinceGap = 99;
    scores = new Float32Array(own[0].scores.length);
    for (const o of own) for (let i = 0; i < scores.length; i++) scores[i] += o.scores[i] / n;
    loud = Math.max(...own.map(o => o.db)) + 2; soft = loud - 11;
    level = 0.5; bright = m.bright; busy = unit(m.busy, 0.05, 0.22);
  }

  function push(n: EarNote, bpm = 0): Heard {
    const music = n.scores[MUSIC], speech = Math.max(...TALK.map(i => n.scores[i]));
    if (n.db < QUIET_DB) silent++; else silent = 0;
    const recent = notes.slice(-8, -1), usually = recent.reduce((s, o) => s + o.db, 0) / recent.length;
    if (silent || (recent.length > 5 && n.db < usually - DIP_DB)) sinceGap = 0; else sinceGap++;
    // Only the room is left. A soft song after a loud one is as quiet, but it is music, and goes on.
    hush = recent.length > 5 && n.db < usually - 18 && music < 0.4 ? hush + 1 : 0;
    const isHush = hush > 0 && hush < 5;
    let isNew = false;
    talk = clamp(talk + (speech > 0.5 && music < 0.35 && !silent ? 1 : -1), 0, 4);
    unsure = clamp(unsure + (music < 0.3 && speech <= 0.5 && !silent ? 1 : -1), 0, 5);
    // A breath in the music is not its end, and one odd answer is not a change of subject.
    kind = silent >= 2 ? 'quiet' : talk >= 3 ? 'talk' : unsure >= 4 ? 'unsure' : silent || talk > 1 || unsure > 1 ? kind : 'music';
    if (kind === 'quiet' && !heard && silent < 2 && music > 0.3) kind = 'music';

    const e = Float32Array.from(n.embedding);
    if (kind === 'music' || kind === 'unsure') {
      if (silent === 0 && !isHush && speech <= 0.7) {
        heard++; sincePart++;
        const k = sincePart < 6 ? 1 / sincePart : 0.16; // a new part is heard afresh
        if (!scores) scores = Float32Array.from(n.scores); else for (let i = 0; i < scores.length; i++) scores[i] += (n.scores[i] - scores[i]) * k;
        notes.push({ e, db: n.db, busy: n.busy, bright: n.bright, scores: Float32Array.from(n.scores) });
        if (notes.length > 40) notes.shift();
        // The loudest and softest it has been, letting go slowly, and never less than 9 dB apart: a song at one level stays in the middle.
        loud = heard === 1 ? n.db + 4 : Math.max(n.db, loud - 0.03); soft = heard === 1 ? n.db - 5 : Math.min(n.db, soft + 0.05);
        const gap = Math.max(0, 9 - (loud - soft)) / 2;
        level += (unit(n.db, soft - gap, loud + gap) - level) * 0.4;
        bright += (n.bright - bright) * 0.3;
        busy += (unit(n.busy, 0.05, 0.22) - busy) * 0.3;
        const change = turn(), usual = changes.length ? changes.reduce((s, v) => s + v, 0) / changes.length : 0.15;
        changes.push(change); if (changes.length > 30) changes.shift();
        if (sincePart >= MIN_PART && change > Math.max(0.45, usual * 1.7)) { part++; sincePart = 0; changes = []; }
        const own = otherSong();
        if (own) { begin(own); isNew = true; }
      }
    } else if (heard && (silent >= 3 || talk >= 4)) {
      // It stopped. Whatever plays next is another song, unless it sounds just like this one.
      if (notes.length >= 6) before = mean(notes.slice(-12)).e;
      restart();
    }
    if (before && heard === 4) { if (1 - cosine(mean(notes).e, before) > AFTER_GAP) { song++; isNew = true; } else part++; before = null; }

    // What it is like: everything it is fairly sure of has a say, by how sure it is.
    const to: Character = { hard: 0, warm: 0, dark: 0, electric: 0 };
    let sure = 0, best = 1, name = 'Music';
    if (scores) {
      const s = scores;
      for (const t of [...NAMED, ...FELT]) {
        const v = Math.max(...t.at.map(i => s[i])) / t.least;
        if (v > best && t.name) { best = v; name = t.name; }
        const w = Math.min(4, v) ** 2;
        if (v > 0.35) { sure += w; for (const a of AXES) to[a] += t[a] * w; }
      }
    }
    // Sound alone says something too, and all there is to go on when the ear has no idea.
    const guess: Character = { hard: clamp(busy * 1.2 + bright * 0.8 - 0.8, -1, 1), warm: 0.3 - bright * 0.6, dark: 0.3 - bright * 0.6, electric: busy > 0.75 ? 0.5 : 0 };
    for (const a of AXES) character[a] += ((to[a] + guess[a] * 1.2) / (sure + 1.2) - character[a]) * (isNew ? 1 : heard < 4 ? 0.8 : sincePart < 6 ? 0.35 : 0.15);
    // A new name has to hold for a few seconds before it is said.
    if (name === said) nextFor = 0; else if (name === next) nextFor++; else { next = name; nextFor = 1; }
    if (nextFor >= (isNew || heard < 5 ? 1 : sincePart < 10 ? 3 : 5)) { said = name; nextFor = 0; }

    const pace = bpm > 0 ? unit(bpm, 70, 150) : busy;
    const drive = clamp(0.3 * (character.hard * 0.5 + 0.5) + 0.25 * busy + 0.2 * pace + 0.25 * level + 0.15 * (bright - 0.4));
    return { kind, name: said, character: { ...character }, level, bright, busy, drive, part, song, heard };
  }
  return { push, turn };
}

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 1;
}

/** One word for how strong it is. */
export const driveWord = (drive: number): string => (drive < 0.3 ? 'calm' : drive < 0.45 ? 'easy' : drive < 0.62 ? 'lively' : 'intense');
/** What it is like, in a word or two: 'quiet and tender'. */
export function feelOf(h: Heard): string {
  const { hard, warm, dark } = h.character;
  const first = h.level < 0.3 ? 'quiet' : h.drive > 0.62 ? 'loud' : h.busy > 0.6 ? 'busy' : h.drive < 0.35 ? 'slow' : 'steady';
  const second = hard < -0.3 ? 'tender' : hard > 0.55 ? 'heavy' : dark > 0.35 ? 'dark' : warm > 0.4 ? 'warm' : warm < -0.25 ? 'cool' : h.bright > 0.6 ? 'bright' : dark < -0.25 ? 'light' : 'even';
  return `${first} and ${second}`;
}
