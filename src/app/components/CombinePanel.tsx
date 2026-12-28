import { choice } from './choice';
import { BlendPanel, type BlendPanelProps } from './BlendPanel';
import { canVary, useVariations } from '../utils/lookVariations';
import { useHolds } from '../utils/shuffleHolds';

export interface CombinePanelProps {
  blendProps: Omit<BlendPanelProps, 'openRecord' | 'isTaking'>;
  /** Opens Save & share on Video. */
  openRecord: () => void;
  makeVariations: () => void; pickVariation: (index: number) => void;
  /** A video or GIF is being recorded: the six would be in it. */
  isTaking: boolean;
}

/** New looks from the ones you have: mix two, or take small steps away from one. */
export function CombinePanel({ blendProps, openRecord, makeVariations, pickVariation, isTaking }: CombinePanelProps) {
  const holds = useHolds();
  const { list, picked, trying } = useVariations();
  return (
    <div className="flex flex-col gap-3 pt-1.5">
      <BlendPanel {...blendProps} openRecord={openRecord} isTaking={isTaking} />
      <div className="flex flex-col gap-1 pt-3 border-t border-wav-line">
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
          {isTaking ? 'Not while recording: they would be in the video.' : !canVary(holds) ? 'Shuffle is set to keep Colors, Gradient and Effects. Change that under Auto Shuffle.' : list.length ? 'Tap one to use it, then ask for more to get closer. Undo goes back.' : 'Small changes to the look you see now.'}
        </p>
      </div>
    </div>
  );
}
