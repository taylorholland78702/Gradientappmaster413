import { createContext, useContext, useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { TabGrid } from './choice';
import { SliderRow } from './SliderRow';
import { ModCategoryCtx } from './LearnContext';
import { AREA_CHOICES, DEFAULT_REACH, type AreaKind, type EffectArea, type EffectAreas } from '../utils/effectAreas';

export const EffectAreaCtx = createContext<{
  areas: EffectAreas;
  setArea: (effect: string, area: EffectArea | null) => void;
  /** Hides the panel and lets the user paint on the picture. */
  paint: (effect: string) => void;
  colors: readonly { r: number; g: number; b: number }[];
} | null>(null);

/** "Lands on": the parts of the picture an effect takes. Closed until used, so it adds one line to an effect's settings. */
export function EffectAreaRow({ id, label }: { id: string; label: string }) {
  const ctx = useContext(EffectAreaCtx);
  const [open, setOpen] = useState(false);
  if (!ctx) return null;
  const area = ctx.areas[id];
  const shown = open || !!area;
  const chosen = AREA_CHOICES.find(c => c.id === (area?.on ?? 'all'))!;
  const pick = (on: AreaKind | 'all') => {
    setOpen(true);
    if (on === 'all') ctx.setArea(id, null);
    // Nothing painted would show nothing, so choosing it goes straight to painting.
    else if (on === 'painted') { if (area?.on !== 'painted') ctx.paint(id); }
    else ctx.setArea(id, { on, reach: area?.reach ?? DEFAULT_REACH, ...(on === 'color' ? { color: area?.color ?? 0 } : {}) });
  };
  return (
    // No sound setting belongs to an area, so its slider must not match one of the effect's.
    <ModCategoryCtx.Provider value={[]}>
      <div className="flex flex-col gap-2" data-effect-area={id}>
        <button
          onClick={() => setOpen(!shown)} disabled={!!area} aria-expanded={shown} aria-label={`Where ${label} lands: ${chosen.label}`}
          className="wav-choice w-full text-[10px] bg-transparent"
        >
          <span className="flex items-center justify-between w-full">
            <span className="text-white">Lands on</span>
            <span className="flex items-center gap-1 text-wav-text-2">{chosen.label}{!area && <CaretDown weight="regular" className={`w-3 h-3 transition-transform ${shown ? 'rotate-180' : ''}`} />}</span>
          </span>
        </button>
        {shown && <TabGrid ariaLabel={`Where ${label} lands`} value={chosen.id} onChange={pick} options={AREA_CHOICES} />}
        {area?.on === 'color' && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Which color">
            {ctx.colors.map((c, i) => {
              const on = Math.min(area.color ?? 0, ctx.colors.length - 1) === i;
              return (
                <button
                  key={i} onClick={() => ctx.setArea(id, { ...area, color: i })} aria-pressed={on} aria-label={`Color ${i + 1}`}
                  className={`wav-choice flex-1 min-w-6 border-2 ${on ? 'border-white' : 'border-transparent'}`} style={{ background: `rgb(${c.r} ${c.g} ${c.b})` }}
                />
              );
            })}
          </div>
        )}
        {area && area.on !== 'painted' && (
          <SliderRow label="Reach:" title="How much of the picture it takes" value={area.reach} onChange={(reach) => ctx.setArea(id, { ...area, reach })} min="0.05" max="1" step="0.01" />
        )}
        {area?.on === 'painted' && (
          <button onClick={() => ctx.paint(id)} className="wav-choice text-[10px] bg-wav-field text-white hover:bg-wav-hover">Paint on the picture</button>
        )}
      </div>
    </ModCategoryCtx.Provider>
  );
}
