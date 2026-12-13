// Finds the note being sung or played from a short slice of raw sound (the analyser's time-domain buffer).
// It uses the YIN idea: for each candidate period, measure how different the wave is from a copy of itself shifted by that
// period, and pick the first period where the difference dips close to zero. It is steadier than picking the loudest
// frequency bin, which jumps to overtones and is too coarse for low notes.
export interface PitchReading { hz: number; clarity: number }

export const PITCH_MIN_HZ = 80;     // about the lowest male voice or a bass guitar's E
export const PITCH_MAX_HZ = 1000;   // a high soprano or a flute
const YIN_THRESHOLD = 0.15;

export function detectPitch(buf: Float32Array, sampleRate: number): PitchReading | null {
  const n = buf.length;
  const minLag = Math.max(2, Math.floor(sampleRate / PITCH_MAX_HZ));
  const maxLag = Math.min(Math.floor(sampleRate / PITCH_MIN_HZ), Math.floor(n / 2) - 1);
  if (maxLag <= minLag + 2) return null;
  const w = n - maxLag; // how many samples each comparison looks at
  let sumSq = 0;
  for (let i = 0; i < w; i++) sumSq += buf[i] * buf[i];
  if (Math.sqrt(sumSq / w) < 0.01) return null; // too quiet to hear a note in

  const d = new Float32Array(maxLag + 1);
  for (let lag = 1; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i < w; i++) { const x = buf[i] - buf[i + lag]; s += x * x; }
    d[lag] = s;
  }
  // cumulative mean normalised difference
  const cm = new Float32Array(maxLag + 1);
  cm[0] = 1;
  let run = 0;
  for (let lag = 1; lag <= maxLag; lag++) { run += d[lag]; cm[lag] = run > 0 ? (d[lag] * lag) / run : 1; }

  let best = -1;
  for (let lag = minLag; lag < maxLag; lag++) {
    if (cm[lag] < YIN_THRESHOLD) {
      while (lag + 1 < maxLag && cm[lag + 1] < cm[lag]) lag++; // walk to the bottom of this dip
      best = lag; break;
    }
  }
  if (best < 0) return null;
  // refine between samples with a parabola through the dip
  let t = best;
  if (best > 1 && best < maxLag) {
    const a = cm[best - 1], b = cm[best], c = cm[best + 1];
    const den = a - 2 * b + c;
    if (Math.abs(den) > 1e-9) t = best + (a - c) / (2 * den);
  }
  return { hz: sampleRate / t, clarity: Math.max(0, Math.min(1, 1 - cm[best])) };
}

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const hzToMidi = (hz: number): number => 69 + 12 * Math.log2(hz / 440);
export const noteName = (midi: number): string => {
  const m = Math.round(midi);
  return `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
};
