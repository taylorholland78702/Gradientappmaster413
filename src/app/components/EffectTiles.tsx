import { Image } from '@phosphor-icons/react';
import { EFFECT_LABELS, type EffectType } from '../constants/effectRegistry';
import { FINISHES } from '../constants/forms';
import { EFFECT_SHEET } from '../constants/pictureSheets';
import { afterEffectPress, isOverBudget } from '../utils/pickScene';
import { PictureTile } from './PicturePicker';

/** The effects that belong with Color or Layers, on that page too, so they are found where they are looked for. */
export function EffectTiles({ finish, title, activeEffects, setActiveEffects, isMultiFxMode, onAdjust }: {
  finish: 'color' | 'layers'; title: string; activeEffects: EffectType[]; setActiveEffects: (v: EffectType[]) => void; isMultiFxMode: boolean; onAdjust: () => void;
}) {
  const items = FINISHES.find(f => f.id === finish)!.items, on = items.filter(id => activeEffects.includes(id));
  // One that is on in a stack comes off by itself. Otherwise a press is the same as in Effects.
  const press = (id: EffectType) => setActiveEffects(afterEffectPress(id, activeEffects, isMultiFxMode || (activeEffects.includes(id) && activeEffects.length > 1)));
  return (
    <section className="w-full px-1.5 pt-2.5 flex flex-col gap-1.5" aria-label={title}>
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] text-wav-text-2 font-medium">{title}</h3>
        {on.length > 0 && <button type="button" onClick={onAdjust} className="wav-hit relative text-[10px] text-white underline underline-offset-2">Adjust {on.length === 1 ? EFFECT_LABELS[on[0]] : 'them'}</button>}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {items.map(id => (
          <PictureTile
            key={id} id={id} label={EFFECT_LABELS[id]} sheet={EFFECT_SHEET} isOn={activeEffects.includes(id)} onPick={() => press(id)} icon={id === 'photo' ? <Image className="w-5 h-5" /> : null}
            blocked={isOverBudget(id, activeEffects, isMultiFxMode) ? 'Too many effects at once: remove one to add this' : undefined} className="min-w-0 enabled:hover:opacity-80"
          />
        ))}
      </div>
    </section>
  );
}
