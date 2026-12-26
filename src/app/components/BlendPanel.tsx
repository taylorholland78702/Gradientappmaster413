import { useState } from 'react';
import { choice } from './choice';
import { SliderRow } from './SliderRow';
import { PresetPicture } from './PresetPicture';
import { useRecentLooks } from '../utils/recentLooks';
import { useLookBlendState, type BlendSide } from '../utils/lookBlend';

export interface BlendPanelProps {
  presets: { id: string; name: string; data: object }[];
  setBlendSide: (which: 'from' | 'to', side: Omit<BlendSide, 'data'> & { data?: object }) => void;
  setBlendAmount: (amount: number) => void;
  savePresetWithName: (name: string) => void | Promise<void>;
  takePictureNow: () => string | undefined;
}

function Side({ side, className }: { side: BlendSide; className: string }) {
  return side.url
    ? <span aria-hidden="true" className={`block bg-cover bg-center ${className}`} style={{ aspectRatio: '8 / 5', backgroundImage: `url(${side.url})` }} />
    : <PresetPicture id={side.id} data={side.data} className={className} />;
}

/** Two looks and a slider between them. */
export function BlendPanel({ presets, setBlendSide, setBlendAmount, savePresetWithName, takePictureNow }: BlendPanelProps) {
  const { from, to, amount } = useLookBlendState();
  const { looks } = useRecentLooks();
  const [slot, setSlot] = useState<'from' | 'to'>(from && !to ? 'to' : 'from');
  const [saved, setSaved] = useState(false);
  const put = (side: Omit<BlendSide, 'data'> & { data?: object }) => {
    setSaved(false);
    setBlendSide(slot, side);
    if (slot === 'from' && !to) setSlot('to');
  };
  const chosen = (slot === 'from' ? from : to)?.id;
  const tile = 'relative block shrink-0 w-[88px] bg-wav-field';
  const ring = (id: string) => chosen === id && <span className="absolute inset-0 border-[3px] border-white" />;
  const both = !!from && !!to;
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-1" role="group" aria-label="The two looks">
        {(['from', 'to'] as const).map(which => {
          const side = which === 'from' ? from : to;
          return (
            <button key={which} type="button" aria-pressed={slot === which} onClick={() => setSlot(which)} aria-label={`${which === 'from' ? 'First' : 'Second'} look: ${side?.name ?? 'not picked'}`} className="relative flex items-center w-full overflow-hidden bg-wav-field" style={{ aspectRatio: '3 / 1' }}>
              {side ? <Side side={side} className="w-full" /> : <span className="w-full text-center text-[10px] text-wav-text-2">{which === 'from' ? 'First look' : 'Second look'}</span>}
              {slot === which && <span className="absolute inset-0 border-[3px] border-white" />}
            </button>
          );
        })}
      </div>
      {both && (
        <SliderRow label="Blend:" title="How far from the first look to the second" value={amount} onChange={v => { setSaved(false); setBlendAmount(v); }} min="0" max="1" step="0.01" />
      )}
      <span className="text-[10px] text-wav-text-2">{slot === 'from' ? 'Pick the first look' : 'Pick the second look'}</span>
      <div className="flex gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain" role="group" aria-label="Looks to blend">
        <button type="button" onClick={() => put({ id: `now-${Date.now()}`, name: 'The look on screen', url: takePictureNow() })} className={`${tile} text-[10px] font-semibold text-white`} style={{ aspectRatio: '8 / 5' }}>On screen now</button>
        {looks.map((l, i) => (
          <button key={l.id} type="button" title={`Recent look ${i + 1}`} aria-label={`Blend recent look ${i + 1}`} aria-pressed={chosen === l.id} onClick={() => put({ id: l.id, name: 'Recent look', url: l.url, data: l.data })} className={`${tile} bg-cover bg-center`} style={{ aspectRatio: '8 / 5', backgroundImage: `url(${l.url})` }}>{ring(l.id)}</button>
        ))}
        {presets.map(p => (
          <button key={p.id} type="button" title={p.name} aria-label={`Blend ${p.name}`} aria-pressed={chosen === p.id} onClick={() => put({ id: p.id, name: p.name, data: p.data })} className={tile}>
            <PresetPicture id={p.id} data={p.data} className="w-full" />{ring(p.id)}
          </button>
        ))}
      </div>
      {both && (
        <button type="button" disabled={saved} onClick={() => { setSaved(true); void savePresetWithName(`${from.name} + ${to.name}`.slice(0, 60)); }} className={`${choice(false, 'w-full font-semibold')} disabled:opacity-50`}>
          {saved ? 'Saved in Presets' : 'Save this blend'}
        </button>
      )}
      <p className="text-[10px] text-wav-text-3">{both ? 'Close this panel to see all of it; the slider stays where you left it.' : 'Pick from recent looks, then your presets.'}</p>
    </div>
  );
}
