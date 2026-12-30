import React, { useMemo } from 'react';
import { CaretRight, Plus, StackSimple } from '@phosphor-icons/react';
import type { ColorRGB, EffectType, GradientType } from '../constants/gradientEffects';
import { EFFECT_LABELS } from '../constants/effectRegistry';
import { familyOf, GRADIENT_FAMILIES } from '../constants/gradientEffects';
import { ALL_PALETTES, closestPalette } from '../utils/closestPalette';
import type { Layers } from '../utils/layers';
import { EFFECT_SHEET, gradientPicture } from '../constants/pictureSheets';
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

/** Look's recipe: the four parts of what is on the picture. Each opens the page with everything it has, and can be shuffled or locked by itself. */
export function LookRows({ onOpen, shuffleOne, summary }: { onOpen: (row: LookRow) => void; shuffleOne: ShuffleOne; summary: LookSummary }) {
  const { gradientType, getGradientDisplayName, gradientColors, activeEffects, layers } = summary;
  const names = useMemo(() => lookSummary({ gradientType, getGradientDisplayName, gradientColors, activeEffects, layers }), [gradientType, getGradientDisplayName, gradientColors, activeEffects, layers]);
  const last = activeEffects[activeEffects.length - 1], own = gradientPicture(gradientType);
  const picture: Record<LookRow, React.CSSProperties | undefined> = {
    gradients: pictureStyle(own.sheet, own.id),
    color: { background: `linear-gradient(to right, ${gradientColors.map((c, i, all) => `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}) ${(i / all.length) * 100}% ${((i + 1) / all.length) * 100}%`).join(', ')})` },
    effects: last && pictureStyle(EFFECT_SHEET, last),
    layers: undefined,
  };
  return (
    <div role="group" aria-label="Parts of the look" className="border-t border-wav-line">
      {LOOK_ROWS.map(({ id, label, part }) => (
        <div key={id} className="h-[38px] wav-look-row flex items-stretch border-b border-wav-line">
          <button type="button" onClick={() => onOpen(id)} title={`Everything in ${label}`} className="flex-1 min-w-0 flex items-center gap-2 text-left hover:bg-wav-hover">
            <span aria-hidden="true" className="w-10 aspect-[8/5] shrink-0 flex items-center justify-center bg-wav-field text-wav-text-2" style={picture[id]}>
              {!picture[id] && (names[id] === 'None' ? <Plus className="w-3 h-3" /> : <StackSimple className="w-3.5 h-3.5" />)}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[9px] leading-3 text-wav-text-2">{label}</span>
              <span className="block truncate text-[11px] leading-4 font-semibold text-white" title={names[id]}>{names[id]}</span>
            </span>
            {!part && <CaretRight aria-hidden="true" className="w-3 h-3 mx-2.5 shrink-0 text-wav-text-2" />}
          </button>
          {canShuffleOne(id) && <ShuffleOneButton what={id} shuffleOne={shuffleOne} className="w-8 wav-look-side shrink-0" />}
          {part && <HoldButton part={part} className="w-8 wav-look-side shrink-0" />}
        </div>
      ))}
    </div>
  );
}
