import { REDUCED_FLASH_MAX_INTENSITY } from '../hooks/useShuffleIntensity';
import { useCalm, CALM_FLASH_THRESHOLD } from '../hooks/useCalm';

// One Intensity dial for the whole app, Calm at one end and Intense at the other. The middle (0.5) is the app as it has always been.
// Above the middle it sets how fast, busy and bold every Shuffle runs. Below it, Shuffle keeps getting quieter and Calm takes over:
// slower motion, a softer reaction to sound, gentler colour, and (from CALM_FLASH_THRESHOLD) reduced flashing.
// The slider runs Intense on the left to Calm on the right, so the thumb value is the mirror of the intensity.
export const intensityName = (v: number) => (v < 0.17 ? 'Still' : v < 0.34 ? 'Calm' : v < 0.5 ? 'Gentle' : v < 0.75 ? 'Lively' : 'Intense');

// The single intensity (0 = Still, 0.5 = usual, 1 = Intense) the two stored settings add up to. A device that already has Calm
// set from before this merged shows up where that Calm would sit on the new slider.
export const combinedIntensity = (shuffle: number, calm: number): number => (calm > 0.01 ? 0.5 - 0.5 * calm : shuffle);
// ...and the two settings a given intensity writes.
export const splitIntensity = (i: number): { shuffle: number; calm: number } => ({ shuffle: i, calm: i >= 0.5 ? 0 : (0.5 - i) / 0.5 });

export function IntensityPopout({ shuffleIntensity, setShuffleIntensity, reduceFlash }: {
  shuffleIntensity: number; setShuffleIntensity: (v: number) => void;
  reduceFlash: boolean;
}) {
  const [calm, setCalm] = useCalm();
  const i = combinedIntensity(shuffleIntensity, calm);
  const change = (next: number) => {
    const parts = splitIntensity(next);
    setShuffleIntensity(parts.shuffle);
    setCalm(parts.calm);
  };
  return (<>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-wav-text-2">Intensity</span>
        <span className="text-[10px] text-white">{intensityName(i)}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round((1 - i) * 100)}
        onChange={(e) => change(1 - Number(e.target.value) / 100)}
        className="w-full"
        aria-label="Intensity"
      />
      <div className="flex items-center justify-between text-[10px] text-wav-text-3" aria-hidden="true">
        <span>Intense</span>
        <span>Calm</span>
      </div>
      <span className="text-[10px] text-wav-text-3">
        Intense runs faster, busier and bolder shuffles. Toward Calm everything eases: slower motion, a softer reaction to sound, gentler colour{calm >= CALM_FLASH_THRESHOLD ? ', flashing reduced' : ''}, and quieter shuffles.
        {reduceFlash && i > REDUCED_FLASH_MAX_INTENSITY ? ' Held back while Reduce flashing is on.' : ''}
        {' '}Saved on this device; it never changes a look or an export.
      </span>
  </>);
}
