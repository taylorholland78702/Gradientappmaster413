import { useState } from 'react';
import { choice, TabGrid } from './choice';
import { Switch } from './Switch';
import { SliderRow } from './SliderRow';
import { PresetPicture } from './PresetPicture';
import { useRecentLooks } from '../utils/recentLooks';
import { VIDEO_LOOP_LENGTHS, setVideoLoop, type VideoLoopLength } from '../hooks/useGifLoop';
import { BLEND_BARS, BLEND_SECONDS, setLookBlend, useLookBlendState, type BlendPace, type BlendSide } from '../utils/lookBlend';

export interface BlendPanelProps {
  presets: { id: string; name: string; data: object }[];
  setBlendSide: (which: 'from' | 'to', side: Omit<BlendSide, 'data'> & { data?: object }) => void;
  setBlendAmount: (amount: number) => void;
  savePresetWithName: (name: string) => void | Promise<void>;
  takePictureNow: () => string | undefined;
  /** Opens Save & share on Video. */
  openRecord: () => void;
  isTaking: boolean;
}

function Side({ side, className }: { side: BlendSide; className: string }) {
  return side.url
    ? <span aria-hidden="true" className={`block bg-cover bg-center ${className}`} style={{ aspectRatio: '8 / 5', backgroundImage: `url(${side.url})` }} />
    : <PresetPicture id={side.id} data={side.data} className={className} />;
}

/** Two looks and a slider between them. */
export function BlendPanel({ presets, setBlendSide, setBlendAmount, savePresetWithName, takePictureNow, openRecord, isTaking }: BlendPanelProps) {
  const { from, to, amount, moving, pace, seconds, bars } = useLookBlendState();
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
  const loops = pace === 'seconds' && (VIDEO_LOOP_LENGTHS as readonly number[]).includes(seconds);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] text-wav-text-2">Blend two looks</span>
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
      {both && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-wav-text-2" title="Goes from one look to the other and back, over and over">Move by itself</span>
          <Switch on={moving} onChange={on => { setSaved(false); setLookBlend({ moving: on }); }} label="Move by itself" />
        </div>
      )}
      {both && moving && (<>
        <TabGrid<BlendPace> ariaLabel="Pace" value={pace} onChange={v => setLookBlend({ pace: v })} options={[{ id: 'seconds', label: 'Seconds' }, { id: 'bars', label: 'Beat', title: 'In time with the music' }]} />
        <div className="grid grid-cols-4 gap-1" role="group" aria-label="There and back in">
          {(pace === 'seconds' ? BLEND_SECONDS : BLEND_BARS).map(n => {
            const on = (pace === 'seconds' ? seconds : bars) === n;
            return <button key={n} type="button" aria-pressed={on} title={`There and back in ${n} ${pace}`} onClick={() => setLookBlend(pace === 'seconds' ? { seconds: n } : { bars: n })} className={choice(on)}>{pace === 'seconds' ? `${n}s` : `${n} bars`}</button>;
          })}
        </div>
        <button type="button" disabled={isTaking} title={loops ? 'Sets the video to one full trip, so it repeats without a jump' : undefined} onClick={() => { if (loops) setVideoLoop(seconds as VideoLoopLength); openRecord(); }} className={`${choice(false, 'w-full font-semibold')} disabled:opacity-50`}>
          {loops ? `Record a ${seconds}s loop` : 'Record a video'}
        </button>
        <p className="text-[10px] text-wav-text-3">{pace === 'bars' ? 'There and back, in time with the music. With no music it keeps the last tempo.' : 'There and back. Move the slider or change the look to stop.'}</p>
      </>)}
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
          {saved ? 'Saved' : 'Save this blend'}
        </button>
      )}
      <p className="text-[10px] text-wav-text-3">{both ? 'The blend stays when you close this panel.' : 'Pick from recent looks and presets, or show any scene and press On screen now.'}</p>
    </div>
  );
}
