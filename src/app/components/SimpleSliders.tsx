import { useMemo, useRef, useState } from 'react';
import { CaretRight } from '@phosphor-icons/react';
import type { ColorRGB, EffectType, GradientType } from '../constants/gradientEffects';
import { EFFECT_SPEED_KEYS, type EffectSpeedKey, type EffectSpeeds } from '../constants/effectSpeeds';
import type { TabId } from '../constants/lookRows';
import { MOTION_LEVELS, motionSettings, setMotionSettings, type MotionLevel } from '../utils/audioMotion';
import { createColorMemory } from '../utils/colorDials';
import { createDialMemory, DIALS, dialControls, MIDDLE, moved, type DialControl, type DialId, type DialModes } from '../utils/dials';
import { ChoiceChips, choice } from './choice';
import { ModCategoryCtx } from './LearnContext';
import { SliderRow } from './SliderRow';

export interface LookSettings extends DialModes {
  gradientType: GradientType; activeEffects: EffectType[]; /** Where the colors are heading: they fade there after undo or a new palette. */
  targetColors: ColorRGB[];
  setColorsInstant: (c: ColorRGB[]) => void; saveCurrentState: () => void;
  effectSpeeds: EffectSpeeds; setEffectSpeed: (k: EffectSpeedKey, v: number) => void;
}

const speedKey = (key: string) => EFFECT_SPEED_KEYS.find(k => key === `${k}Speed`);
/** The look's settings by name: every one has its setter beside it, under the same name. */
export const readSetting = (p: LookSettings, key: string): number => { const k = speedKey(key); return k ? p.effectSpeeds[k] : Number((p as unknown as Record<string, unknown>)[key]); };
export function writeSetting(p: LookSettings, key: string, value: number): void {
  const k = speedKey(key);
  if (k) p.setEffectSpeed(k, value);
  else (p as unknown as Record<string, (v: number) => void>)[`set${key[0].toUpperCase()}${key.slice(1)}`]?.(value);
}
export const valuesOf = (p: LookSettings, controls: DialControl[]): Record<string, number> => Object.fromEntries(controls.map(c => [c.key, readSetting(p, c.key)]));

// They outlast the panel, so closing Look and coming back finds them where they were left.
export const dialMemory = createDialMemory();
const colorMemory = createColorMemory();

/** Where Range is: it moves the colors, and Contrast on the gradients that have one, and both must still be where it put them. */
function rangeAt(p: LookSettings, controls: DialControl[], isHeld = false): number {
  const own = moved(controls), at = colorMemory.at('range', p.targetColors, isHeld);
  return !own.length || dialMemory.at('range', valuesOf(p, own)) === at ? at : MIDDLE;
}
/** Moves one of the simple sliders that change the look. */
export function moveDial(p: LookSettings, id: DialId, at: number, controls: DialControl[], isHeld = false): void {
  if (id === 'color' || id === 'range') {
    if (id === 'range' && !isHeld && rangeAt(p, controls) === MIDDLE) { colorMemory.settle('range', p.targetColors); dialMemory.settle('range'); }
    p.setColorsInstant(colorMemory.move(id, at, p.targetColors, isHeld));
  }
  if (id === 'color') return;
  const values = dialMemory.move(id, at, controls, valuesOf(p, moved(controls)));
  for (const key in values) writeSetting(p, key, values[key]);
}

const PAGE: Record<DialId, { tab: TabId; label: string }> = {
  scale: { tab: 'gradients', label: 'All of this gradient’s controls' }, detail: { tab: 'gradients', label: 'All of this gradient’s controls' },
  motion: { tab: 'gradients', label: 'All of this gradient’s controls' }, range: { tab: 'gradients', label: 'All of this gradient’s controls' },
  finish: { tab: 'effects', label: 'All effect controls' }, color: { tab: 'color', label: 'All color controls' }, music: { tab: 'audio', label: 'All audio controls' },
};

/** Look's seven simple sliders. Each moves several real ones at once, and its name opens those. */
export function SimpleSliders({ settings: p, onOpen }: { settings: LookSettings; onOpen: (tab: TabId) => void }) {
  const [open, setOpen] = useState<DialId | null>(null);
  const [level, setLevel] = useState<MotionLevel>(motionSettings.level);
  const { gradientType, activeEffects, particlesMode, shapesMode, windmillMode, blurType, paletteMode } = p;
  const controls = useMemo(() => dialControls(gradientType, activeEffects, { particlesMode, shapesMode, windmillMode, blurType, paletteMode }), [gradientType, activeEffects, particlesMode, shapesMode, windmillMode, blurType, paletteMode]);
  // One undo step for each time a slider is taken hold of, not one for every place it passes. Arrow keys let go when they stop.
  const isHeld = useRef(false), isDown = useRef(false), letGo = useRef(0);
  const release = () => { isHeld.current = false; isDown.current = false; };
  const down = () => { isDown.current = true; window.addEventListener('pointerup', release, { once: true }); window.addEventListener('pointercancel', release, { once: true }); };
  const hold = () => {
    if (!isHeld.current) p.saveCurrentState();
    isHeld.current = true;
    window.clearTimeout(letGo.current);
    if (!isDown.current) letGo.current = window.setTimeout(release, 700);
  };

  const move = (id: DialId, at: number) => {
    const wasHeld = isHeld.current;
    hold();
    moveDial(p, id, at, controls[id], wasHeld);
  };
  const setMusic = (l: MotionLevel) => { setLevel(l); setMotionSettings({ level: l }); };

  return (
    <div className="flex flex-col gap-1" onPointerDownCapture={down}>
      {DIALS.map(({ id, label, title }) => {
        const isOpen = open === id, turned = moved(controls[id]), own = [...turned, ...controls[id].filter(c => c.turn === 0)];
        const name = (
          <button type="button" onClick={() => setOpen(isOpen ? null : id)} aria-expanded={isOpen} title={`${title}. Press for the controls behind it`} className="wav-hit relative flex items-center gap-1 text-left text-[11px] text-white font-medium">
            <CaretRight aria-hidden="true" weight="bold" className={`w-2.5 h-2.5 shrink-0 text-wav-text-2 transition-transform ${isOpen ? 'rotate-90' : ''}`} />{label}
          </button>
        );
        const page = PAGE[id === 'range' && !own.length ? 'color' : id];
        const empty = id === 'finish' ? (controls.finish.length ? 'Open it for its controls' : activeEffects.length ? 'Nothing here to change' : 'Pick a finish first') : own.length ? 'Open it for its controls' : 'Nothing here to change';
        const levels = MOTION_LEVELS.map(l => l.id);
        return (
          <div key={id} data-dial={id} className={isOpen ? 'border-b border-wav-line pb-2.5' : ''}>
            <div className="min-h-7 flex items-center [&>*]:flex-1 [&>*]:min-w-0">
              {id === 'music' ? <SliderRow label={name} name={label} rest={levels.indexOf('strong')} value={levels.indexOf(level)} onChange={v => setMusic(levels[v])} min={0} max={levels.length - 1} step={1} />
                : id === 'color' ? <SliderRow label={name} name={label} rest={MIDDLE} value={colorMemory.at('color', p.targetColors, isHeld.current)} onChange={v => move('color', v)} min={0} max={100} step={1} />
                : turned.length || id === 'range' ? <SliderRow live={id} label={name} name={label} rest={MIDDLE} value={id === 'range' ? rangeAt(p, controls.range, isHeld.current) : dialMemory.at(id, valuesOf(p, turned))} onChange={v => move(id, v)} min={0} max={100} step={1} />
                : <div className="grid items-center gap-1" style={{ gridTemplateColumns: '4.75rem minmax(0,1fr)' }}>{name}<span className="text-[10px] text-wav-text-3">{empty}</span></div>}
            </div>
            {isOpen && (
              <div className="flex flex-col gap-2 pl-3.5 pt-1">
                {id === 'music' && <ChoiceChips ariaLabel="How much it moves" options={MOTION_LEVELS.map(l => ({ id: l.id, label: l.label }))} value={level} onChange={setMusic} />}
                {id === 'range' && <p className="text-[10px] text-wav-text-2">Draws this look’s colors together or apart{turned.length ? ', and moves:' : ''}</p>}
                {own.map((c, i) => (
                  <ModCategoryCtx.Provider key={c.key} value={c.category ? [c.category] : []}>
                    {i === turned.length && id !== 'color' && <p className="text-[10px] text-wav-text-2">{turned.length ? `Not moved by ${label}` : c.owner}</p>}
                    {i < turned.length && (i === 0 || own[i - 1].owner !== c.owner) && <p className="text-[10px] text-wav-text-2">{c.owner}</p>}
                    <SliderRow live={c.key} label={`${c.label}:`} value={readSetting(p, c.key)} onChange={v => writeSetting(p, c.key, v)} min={c.min} max={c.max} step={c.step} />
                  </ModCategoryCtx.Provider>
                ))}
                <button type="button" onClick={() => onOpen(page.tab)} className={choice(false, 'w-full')}>{page.label}</button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
