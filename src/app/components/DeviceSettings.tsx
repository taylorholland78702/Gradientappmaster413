import { canKeepAwake, useKeepAwakeSetting } from '../hooks/useKeepAwake';
import { useSmoothMode } from '../utils/smoothMode';
import { Switch } from './Switch';

/** The switches about this device rather than a look. Saved here only; none of them changes a look or an export. */
export function DeviceSettings({ reduceFlash, setReduceFlash }: { reduceFlash: boolean; setReduceFlash: (on: boolean) => void }) {
  const [keepAwake, setKeepAwake] = useKeepAwakeSetting();
  const smooth = useSmoothMode();
  const rows = [
    { label: 'Reduce flashing', hint: 'Softens pulses and stops shakes, palette snaps and color flips', on: reduceFlash, set: setReduceFlash },
    { label: 'Smooth mode', hint: smooth.scale < 1 ? `On screen now at ${Math.round(smooth.scale * 100)}% detail. Exports keep full detail` : 'Less detail on screen when a look runs slowly. Exports keep full detail', on: smooth.on, set: smooth.setOn },
    ...(canKeepAwake() ? [{ label: 'Keep screen awake', hint: 'No dimming or locking while wāv is open', on: keepAwake, set: setKeepAwake }] : []),
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold text-white">This device</p>
      {rows.map(r => (
        <div key={r.label} className="flex items-center justify-between gap-4">
          <span><span className="text-white font-medium">{r.label}</span><span className="block text-xs text-wav-text-3">{r.hint}</span></span>
          <Switch on={r.on} onChange={r.set} label={r.label} />
        </div>
      ))}
    </div>
  );
}
