import { loadEar, logMel } from './ear';
import { measure, resample } from './measure';

// The ear, off the main thread: it takes about a twentieth of a second for each second of sound. Nothing it hears leaves this device.
export type EarAsk = { wave: Float32Array; rate: number };
export type EarSays = { loaded: number } | { ready: true } | { failed: string } | { note: import('./hear').EarNote };
const say = (m: EarSays) => (self as unknown as { postMessage(m: EarSays): void }).postMessage(m);
const SIZE = 3464028;
let hear: ReturnType<typeof loadEar> | null = null;

async function open(): Promise<void> {
  const res = await fetch('/listen/ear.bin');
  if (!res.ok || !res.body) throw new Error(`ear.bin: ${res.status}`);
  const reader = res.body.getReader(), parts: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    say({ loaded: Math.min(1, got / SIZE) });
  }
  const file = new Uint8Array(got);
  let at = 0;
  for (const p of parts) { file.set(p, at); at += p.length; }
  hear = loadEar(file.buffer);
  say({ ready: true });
}
self.onmessage = (e: MessageEvent<EarAsk>) => {
  if (!hear) return;
  const wave = resample(e.data.wave, e.data.rate), mel = logMel(wave);
  say({ note: { ...measure(wave, mel), ...hear(mel) } });
};
void open().catch((err: unknown) => say({ failed: String(err) }));
