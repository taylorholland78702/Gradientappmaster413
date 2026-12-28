import React from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { type ColorRGB } from '../constants/gradientEffects';
import { type GradientLook } from '../constants/gradientLooks';
import { PALETTE_GROUPS, type PalettePreset } from '../constants/palettePresets';
import { ALL_PALETTES, closestPalette } from '../utils/closestPalette';

interface LooksMenuProps {
  gradientName: string;
  looks: GradientLook[];
  gradientColors: ColorRGB[];
  onLook: (look: GradientLook) => void;
  /** Lists the palette library too. Without it, palettes are chosen somewhere else (Color). */
  onPalette?: (palette: PalettePreset) => void;
}

const swatch = (colors: string[]) => `linear-gradient(to right, ${colors.join(', ')})`;

const LooksMenuInner: React.FC<LooksMenuProps> = ({ gradientName, looks, gradientColors, onLook, onPalette }) => {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey, true); };
  }, [open]);

  // This can open at the end of a panel's settings, mostly out of sight: bring it up.
  const listRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (open) listRef.current?.scrollIntoView({ block: 'nearest' }); }, [open]);

  // The closest Look or palette within tolerance, shown on the button.
  const active = React.useMemo(() => {
    return closestPalette(gradientColors, onPalette ? [...looks, ...ALL_PALETTES] : looks);
  }, [looks, gradientColors, onPalette]);

  const rowClass = (isActive: boolean) =>
    `wav-tap w-full flex items-center gap-2 px-2 py-1.5 text-[10px] text-left transition-all ${isActive ? 'wav-on' : 'text-white hover:bg-wav-hover'}`;

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={onPalette ? 'Pick a Look or a color palette' : 'Pick a Look: colors and settings made for this gradient'}
        className="wav-tap w-full flex items-center gap-2 px-2 py-1.5 text-[10px] text-white bg-wav-field hover:bg-wav-hover border border-wav-line transition-all"
      >
        <span aria-hidden="true" className="block w-8 h-3 border border-wav-line shrink-0" style={{ background: swatch((active?.colors ?? gradientColors.map(c => `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`))) }} />
        <span className="flex-1 text-left truncate">{active ? active.name : onPalette ? 'Custom colors' : 'Choose a look'}</span>
        <CaretDown weight="regular" className={`w-3 h-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div ref={listRef} data-panel-scroll role="listbox" aria-label={onPalette ? 'Looks and palettes' : 'Looks'} className="absolute left-0 right-0 top-full mt-0.5 z-30 max-h-60 overflow-y-auto border border-wav-line shadow-lg"
          style={{ backgroundColor: '#0b0b10' }}>
          {looks.length > 0 && (
            <div>
              <div className="px-2 pt-1.5 pb-1 text-[9px] uppercase tracking-wide text-wav-text-3 sticky top-0" style={{ backgroundColor: '#0b0b10' }}>{gradientName} Looks</div>
              {looks.map(look => (
                <button
                  key={look.name}
                  role="option"
                  aria-selected={active?.name === look.name}
                  onClick={() => { onLook(look); setOpen(false); }}
                  title={`Apply the ${look.name} look — sets the palette and its settings`}
                  className={rowClass(active?.name === look.name)}
                >
                  <span aria-hidden="true" className="block w-8 h-3 border border-wav-line shrink-0" style={{ background: swatch(look.colors) }} />
                  {look.name}
                </button>
              ))}
            </div>
          )}
          {onPalette && PALETTE_GROUPS.map(g => (
            <div key={g.group}>
              <div className="px-2 pt-1.5 pb-1 text-[9px] uppercase tracking-wide text-wav-text-3 sticky top-0" style={{ backgroundColor: '#0b0b10' }}>{g.group}</div>
              {g.palettes.map(p => (
                <button
                  key={p.name}
                  role="option"
                  aria-selected={active?.name === p.name}
                  onClick={() => { onPalette(p); setOpen(false); }}
                  title={`Use the ${p.name} palette (colors only)`}
                  className={rowClass(active?.name === p.name)}
                >
                  <span aria-hidden="true" className="block w-8 h-3 border border-wav-line shrink-0" style={{ background: swatch(p.colors) }} />
                  {p.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const LooksMenu = React.memo(LooksMenuInner);
