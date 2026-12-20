import { useCallback, useSyncExternalStore } from 'react';
import { DEFAULT_POSTER, POSTER_LAYOUTS, POSTER_SHAPES, POSTER_TYPES, type PosterConfig } from '../utils/poster';

// Poster settings (headline, line under it, layout, type, shape), kept on this device so the next poster starts where the last ended.
// Not part of a look: a poster is a print made from one, so it never changes a preset or the other exports.
const KEY = 'wavPoster';
const str = (v: unknown, max: number, fallback: string) => (typeof v === 'string' ? v.slice(0, max) : fallback);
export function sanitizePoster(raw: unknown): PosterConfig {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = <T extends { id: string }>(list: T[], v: unknown, d: string) => (list.some(x => x.id === v) ? (v as string) : d);
  return {
    headline: str(o.headline, 80, DEFAULT_POSTER.headline),
    subline: str(o.subline, 160, DEFAULT_POSTER.subline),
    layout: pick(POSTER_LAYOUTS, o.layout, DEFAULT_POSTER.layout) as PosterConfig['layout'],
    type: pick(POSTER_TYPES, o.type, DEFAULT_POSTER.type) as PosterConfig['type'],
    shape: pick(POSTER_SHAPES, o.shape, DEFAULT_POSTER.shape) as PosterConfig['shape'],
  };
}
let value: PosterConfig = (() => { try { return sanitizePoster(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return { ...DEFAULT_POSTER }; } })();
const listeners = new Set<() => void>();
export function setPoster(next: Partial<PosterConfig>): void {
  value = sanitizePoster({ ...value, ...next });
  try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* not saved this time */ }
  listeners.forEach(l => l());
}
export const getPoster = (): PosterConfig => value;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function usePoster(): [PosterConfig, (n: Partial<PosterConfig>) => void] {
  const v = useSyncExternalStore(subscribe, getPoster, () => DEFAULT_POSTER);
  return [v, useCallback((n: Partial<PosterConfig>) => setPoster(n), [])];
}
