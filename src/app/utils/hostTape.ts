/** Kept from before a take, so the Sync delay has something to reach back into (it is at most half a second). */
const BEFORE_SEC = 1;
/** Music programs send sound in uneven helpings, so only a longer wait than this counts as a pause. */
const PAUSE_SEC = 0.25;
/** A song being rendered faster than it plays would otherwise fill the take. */
const AHEAD_SEC = 1;

/** Keeps the track's sound for a video, as long as the take really lasted: when the music program stops sending, the pause becomes silence.
 *  Sound is left and right in turns. */
export class HostTape {
  private rate = 48000;
  private kept: Int16Array[] = [];
  private frames = 0;
  private isOn = false;
  private isPaused = false;
  private lastAt = 0;
  private startAt = 0;

  /** `at` is the plugin's own clock in milliseconds. The page's would make a busy moment look like a pause. */
  push(both: Float32Array, rate: number, at: number): void {
    if (rate !== this.rate) { if (this.isOn) return; this.rate = rate; this.kept = []; this.frames = 0; }
    this.lastAt = at;
    const n = both.length >> 1;
    if (this.isOn) {
      const missing = Math.round(((at - this.startAt) / 1000) * rate) - this.frames - n;
      if (missing < -AHEAD_SEC * rate) return;
      if (missing > PAUSE_SEC * rate) this.isPaused = true;
      if (this.isPaused && missing > 0) this.add(new Int16Array(missing * 2));
      if (n) this.isPaused = false;
    }
    if (n) this.add(Int16Array.from(both, v => Math.max(-32768, Math.min(32767, Math.round(v * 32768)))));
    if (!this.isOn) while (this.kept.length && this.frames - this.kept[0].length / 2 >= BEFORE_SEC * this.rate) this.frames -= this.kept.shift()!.length / 2;
  }
  private add(samples: Int16Array): void { this.kept.push(samples); this.frames += samples.length / 2; }

  /** Starts a take now, or starts it again. The sound begins `delayMs` ago, where the picture is. */
  start(delayMs: number): void {
    const want = Math.round((delayMs / 1000) * this.rate) * 2;
    const all = this.joined(), from = Math.max(0, all.length - want);
    this.kept = [new Int16Array(want - (all.length - from)), all.slice(from)];
    this.frames = want / 2;
    this.startAt = this.lastAt - delayMs;
    this.isPaused = false;
    this.isOn = true;
  }
  /** Ends the take and hands over its sound as a WAV file, or null when there is none. */
  stop(): Blob | null {
    if (!this.isOn) return null;
    this.isOn = false;
    const all = this.joined();
    this.kept = []; this.frames = 0;
    return all.some(v => v !== 0) ? wavFile(all, this.rate) : null;
  }
  private joined(): Int16Array {
    const all = new Int16Array(this.frames * 2);
    let at = 0;
    for (const k of this.kept) { all.set(k, at); at += k.length; }
    return all;
  }
}

/** 16-bit stereo. */
export function wavHeader(bytes: number, rate: number): ArrayBuffer {
  const h = new DataView(new ArrayBuffer(44));
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) h.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); h.setUint32(4, 36 + bytes, true); text(8, 'WAVEfmt '); h.setUint32(16, 16, true);
  h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, rate, true); h.setUint32(28, rate * 4, true);
  h.setUint16(32, 4, true); h.setUint16(34, 16, true); text(36, 'data'); h.setUint32(40, bytes, true);
  return h.buffer;
}
const wavFile = (samples: Int16Array, rate: number) => new Blob([wavHeader(samples.byteLength, Math.round(rate)), samples as BlobPart], { type: 'audio/wav' });
