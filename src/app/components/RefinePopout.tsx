import { useState } from 'react';
import { choice, TabGrid } from './choice';
import { BlendPanel, type BlendPanelProps } from './BlendPanel';
import { getLookBlend } from '../utils/lookBlend';
import { canVary, useVariations } from '../utils/lookVariations';
import { LOOK_PARTS, setHold, useHolds } from '../utils/shuffleHolds';

/** "Refine": steering Shuffle toward the look you want. */
export function RefinePopout({ blendProps, openRecord, makeVariations, pickVariation, isTaking }: {
  blendProps: Omit<BlendPanelProps, 'openRecord' | 'isTaking'>;
  /** Opens Save & share on Video. */
  openRecord: () => void;
  makeVariations: () => void; pickVariation: (index: number) => void;
  /** A video or GIF is being recorded: the six would be in it. */
  isTaking: boolean;
}) {
  const holds = useHolds();
  const { list, picked, trying } = useVariations();
  const [tab, setTab] = useState<'shuffle' | 'blend'>(() => (getLookBlend().from ? 'blend' : 'shuffle'));
  return (<>
    <TabGrid<'shuffle' | 'blend'> ariaLabel="Refine" value={tab} onChange={setTab} options={[{ id: 'shuffle', label: 'Shuffle' }, { id: 'blend', label: 'Blend', title: 'Mix two looks' }]} />
    {tab === 'blend' ? <BlendPanel {...blendProps} openRecord={openRecord} isTaking={isTaking} /> : <>
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-wav-text-2" title="Shuffle changes everything else">Keep while shuffling</span>
      <div className="grid grid-cols-2 gap-1" role="group" aria-label="Keep while shuffling">
        {LOOK_PARTS.map(p => {
          const on = holds.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              title={p.title}
              disabled={!on && holds.size === LOOK_PARTS.length - 1}
              onClick={() => setHold(p.id, !on)}
              className={`${choice(on)} disabled:opacity-50`}
            >{p.label}</button>
          );
        })}
      </div>
      <p className="text-[10px] text-wav-text-3">
        {holds.size === 0 ? 'Pick what should stay. Shuffle changes the rest.' : 'Shuffle and Auto Shuffle change only the rest, until you turn this off or close the app.'}
      </p>
    </div>
    <div className="flex flex-col gap-1 pt-2 border-t border-wav-line">
      <span className="text-[10px] text-wav-text-2" title="Six looks a small step away from this one">More like this</span>
      {list.length > 0 && (
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Variations">
          {list.map((v, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={picked === i}
              aria-label={`Variation ${i + 1}`}
              disabled={trying}
              onClick={() => pickVariation(i)}
              className="relative block w-full bg-wav-field bg-cover bg-center"
              style={{ aspectRatio: '8 / 5', backgroundImage: `url(${v.url})` }}
            >{picked === i && <span className="absolute inset-0 border-[3px] border-white" />}</button>
          ))}
        </div>
      )}
      <button type="button" disabled={trying || isTaking || !canVary(holds)} onClick={makeVariations} className={`${choice(false, 'w-full font-semibold')} disabled:opacity-50`}>
        {trying ? 'Making six…' : list.length ? 'Six more from this look' : 'Show six variations'}
      </button>
      <p className="text-[10px] text-wav-text-3">
        {isTaking ? 'Not while recording: they would be in the video.' : !canVary(holds) ? 'Turn off Colors, Gradient or Effects above to allow changes.' : list.length ? 'Tap one to use it, then ask for more to get closer. Undo goes back.' : 'Small changes to the look you see now.'}
      </p>
    </div>
    </>}
  </>);
}
