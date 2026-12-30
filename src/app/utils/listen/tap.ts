import { HostAnalyser } from '../hostAnalyser';

/** Keeps the last second and a bit of whatever the app is listening to, for the ear. */
export function createTap() {
  let source: AnalyserNode | null = null, tap: AnalyserNode | null = null, buf = new Float32Array(0), ring = new Float32Array(0), at = 0, filled = 0;
  const close = () => { if (source && tap) try { source.disconnect(tap); } catch { /* its context has closed */ } source = null; tap = null; filled = 0; };
  return {
    close,
    /** Call a few times a second. */
    read(from: AnalyserNode | null): void {
      if (from !== source) {
        close();
        if (!from || from instanceof HostAnalyser) return;
        source = from;
        tap = from.context.createAnalyser();
        // The most it keeps: about 0.7 seconds, so it must be read more often than that.
        tap.fftSize = 32768;
        from.connect(tap);
        buf = new Float32Array(tap.fftSize); ring = new Float32Array(Math.ceil(from.context.sampleRate * 1.1)); at = from.context.currentTime;
        return;
      }
      if (!tap || !source) return;
      const now = source.context.currentTime, fresh = Math.min(buf.length, Math.round((now - at) * source.context.sampleRate));
      if (fresh <= 0) return;
      at = now;
      tap.getFloatTimeDomainData(buf);
      ring.copyWithin(0, fresh); ring.set(buf.subarray(buf.length - fresh), ring.length - fresh);
      filled = Math.min(ring.length, filled + fresh);
    },
    /** The last second, once there is one. */
    last(from: AnalyserNode | null): { wave: Float32Array; rate: number } | null {
      if (!from) return null;
      if (from instanceof HostAnalyser) return { wave: from.lastSound(1.1), rate: from.context.sampleRate };
      return from === source && filled === ring.length ? { wave: ring.slice(), rate: from.context.sampleRate } : null;
    },
  };
}
