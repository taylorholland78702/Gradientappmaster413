import React, { useEffect, useMemo, useState } from 'react';
import { CaretDown, Plus, StackSimple } from '@phosphor-icons/react';
import type { ColorRGB, EffectType, GradientType } from '../constants/gradientEffects';
import { EFFECT_LABELS } from '../constants/effectRegistry';
import { familyOf, GRADIENT_FAMILIES } from '../constants/gradientEffects';
import { ALL_PALETTES, closestPalette } from '../utils/closestPalette';
import type { Layers } from '../utils/layers';
import { EFFECT_SHEET, GRADIENT_SHEET } from '../constants/pictureSheets';
import { HoldButton } from './HoldButton';
import { canShuffleOne, ShuffleOneButton, type ShuffleOne } from './ShuffleOneButton';
import { pictureStyle } from './PicturePicker';
import { LOOK_ROWS, type LookRow } from '../constants/lookRows';

export interface LookSummary {
  gradientType: GradientType;
  getGradientDisplayName: (type: GradientType) => string;
  gradientColors: ColorRGB[];
  activeEffects: EffectType[];
  layers: Layers;
}

/** What each row says is on. */
export function lookSummary(p: LookSummary): Record<LookRow, string> {
  const family = familyOf(p.gradientType);
  const mode = family?.members.find(m => m.type === p.gradientType)?.label;
  const on = [p.layers.scene && 'Second scene', p.layers.words && 'Text', p.layers.logo && 'Logo'].filter(Boolean);
  return {
    gradients: family ? `${GRADIENT_FAMILIES.find(f => f.id === family.id)!.label}: ${mode}` : p.getGradientDisplayName(p.gradientType),
    color: closestPalette(p.gradientColors, ALL_PALETTES)?.name ?? 'Custom colors',
    effects: p.activeEffects.map(e => EFFECT_LABELS[e]).join(', ') || 'None',
    layers: on.join(', ') || 'None',
  };
}

/** Desktop's Look panel: everything on the picture as four rows that stay in sight. The open one's settings are between it and the next. */
export function LookRows({ open, onOpen, shuffleOne, summary, children }: { open: LookRow; onOpen: (row: LookRow) => void; shuffleOne: ShuffleOne; summary: LookSummary; children: React.ReactNode }) {
  const [isFolded, setIsFolded] = useState(false);
  useEffect(() => setIsFolded(false), [open]);
  const { gradientType, getGradientDisplayName, gradientColors, activeEffects, layers } = summary;
  const names = useMemo(() => lookSummary({ gradientType, getGradientDisplayName, gradientColors, activeEffects, layers }), [gradientType, getGradientDisplayName, gradientColors, activeEffects, layers]);
  const last = activeEffects[activeEffects.length - 1];
  const picture: Record<LookRow, React.CSSProperties | undefined> = {
    gradients: pictureStyle(GRADIENT_SHEET, familyOf(gradientType)?.id ?? gradientType),
    color: { background: `linear-gradient(to right, ${gradientColors.map(c => `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`).join(', ')})` },
    effects: last && pictureStyle(EFFECT_SHEET, last),
    layers: undefined,
  };
  return (<>
    {LOOK_ROWS.map(({ id, label, part }) => {
      const isOpen = id === open && !isFolded;
      return (
        <React.Fragment key={id}>
          <div className={`shrink-0 h-[60px] flex items-stretch border-b ${isOpen ? 'border-wav-line' : 'border-wav-line-strong'}`}>
            <button
              type="button" aria-expanded={isOpen} onClick={() => { if (id === open) setIsFolded(f => !f); else onOpen(id); }}
              className="flex-1 min-w-0 flex items-center gap-3 pl-4 text-left hover:bg-wav-hover"
            >
              <span aria-hidden="true" className="w-14 h-10 shrink-0 flex items-center justify-center bg-wav-field text-wav-text-2" style={picture[id]}>
                {!picture[id] && (names[id] === 'None' ? <Plus className="w-4 h-4" /> : <StackSimple className="w-5 h-5" />)}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[12px] leading-4 text-wav-text-2">{label}</span>
                <span className="block truncate text-[14px] leading-5 font-semibold text-white" title={names[id]}>{names[id]}</span>
              </span>
              <CaretDown aria-hidden="true" className={`w-3.5 h-3.5 mr-1 shrink-0 text-wav-text-2 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {canShuffleOne(id) && <ShuffleOneButton what={id} shuffleOne={shuffleOne} className="w-9 shrink-0" />}
            {part ? <HoldButton part={part} className="w-9 shrink-0" /> : <span className="w-[72px] shrink-0" />}
          </div>
          {id === open && <section aria-label={label} hidden={isFolded} className={isFolded ? '' : 'min-h-0 flex flex-col border-b border-wav-line-strong'}>{!isFolded && children}</section>}
        </React.Fragment>
      );
    })}
  </>);
}
