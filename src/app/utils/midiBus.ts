import { useSyncExternalStore } from 'react';

// Web MIDI in: knobs, faders, keys and the pitch wheel of a connected controller become modulation sources, the same way an
// audio band or an LFO is. A binding names what it listens to in its band: 'midi:cc:74' (controller 74, 0 to 1), 'midi:note:60'
// (how hard that key is held, fading out when it is let go) or 'midi:bend' (the pitch wheel). 'midi:cc:?' is a binding waiting to
// be learned. Because the controller number is in the binding, a preset works on anyone's controller that sends the same one.
// Web MIDI exists in Chrome, Edge and Opera (desktop and Android) but not in Safari or on iOS; the panel says so when it is missing.
export type MidiKind = 'cc' | 'note' | 'bend';
export interface MidiSource { kind: MidiKind; num: number | null }

export function parseMidi(band: string): MidiSource | null {
  if (!band.startsWith('midi:')) return null;
  const [, kind, n] = band.split(':');
  if (kind === 'bend') return { kind: 'bend', num: 0 };
  if (kind !== 'cc' && kind !== 'note') return null;
  if (n === '?' || n === undefined) return { kind, num: null };
  const num = Number(n);
  return Number.isInteger(num) && num >= 0 && num <= 127 ? { kind, num } : { kind, num: null };
}
export const isMidiBand = (band: string): boolean => band.startsWith('midi:');
export const midiBand = (kind: MidiKind, num: number | null): string => kind === 'bend' ? 'midi:bend' : `midi:${kind}:${num === null ? '?' : num}`;
const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const midiLabel = (band: string): string => {
  const m = parseMidi(band);
  if (!m) return 'MIDI';
  if (m.kind === 'bend') return 'MIDI pitch wheel';
  if (m.num === null) return m.kind === 'cc' ? 'MIDI knob (not set)' : 'MIDI key (not set)';
  return m.kind === 'cc' ? `MIDI knob CC ${m.num}` : `MIDI key ${NOTE_NAMES[m.num % 12]}${Math.floor(m.num / 12) - 1}`;
};

export const NOTE_RELEASE_S = 0.18; // how long a let-go key takes to fade out

interface NoteState { level: number; held: boolean; at: number }
const cc = new Float32Array(128);
const notes = new Map<number, NoteState>();
let bend = 0.5;

export type MidiLearnTarget = { kind: MidiKind; num: number };
let learnCb: ((t: MidiLearnTarget) => void) | null = null;

// Reads one raw MIDI message (status byte, then data bytes). `now` is in seconds.
export function handleMidiMessage(data: ArrayLike<number>, now = performance.now() / 1000): void {
  if (data.length < 2) return;
  const status = data[0] & 0xf0;
  const d1 = data[1] & 0x7f;
  const d2 = (data[2] ?? 0) & 0x7f;
  if (status === 0xb0) {
    cc[d1] = d2 / 127;
    if (learnCb) { const cb = learnCb; learnCb = null; notifyLearn(); cb({ kind: 'cc', num: d1 }); }
  } else if (status === 0x90 && d2 > 0) {
    notes.set(d1, { level: d2 / 127, held: true, at: now });
    if (learnCb) { const cb = learnCb; learnCb = null; notifyLearn(); cb({ kind: 'note', num: d1 }); }
  } else if (status === 0x80 || (status === 0x90 && d2 === 0)) {
    const n = notes.get(d1);
    if (n) notes.set(d1, { ...n, held: false, at: now });
  } else if (status === 0xe0) {
    bend = (d1 | (d2 << 7)) / 16383;
    if (learnCb) { const cb = learnCb; learnCb = null; notifyLearn(); cb({ kind: 'bend', num: 0 }); }
  }
}

// 0 to 1 for any MIDI band; 0 if it is not set or nothing has arrived.
export function getMidiValue(band: string, now = performance.now() / 1000): number {
  const m = parseMidi(band);
  if (!m) return 0;
  if (m.kind === 'bend') return bend;
  if (m.num === null) return 0;
  if (m.kind === 'cc') return cc[m.num];
  const n = notes.get(m.num);
  if (!n) return 0;
  return n.held ? n.level : n.level * Math.exp(-(now - n.at) / NOTE_RELEASE_S * 3);
}
export function resetMidiValues(): void { cc.fill(0); notes.clear(); bend = 0.5; }

// ---- connection and learn state (what the panel shows) ----
export type MidiStatus = 'off' | 'unsupported' | 'denied' | 'ready';
export interface MidiState { status: MidiStatus; devices: string[]; learning: boolean }
let state: MidiState = { status: 'off', devices: [], learning: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
const setState = (next: Partial<MidiState>) => { state = { ...state, ...next }; emit(); };
function notifyLearn() { setState({ learning: learnCb !== null }); }

export function armMidiLearn(cb: (t: MidiLearnTarget) => void): void { learnCb = cb; notifyLearn(); }
export function cancelMidiLearn(): void { learnCb = null; notifyLearn(); }

interface MidiInputLike { name?: string | null; onmidimessage: ((e: { data: Uint8Array | number[] }) => void) | null }
interface MidiAccessLike { inputs: { values(): Iterable<MidiInputLike> }; onstatechange: ((e: unknown) => void) | null }
let access: MidiAccessLike | null = null;
function attach(): void {
  if (!access) return;
  const names: string[] = [];
  for (const input of access.inputs.values()) {
    input.onmidimessage = (e) => handleMidiMessage(e.data);
    names.push(input.name || 'MIDI device');
  }
  setState({ devices: names });
}
// Asks the browser for MIDI. Needs a click (the browser shows its own permission prompt).
export async function enableMidi(): Promise<void> {
  const nav = navigator as unknown as { requestMIDIAccess?: () => Promise<MidiAccessLike> };
  if (typeof nav.requestMIDIAccess !== 'function') { setState({ status: 'unsupported' }); return; }
  try {
    access = await nav.requestMIDIAccess();
    access.onstatechange = () => attach();
    setState({ status: 'ready' });
    attach();
  } catch { setState({ status: 'denied' }); }
}
export function disableMidi(): void {
  if (access) { for (const input of access.inputs.values()) input.onmidimessage = null; access.onstatechange = null; }
  access = null; learnCb = null; resetMidiValues();
  setState({ status: 'off', devices: [], learning: false });
}
export const getMidiState = (): MidiState => state;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useMidiState(): MidiState { return useSyncExternalStore(subscribe, getMidiState, getMidiState); }
