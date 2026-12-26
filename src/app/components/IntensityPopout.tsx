import { useState } from 'react';
import { Switch } from './Switch';
import { useKeepAwakeSetting, canKeepAwake } from '../hooks/useKeepAwake';
import { REDUCED_FLASH_MAX_INTENSITY } from '../hooks/useShuffleIntensity';
import { useSmoothMode } from '../utils/smoothMode';
import { useCalm, CALM_KEYS, type CalmChannels } from '../hooks/useCalm';

// The Intensity popout. The master slider on top runs Intense on the left to Calm on the right and sets everything below it at once:
// the middle (0.5) is the app as it has always been. Above the middle it makes shuffles faster, busier and bolder; below it shuffles
// get quieter and the three Calm easings (motion, sound, colour) ramp up to Still. Fine-tune opens the same parts as separate sliders,
// each running Full on the left to eased on the right, so the master can say "Custom" once they no longer match it.
export const intensityName = (v: number) => (v < 0.17 ? 'Still' : v < 0.34 ? 'Calm' : v < 0.5 ? 'Gentle' : v < 0.75 ? 'Lively' : 'Intense');

// What a master position (0 = Still, 0.5 = usual, 1 = Intense) writes: the shuffle boldness, and one easing for all three Calm parts.
export const splitIntensity = (i: number): { shuffle: number; calm: number } => ({ shuffle: i, calm: i >= 0.5 ? 0 : (0.5 - i) / 0.5 });
// Calm eases you from the usual look toward flat and slow; at this much or more the master also turns Reduce flashing on (it never turns it off).
export const CALM_FLASH_FROM = 0.4;
// True while the fine-tune sliders still agree with where the master sits.
export const matchesMaster = (shuffle: number, calm: CalmChannels): boolean => {
  const c = splitIntensity(shuffle).calm;
  return CALM_KEYS.every(k => Math.abs(calm[k] - c) < 0.02);
};

const PARTS: { key: keyof CalmChannels; label: string; title: string }[] = [
  { key: 'motion', label: 'Motion', title: 'How fast gradients and effects move' },
  { key: 'audio', label: 'Sound reaction', title: 'How hard the picture reacts to sound' },
  { key: 'colour', label: 'Color', title: 'Saturation and contrast' },
];

function PartSlider({ label, title, value, text, left, right, onChange }: {
  label: string; title: string; value: number; text: string; left: string; right: string; onChange: (v: number) => void;
}) {
  return (<div className="flex flex-col gap-1" title={title}>
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-wav-text-2">{label}</span>
      <span className="text-[10px] text-white">{text}</span>
    </div>
    <input type="range" min={0} max={100} value={Math.round(value * 100)} onChange={(e) => onChange(Number(e.target.value) / 100)} className="w-full" aria-label={label} />
    <div className="flex items-center justify-between text-[10px] text-wav-text-3" aria-hidden="true"><span>{left}</span><span>{right}</span></div>
  </div>);
}

export function IntensityPopout({ shuffleIntensity, setShuffleIntensity, reduceFlash, setReduceFlash }: {
  shuffleIntensity: number; setShuffleIntensity: (v: number) => void;
  reduceFlash: boolean; setReduceFlash: (on: boolean) => void;
}) {
  const [calm, setCalm] = useCalm();
  const [open, setOpen] = useState(false);
  const [keepAwake, setKeepAwake] = useKeepAwakeSetting();
  const smooth = useSmoothMode();
  const i = shuffleIntensity;
  const matches = matchesMaster(i, calm);
  const master = (next: number) => {
    const { shuffle, calm: c } = splitIntensity(next);
    setShuffleIntensity(shuffle);
    setCalm({ motion: c, audio: c, colour: c });
    if (c >= CALM_FLASH_FROM) setReduceFlash(true);
  };
  const eased = (c: number) => (c <= 0.01 ? 'Full' : `${Math.round(c * 100)}% eased`);
  return (<>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-wav-text-2">Intensity</span>
        <span className="text-[10px] text-white">{matches ? intensityName(i) : 'Custom'}</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round((1 - i) * 100)}
        onChange={(e) => master(1 - Number(e.target.value) / 100)}
        className="w-full"
        aria-label="Intensity"
      />
      <div className="flex items-center justify-between text-[10px] text-wav-text-3" aria-hidden="true">
        <span>Intense</span>
        <span>Calm</span>
      </div>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="wav-tap mt-1 flex w-full items-center justify-between border-t border-wav-line pt-2 text-[10px] text-wav-text-2 hover:text-white"
      >
        <span>Fine-tune</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (<div className="flex flex-col gap-3 pt-1">
        {PARTS.map(p => (
          <PartSlider key={p.key} label={p.label} title={p.title} value={calm[p.key]} text={eased(calm[p.key])} left="Full" right="Eased" onChange={(v) => setCalm({ [p.key]: v })} />
        ))}
        <PartSlider
          label="Shuffle boldness"
          title="How fast, busy and bold every Shuffle runs, including Auto Shuffle"
          value={1 - i}
          text={intensityName(i)}
          left="Bold"
          right="Quiet"
          onChange={(v) => setShuffleIntensity(1 - v)}
        />
        <div className="flex items-center justify-between gap-2">
          <label className="text-[10px] text-wav-text-2" title="Mutes shake, palette snaps and treble color flips, and softens the pulses">Reduce flashing</label>
          <Switch on={reduceFlash} onChange={setReduceFlash} label="Reduce flashing" />
        </div>
        {!matches && (
          <button type="button" onClick={() => master(i)} className="self-start text-[10px] text-wav-text-2 underline hover:text-white">Reset to the Intensity slider</button>
        )}
      </div>)}
      <div className="flex items-center justify-between gap-2 border-t border-wav-line pt-2">
        <label className="text-[10px] text-wav-text-2" title="Draws with less detail on screen when a look runs slowly on this device. Pictures, videos and GIFs keep full detail">Smooth mode{smooth.scale < 1 ? ` (now ${Math.round(smooth.scale * 100)}% detail)` : ''}</label>
        <Switch on={smooth.on} onChange={smooth.setOn} label="Smooth mode" />
      </div>
      {canKeepAwake() && (
        <div className="flex items-center justify-between gap-2 border-t border-wav-line pt-2">
          <label className="text-[10px] text-wav-text-2" title="Stops the screen dimming or locking while WĀV is open and visible">Keep screen awake</label>
          <Switch on={keepAwake} onChange={setKeepAwake} label="Keep screen awake" />
        </div>
      )}
      <span className="text-[10px] text-wav-text-3">
        Intense runs faster, busier, bolder shuffles. Toward Calm everything eases{reduceFlash && i > REDUCED_FLASH_MAX_INTENSITY ? '; shuffles are held back while Reduce flashing is on' : ''}. Saved on this device; it never changes a look or an export.
      </span>
  </>);
}
