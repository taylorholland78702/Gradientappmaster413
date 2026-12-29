// The app running inside the WĀV plugin or desktop app (see plugin/README.md): a native window that holds this page and talks to it
// through window.__JUCE__. The track's sound, the song's tempo and the saved look arrive here; edits and exported files go back.
// On the web none of this does anything.
import { HostAnalyser } from './hostAnalyser';
import { HostTape } from './hostTape';
import { meter } from './loudness';
import { onMacroMoved, setMacrosFromHost } from './macros';

interface Backend {
  addEventListener: (id: string, fn: (payload: unknown) => void) => unknown;
  emitEvent: (id: string, payload: unknown) => void;
}
interface PluginInfo { name: string; isStandalone: boolean; look: string }
interface HostWindow { __JUCE__?: { backend?: Backend; initialisationData?: { wav?: PluginInfo[] } } }

const host = typeof window === 'undefined' ? undefined : (window as unknown as HostWindow).__JUCE__;
const info = host?.initialisationData?.wav?.[0];
const backend = info ? host?.backend : undefined;
export const IS_PLUGIN = !!backend;
/** The desktop app rather than a plugin inside a music program. */
export const IS_DESKTOP_APP = !!info?.isStandalone;

/** Where links to the app point. The page inside the plugin has an address only the plugin can open. */
const SITE = 'https://wav-rouge.vercel.app/';
export const appAddress = (): string => (IS_PLUGIN ? SITE : `${window.location.origin}${window.location.pathname}`);

/** The sound on the track the plugin sits on. Read like a Web Audio analyser. */
export const hostAnalyser = new HostAnalyser();
/** The same sound in stereo, kept for a video. */
export const hostTape = new HostTape();

export interface HostTempo { bpm: number; beatPhase: number; barPhase: number }
interface HostTime { bpm: number; playing: boolean; ppq: number; bar: number; perBar: number; at: number }
let time: HostTime | null = null;

/** The song position carried forward from the last report, or null when the song is stopped or gives no tempo. */
export function tempoAt(t: HostTime | null, now: number): HostTempo | null {
  // A music program that stops reporting has stopped playing.
  if (!t || !t.playing || !(t.bpm > 0) || now - t.at > 500) return null;
  const ppq = t.ppq + ((now - t.at) * t.bpm) / 60000;
  const wrap = (v: number) => v - Math.floor(v);
  return { bpm: t.bpm, beatPhase: wrap(ppq), barPhase: wrap((ppq - t.bar) / (t.perBar > 0 ? t.perBar : 4)) };
}
export const hostTempo = (): HostTempo | null => tempoAt(time, performance.now());

/** 16-bit samples, little-endian, as base64. */
export function decodeSamples(b64: string): Float32Array {
  const raw = atob(b64), out = new Float32Array(raw.length >> 1);
  for (let i = 0; i < out.length; i++) {
    const v = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8);
    out[i] = (v > 32767 ? v - 65536 : v) / 32768;
  }
  return out;
}

/** Left and right taken in turns, and the two together. */
export function splitSides(both: Float32Array): [Float32Array, Float32Array, Float32Array] {
  const n = both.length >> 1, left = new Float32Array(n), right = new Float32Array(n), mono = new Float32Array(n);
  for (let i = 0; i < n; i++) { left[i] = both[i * 2]; right[i] = both[i * 2 + 1]; mono[i] = (left[i] + right[i]) / 2; }
  return [left, right, mono];
}

let heardAt = 0;
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
backend?.addEventListener('wavFrame', (payload) => {
  const p = payload as Record<string, unknown>, now = performance.now();
  const both = decodeSamples(typeof p.pcm === 'string' ? p.pcm : ''), rate = num(p.rate) || 48000;
  hostTape.push(both, rate, num(p.sent) || now);
  if (both.length) {
    const [left, right, mono] = splitSides(both);
    hostAnalyser.write(mono, rate, now);
    meter.push(left, right, rate, Array.isArray(p.peaks) ? p.peaks.map(num) : undefined);
    heardAt = now;
  } else if (now - heardAt > 200) meter.stop();
  time = { bpm: num(p.bpm), playing: !!p.playing, ppq: num(p.ppq), bar: num(p.bar), perBar: num(p.perBar), at: now };
  setMacrosFromHost(p.macros);
});

if (backend) onMacroMoved((index, step, value) => backend.emitEvent('wavMacro', { index, step, value }));

const parseLook = (json: unknown): Record<string, unknown> | null => {
  if (typeof json !== 'string' || !json) return null;
  try { const v = JSON.parse(json); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
};
/** The look the song was saved with. */
export const savedHostLook = (): Record<string, unknown> | null => parseLook(info?.look);
/** The music program loads another state (a song, or its own preset or undo). */
export function onHostLook(fn: (look: Record<string, unknown>) => void): () => void {
  let isOn = true;
  backend?.addEventListener('wavLook', (json) => { const look = parseLook(json); if (isOn && look) fn(look); });
  return () => { isOn = false; };
}
/** `isEdit`: something was changed by hand, so the song has unsaved changes. */
export const sendHostLook = (json: string, isEdit: boolean): void => backend?.emitEvent('wavLook', { json, isEdit });

// What moves by itself while a look plays. A look that differs only here has not been edited.
const DRIFTS = /AnimTime$|^(gradientAngle|gradientColors|zoom|gridRotation)$/;
export const editedPart = (look: object): string => JSON.stringify(look, (k, v) => (DRIFTS.test(k) ? undefined : v));

/** Base64 pieces of a file, small enough to hand over one at a time. The size is a multiple of 3, so each piece decodes alone. */
const PIECE = 768 * 1024;
export async function* base64Pieces(blob: Blob, size = PIECE): AsyncGenerator<string> {
  for (let at = 0; at < blob.size; at += size) {
    const bytes = new Uint8Array(await blob.slice(at, at + size).arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    yield btoa(s);
  }
}

let saving: Promise<void> = Promise.resolve();
function saveFile(blob: Blob, name: string): void {
  // One at a time: the pieces of two files must not mix.
  saving = saving.then(async () => {
    backend?.emitEvent('wavFile', { step: 'begin', name });
    for await (const piece of base64Pieces(blob)) backend?.emitEvent('wavFile', { step: 'piece', piece });
    backend?.emitEvent('wavFile', { step: 'end' });
  }).catch(() => backend?.emitEvent('wavFile', { step: 'cancel' }));
}

/** A web view has no Downloads folder, new tabs or, everywhere, a clipboard: the native window stands in for them. */
export function connectPluginHost(): void {
  if (!backend) return;
  const blobs = new Map<string, Blob>();
  const make = URL.createObjectURL.bind(URL), drop = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (o: Blob | MediaSource) => { const url = make(o); if (o instanceof Blob) blobs.set(url, o); return url; };
  URL.revokeObjectURL = (url: string) => { blobs.delete(url); drop(url); };

  /** True when the link was a file to save, or a page to open, and has been dealt with. */
  const handled = (a: HTMLAnchorElement): boolean => {
    const blob = blobs.get(a.href);
    if (a.hasAttribute('download') && blob) { saveFile(blob, a.download || 'wav'); return true; }
    if (a.target === '_blank' && /^https?:/.test(a.href)) { backend.emitEvent('wavOpen', a.href); return true; }
    return false;
  };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { if (!handled(this)) click.call(this); };
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest('a') : null;
    if (a && handled(a)) e.preventDefault();
  }, true);
  window.open = (url) => { if (url && /^https?:/.test(String(url))) backend.emitEvent('wavOpen', String(url)); return null; };

  const writeText = async (text: string) => { backend.emitEvent('wavCopy', text); };
  try {
    if (navigator.clipboard) navigator.clipboard.writeText = writeText;
    else Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  } catch { /* the web view's own clipboard is used */ }
  backend.emitEvent('wavReady', {});
}
