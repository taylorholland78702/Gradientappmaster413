import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MODULATABLE_PARAMS } from '../constants/modulatableParams';
import { songShape } from './songAnalysis';
import {
  EMPTY, SONGS_KEY, applySongCurves, changeLook, curveAt, curveValues, drawOver, editTimeline, formatTime, getTimeline, lookIndexAt, moveLook, movePoint, putLook, putPoint, removeLook,
  sanitizeTimeline, setSong, showTimeline, simplify, songLive, undoTimeline, type CurvePoint, type SongLook, type Timeline,
} from './songTimeline';

const look = (id: string, at = 0): SongLook => ({ id, at, name: id, data: { gradientType: 'angle' } });
const at = (l: Timeline) => l.looks.map(x => [x.id, x.at]);

describe('looks on the timeline', () => {
  const three = [['a', 40], ['b', 20], ['c', 60]].reduce((l, [id, t]) => putLook(l, look(id as string), t as number), EMPTY);
  it('starts the song with the first look, wherever it was put', () => {
    expect(at(putLook(EMPTY, look('a'), 40))).toEqual([['a', 0]]);
    expect(at(three)).toEqual([['a', 0], ['b', 20], ['c', 60]]);
  });
  it('knows which look is on screen', () => {
    expect([0, 19.9, 20, 59, 200].map(t => lookIndexAt(three.looks, t))).toEqual([0, 0, 1, 1, 2]);
    expect(lookIndexAt([], 5)).toBe(-1);
  });
  it('takes the place of a look it is put right next to', () => {
    expect(at(putLook(three, look('d'), 20.4))).toEqual([['a', 0], ['d', 20], ['c', 60]]);
  });
  it('moves a look between its neighbors, and never the first', () => {
    expect(at(moveLook(three, 'b', 90, 100))[1]).toEqual(['b', 59]);
    expect(at(moveLook(three, 'c', 500, 100))[2]).toEqual(['c', 99]);
    expect(moveLook(three, 'a', 10, 100)).toBe(three);
  });
  it('gives the start to the next look when the first is removed', () => {
    expect(at(removeLook(three, 'a'))).toEqual([['b', 0], ['c', 60]]);
  });
  it('changes a look without moving it', () => {
    expect(changeLook(three, 'b', { name: 'new', data: {} }).looks[1]).toEqual({ id: 'b', at: 20, name: 'new', data: {} });
  });
});

describe('curves', () => {
  const ramp: CurvePoint[] = [[10, 0], [20, 1]];
  it('is straight between points and flat outside them', () => {
    expect([0, 10, 15, 20, 99].map(t => curveAt(ramp, t))).toEqual([0, 0, 0.5, 1, 1]);
    expect(curveAt([], 3)).toBeNull();
  });
  it('drops points that a straight line passes through', () => {
    const line = Array.from({ length: 50 }, (_, i) => [i, i / 49] as CurvePoint);
    expect(simplify(line)).toEqual([line[0], line[49]]);
    expect(simplify([[0, 0], [5, 1], [10, 0]])).toHaveLength(3);
  });
  it('draws over part of a curve and leaves the rest as it was', () => {
    const drawn = drawOver([[0, 0], [100, 1]], [[40, 0.9], [50, 0.9], [60, 0.9]], 100);
    for (const t of [0, 20, 39, 61, 80, 100]) expect(curveAt(drawn, t)).toBeCloseTo(t / 100, 2);
    for (const t of [40, 50, 60]) expect(curveAt(drawn, t)).toBeCloseTo(0.9, 2);
  });
  it('redraws a moment that is gone back over', () => {
    const drawn = drawOver([], [[10, 0], [20, 0], [30, 0], [20, 1], [10, 1]], 100);
    expect(curveAt(drawn, 15)).toBeCloseTo(1, 2);
    expect(drawn.map(p => p[0])).toEqual([...drawn.map(p => p[0])].sort((a, b) => a - b));
  });
  it('stays inside the song and the slider', () => {
    for (const [t, v] of drawOver([], [[-5, -2], [50, 3], [140, 0.5]], 100)) { expect(t >= 0 && t <= 100).toBe(true); expect(v >= 0 && v <= 1).toBe(true); }
  });
  it('adds a point, and moves one no further than its neighbors', () => {
    expect(putPoint(ramp, 15, 0.2)).toEqual([[10, 0], [15, 0.2], [20, 1]]);
    expect(movePoint([[0, 0], [5, 0], [10, 0]], 1, 50, 2, 100)[1]).toEqual([9.99, 1]);
  });
  it('sets the slider in its own units, under the name the picture is drawn with', () => {
    const shared = MODULATABLE_PARAMS.find(p => p.target === 'fieldScale')!;
    expect(curveValues([{ id: 'x', param: shared.key, points: [[0, 0.5]] }], 3)).toEqual({ fieldScale: shared.min + (shared.max - shared.min) / 2 });
  });
  it('moves only the settings the picture has, and only while the song is on', () => {
    const target = { fieldScale: 1 };
    songLive.values = { fieldScale: 2, nothing: 5 };
    songLive.on = false; applySongCurves(target); expect(target).toEqual({ fieldScale: 1 });
    songLive.on = true; applySongCurves(target); expect(target).toEqual({ fieldScale: 2 });
    songLive.on = false; songLive.values = {};
  });
});

describe('keeping it', () => {
  const store = new Map<string, string>();
  beforeEach(() => { store.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } }); });
  afterEach(() => vi.unstubAllGlobals());
  const shape = { peaks: [], changes: [] };

  it('comes back with the same song, and undo steps back one edit at a time', () => {
    setSong('one.mp3', 100, shape);
    editTimeline(putLook(EMPTY, look('a'), 0));
    const before = getTimeline().line;
    showTimeline(putLook(before, look('b'), 30)); showTimeline(putLook(before, look('b'), 40));
    editTimeline(getTimeline().line, { before });
    expect(at(getTimeline().line)).toEqual([['a', 0], ['b', 40]]);
    undoTimeline();
    expect(at(getTimeline().line)).toEqual([['a', 0]]);
    setSong('two.mp3', 50, shape);
    expect(getTimeline().line.looks).toEqual([]);
    setSong('one.mp3', 100.2, shape);
    expect(at(getTimeline().line)).toEqual([['a', 0]]);
  });
  it('counts a slider being dragged as one step', () => {
    setSong('three.mp3', 10, shape);
    for (const t of [1, 2, 3]) editTimeline({ looks: [], curves: [{ id: 'c', param: 'bloomIntensity', points: [[t, 0.5]] }] }, { what: 'at c' });
    expect(getTimeline().past).toHaveLength(1);
    undoTimeline();
    expect(JSON.parse(store.get(SONGS_KEY)!)).toEqual([]);
  });
  it('drops what it cannot use from storage', () => {
    const t = sanitizeTimeline({ looks: [look('a', 5), { id: 'x' }, null], curves: [{ id: 'c', param: 'bloomIntensity', points: [[4, 9], ['x', 1], [2, 0.5]] }, { id: 'd', param: 'gone', points: [] }] });
    expect(at(t)).toEqual([['a', 0]]);
    expect(t.curves).toEqual([{ id: 'c', param: 'bloomIntensity', points: [[2, 0.5], [4, 1]] }]);
    expect(sanitizeTimeline(undefined)).toEqual(EMPTY);
  });
});

describe('reading a song', () => {
  const rate = 4000;
  const tone = (parts: [number, number, number][]) => Float32Array.from(parts.flatMap(([sec, level, hz]) => Array.from({ length: sec * rate }, (_, i) => level * Math.sin(i / rate * hz * 2 * Math.PI))));
  it('finds where it gets louder, quieter or brighter', () => {
    const { changes, peaks } = songShape(tone([[20, 0.2, 100], [20, 0.9, 100], [20, 0.9, 900]]), rate);
    expect(changes).toHaveLength(2);
    expect(Math.abs(changes[0] - 20)).toBeLessThan(1);
    expect(Math.abs(changes[1] - 40)).toBeLessThan(1);
    expect(peaks).toHaveLength(600);
    expect(Math.max(...peaks)).toBe(1);
  });
  it('finds nothing in a steady or silent song, or a very short one', () => {
    expect(songShape(tone([[60, 0.5, 200]]), rate).changes).toEqual([]);
    expect(songShape(new Float32Array(60 * rate), rate).changes).toEqual([]);
    expect(songShape(tone([[3, 0.1, 100], [3, 1, 100]]), rate).changes).toEqual([]);
  });
});
it('writes a time the way a player does', () => { expect([0, 9.9, 75, 3600].map(formatTime)).toEqual(['0:00', '0:09', '1:15', '60:00']); });
