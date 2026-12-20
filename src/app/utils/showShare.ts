import { deflateSync } from 'fflate';
import { compactLook, expandLook, toB64Url, fromB64Url, inflateCapped } from './shareLink';
import type { Show } from '../hooks/useShows';

// Sharing a show. A link or a file carries the show's name, order, timing and each step's name, hold and look, with every look
// trimmed the way a single-look link is (utils/shareLink.ts). A link has a length limit, so a long show goes by file instead.
// Nothing here talks to a server: the whole show is in the link or file.
const FORMAT = 1;
export const MAX_SHOW_LINK_CHARS = 8000;
type Snapshot = Record<string, unknown>;

export function showPayload(show: Show): Snapshot {
  return {
    wavShow: FORMAT, n: show.name, o: show.order, t: show.timing,
    s: show.steps.map(st => ({ n: st.name, h: st.hold, b: st.bars, ...(st.builtin ? { u: 1 } : {}), d: compactLook(st.data as Snapshot) })),
  };
}

export const showToParam = (show: Show): string => toB64Url(deflateSync(new TextEncoder().encode(JSON.stringify(showPayload(show))), { level: 9 }));
export const showToFile = (show: Show): string => JSON.stringify(showPayload(show));

// Reads a payload (from a link's text or a file) back into something importShow accepts. Throws on anything that is not a show.
export function showFromPayload(raw: unknown): Omit<Show, 'id'> {
  const p = raw as { wavShow?: number; n?: unknown; o?: unknown; t?: unknown; s?: unknown };
  if (!p || typeof p !== 'object' || p.wavShow !== FORMAT || !Array.isArray(p.s)) throw new Error('not a show');
  return {
    name: typeof p.n === 'string' && p.n.trim() ? p.n : 'Shared show',
    order: p.o === 'shuffle' ? 'shuffle' : 'order',
    timing: p.t === 'bars' ? 'bars' : 'time',
    steps: p.s.map((st: { n?: unknown; h?: unknown; b?: unknown; u?: unknown; d?: unknown }, i: number) => ({
      id: `s${i}`, name: typeof st.n === 'string' ? st.n : 'Look', hold: st.h as number, bars: st.b as number, builtin: !!st.u,
      data: st.d && typeof st.d === 'object' && !Array.isArray(st.d) ? expandLook(st.d as Snapshot) : null,
    })),
  };
}
export function showFromParam(param: string): Omit<Show, 'id'> {
  if (!param || param.length > MAX_SHOW_LINK_CHARS * 2) throw new Error('share link missing or too long');
  return showFromPayload(JSON.parse(new TextDecoder().decode(inflateCapped(fromB64Url(param)))));
}
export const showFromFile = (text: string): Omit<Show, 'id'> => showFromPayload(JSON.parse(text));
