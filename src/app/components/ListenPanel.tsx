import type { ComponentProps, ReactNode } from 'react';
import { LockSimple, LockSimpleOpen, PushPin, Shuffle } from '@phosphor-icons/react';
import { listenAsks, ROAMS, setListen, startListen, stopListen, TRAVELS, useListenState, type ListenPhase, type ListenRow } from '../utils/listen/listenState';
import { AudioSource } from './AudioSource';
import { choice } from './choice';
import { HoldButton } from './HoldButton';
import { ListenMeter } from './ListenMeter';
import { SliderRow } from './SliderRow';
import { Switch } from './Switch';

/** What it says when it isn't following music. */
const STATUS: Partial<Record<ListenPhase, [heard: string, under: string]>> = {
  loading: ['Getting ready to listen', 'Happens once. The sound never leaves this device.'],
  failed: ['It couldn’t get ready', 'Check your connection, then turn it off and on again.'],
  silent: ['What should it listen to?', ''],
  starting: ['Listening', 'It picks a look after a few seconds of music.'],
  quiet: ['Waiting for the music', 'It keeps this look until then.'],
  talk: ['Someone is talking', 'It keeps this look until the music is back.'],
};
/** The two lines about what it hears now. */
export function listenSays(s: { phase: ListenPhase; heard: string; under: string }): [string, string] {
  if (s.phase === 'unsure') return ['Still listening', 'Keeping this look for now.'];
  return STATUS[s.phase] ?? [s.heard, s.under];
}

function Row({ label, row, lock }: { label: string; row: ListenRow; lock: ReactNode }) {
  return (
    <div className="grid border-b border-wav-line" style={{ gridTemplateColumns: 'minmax(0,1fr) 2.25rem' }}>
      <p className="py-1.5 text-[11px] leading-snug">
        <span className="text-white font-medium">{row.name || label}</span>
        <span className="block text-[10px] text-wav-text-2">{label}{row.why && `: ${row.why}`}</span>
      </p>
      {lock}
    </div>
  );
}

/** Auto > Listen: the music chooses, and this says what it hears and what it is doing about it. Nothing here has to be touched. */
export function ListenPanel({ source }: { source: ComponentProps<typeof AudioSource> }) {
  const s = useListenState(), isOn = s.phase !== 'off', [heard, under] = listenSays(s), hasLook = isOn && !!s.gradient.name;
  const KeepIcon = s.keepsReactions ? LockSimple : LockSimpleOpen;
  return (<>
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-white font-medium">Let the music choose</span>
      <Switch on={isOn} onChange={on => (on ? startListen() : stopListen())} label={isOn ? 'Turn off Listen' : 'Turn on Listen'} />
    </div>
    {!isOn && <p className="text-[10px] text-wav-text-2 leading-snug">It hears what is playing, picks a look that suits it, then keeps sliding the controls as the music goes. A new song gets a new look. There is nothing to set up.</p>}
    {isOn && (
      <div className="flex flex-col gap-1" aria-live="polite">
        <p className="text-[15px] leading-tight font-semibold text-white flex items-start justify-between gap-2">{heard}{!['loading', 'failed', 'silent'].includes(s.phase) && <ListenMeter className="w-4 h-3.5 mt-0.5" />}</p>
        {under && <p className="text-[11px] text-wav-text-2 first-letter:uppercase">{under}</p>}
        {s.phase === 'loading' && <span className="block h-1 mt-1 bg-wav-field" role="progressbar" aria-label="Getting ready" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.loaded * 100)}><span className="block h-full bg-white" style={{ width: `${s.loaded * 100}%` }} /></span>}
      </div>
    )}
    {s.phase === 'silent' && <AudioSource {...source} />}
    {hasLook && (<>
      <p className="text-[10px] text-wav-text-2 min-h-[2.4em]">{s.isStaying ? 'Holding still. It still moves with the beat.' : s.moving.length ? <>Sliding now: <span className="text-white">{s.moving.join(', ')}</span></> : 'Settled for now'}</p>
      <div className="border-t border-wav-line">
        <Row label="Gradient" row={s.gradient} lock={<HoldButton part="gradient" className="w-9" />} />
        <Row label="Colors" row={s.colors} lock={<HoldButton part="colors" className="w-9" />} />
        <Row label="Effects" row={s.effects} lock={<HoldButton part="effects" className="w-9" />} />
        <Row label="Reactions" row={s.reactions} lock={(
          <button
            type="button" aria-pressed={s.keepsReactions} aria-label="Keep Reactions" onClick={() => setListen({ keepsReactions: !s.keepsReactions })}
            title={s.keepsReactions ? 'Locked: Listen keeps how much it moves. Click to unlock' : 'Lock: keep how much it moves with the beat'}
            className={`h-full w-9 flex items-center justify-center ${s.keepsReactions ? 'wav-on' : 'text-white hover:bg-wav-hover'}`}
          ><KeepIcon weight={s.keepsReactions ? 'fill' : 'regular'} className="w-4 h-4" /></button>
        )} />
      </div>
      <div className="grid grid-cols-2 gap-1">
        <button type="button" aria-pressed={s.isStaying} onClick={() => setListen({ isStaying: !s.isStaying })} className={choice(s.isStaying, 'flex items-center justify-center gap-1')}><PushPin className="w-3.5 h-3.5" />{s.isStaying ? 'Let it change' : 'Stay on this'}</button>
        <button type="button" onClick={() => { listenAsks.another++; }} className={choice(false, 'flex items-center justify-center gap-1')}><Shuffle className="w-3.5 h-3.5" />Try another</button>
      </div>
      {s.learned && <p className="text-[10px] text-wav-text-2" role="status">{s.learned}</p>}
    </>)}
    {isOn && (
      <div className="pt-2 border-t border-wav-line">
        <SliderRow label="How far" rest={0.5} value={s.howFar} onChange={v => setListen({ howFar: v })} min={0} max={1} step={0.01} title="How far the look may travel as the music goes" />
        <p className="text-[10px] text-wav-text-2 mt-1">{s.howFar < TRAVELS ? 'Sliders drift, and the effects stay' : s.howFar < ROAMS ? 'Sliders travel, and effects fade in and out' : 'Sliders go most of their way, and a long song can bring more than one gradient'}</p>
      </div>
    )}
  </>);
}
