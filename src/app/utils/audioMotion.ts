// The shared motion the audio engine drives, and the mapping from engine signals to it. Read each frame by the draw (zoom), the
// animation clocks (speed) and the master clock (turn); written by useAudioMotion. Neutral values mean "no change".
import type { AudioEngineState } from './audioEngine';

export type MotionLevel = 'off' | 'gentle' | 'normal' | 'strong';
export const MOTION_LEVELS: { id: MotionLevel; label: string; gain: number }[] = [
  { id: 'off', label: 'Off', gain: 0 },
  { id: 'gentle', label: 'Gentle', gain: 0.55 },
  { id: 'normal', label: 'Normal', gain: 1 },
  { id: 'strong', label: 'Strong', gain: 1.7 },
];
export const motionGain = (level: MotionLevel): number => MOTION_LEVELS.find(l => l.id === level)?.gain ?? 1;

export interface MotionSettings { level: MotionLevel; tempoLock: boolean }
export const motionSettings: MotionSettings = { level: 'strong', tempoLock: true };
try {
  const l = localStorage.getItem('audioMotionLevel');
  if (MOTION_LEVELS.some(m => m.id === l)) motionSettings.level = l as MotionLevel;
  const t = localStorage.getItem('audioMotionTempo');
  if (t === '0' || t === '1') motionSettings.tempoLock = t === '1';
} catch { /* not saved */ }
const listeners = new Set<() => void>();
export const subscribeMotion = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function setMotionSettings(next: Partial<MotionSettings>) {
  Object.assign(motionSettings, next);
  listeners.forEach(l => l());
  try { localStorage.setItem('audioMotionLevel', motionSettings.level); localStorage.setItem('audioMotionTempo', motionSettings.tempoLock ? '1' : '0'); } catch { /* not saved */ }
}

export interface AudioMotion {
  active: boolean;        // sound is arriving and Motion is on, so the picture should keep redrawing
  zoom: number;           // multiplies the gradient zoom: dips below 1 on each beat, so the picture swells on it
  speed: number;          // multiplies every animation clock: 1 at rest, up to several times in loud music
  turn: number;           // extra rotation, degrees per second
  energy: number; hit: number; bpm: number; confidence: number; beatPhase: number; barPhase: number; locked: boolean;
}
export const NEUTRAL_MOTION: AudioMotion = { active: false, zoom: 1, speed: 1, turn: 0, energy: 0, hit: 0, bpm: 0, confidence: 0, beatPhase: 0, barPhase: 0, locked: false };
export const audioMotion: AudioMotion = { ...NEUTRAL_MOTION };

export const LOCK_CONFIDENCE = 0.35;

/** From the engine's signals to the motion. `calm` (Reduce flashing) shrinks the sharp part. Pure, so it can be tested. */
export function motionFromEngine(e: AudioEngineState, settings: MotionSettings, calm: boolean): Omit<AudioMotion, 'active'> {
  const g = motionGain(settings.level);
  const locked = settings.tempoLock && e.bpm > 0 && e.confidence >= LOCK_CONFIDENCE;
  // a pop on the beat: the real hit when there is one, and once the tempo is found a pop that falls across each beat on its own,
  // so a missed or quiet kick still lands in time
  const presence = e.presence ?? (e.energy > 0 ? 1 : 0);
  // (the beat grid is kept when the sound stops, so everything locked to it fades out with the presence)
  const lockedPop = locked ? Math.pow(1 - e.beatPhase, 3) * Math.min(1, e.confidence * 1.5) * Math.max(0.35, e.energy) * presence : 0;
  const pop = Math.max(e.hit, lockedPop);
  const sharp = calm ? 0.35 : 1;
  // Whenever sound is playing there is always some motion, however quiet: a lift in speed, a slow breath in the zoom (once per bar when
  // the tempo is known, otherwise about every four seconds) and a slow turn. The energy and the hits add to that.
  const lively = Math.sqrt(Math.max(0, e.energy));
  const breath = locked ? 0.5 - 0.5 * Math.cos(e.barPhase * Math.PI * 2) : 0.5 - 0.5 * Math.cos((performance.now() / 4000) * Math.PI * 2);
  const zoom = 1 - g * (sharp * (0.15 * pop + 0.03 * e.energy) + 0.025 * presence * breath);
  const speed = 1 + g * (0.4 * presence + 1.5 * lively + 0.5 * pop * sharp);
  const barPulse = locked ? Math.pow(1 - e.barPhase, 4) * presence : 0;
  const turn = g * (3 * presence + 6 * lively + 48 * barPulse * sharp);
  return { zoom, speed, turn, energy: e.energy, hit: e.hit, bpm: e.bpm, confidence: e.confidence, beatPhase: e.beatPhase, barPhase: e.barPhase, locked };
}
