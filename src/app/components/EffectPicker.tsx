import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image, TextT } from '@phosphor-icons/react';
import pictures from '../../assets/effect-pictures.webp';
import { EFFECT_LABELS, type EffectType } from '../constants/effectRegistry';
import { EFFECT_GROUPS, groupOfEffect, PICTURE_COLUMNS, PICTURE_ORDER } from '../constants/effectGroups';
import { SHEET_HEADER } from '../utils/sheet';

const CHIPS = 44;
/** The group names and one row of pictures: what is left for the settings above them is the rest of the panel. */
export const PICKER_ROW_HEIGHT = 146;
const ROWS = Math.ceil(PICTURE_ORDER.length / PICTURE_COLUMNS);

function pictureStyle(id: EffectType): React.CSSProperties | undefined {
  const at = PICTURE_ORDER.indexOf(id);
  if (at < 0) return undefined;
  return {
    backgroundImage: `url(${pictures})`,
    backgroundSize: `${PICTURE_COLUMNS * 100}% ${ROWS * 100}%`,
    backgroundPosition: `${((at % PICTURE_COLUMNS) / (PICTURE_COLUMNS - 1)) * 100}% ${(Math.floor(at / PICTURE_COLUMNS) / (ROWS - 1)) * 100}%`,
  };
}

function EffectTile({ id, isOn, place, isBlocked, onPick, className }: { id: EffectType; isOn: boolean; place: number; isBlocked: boolean; onPick: (id: EffectType) => void; className: string }) {
  const Icon = id === 'caption' ? TextT : id === 'photo' ? Image : null;
  return (
    <button
      type="button"
      aria-pressed={isOn}
      disabled={isBlocked}
      title={isBlocked ? 'Effect stack is at its performance budget: remove one to add another' : undefined}
      onClick={() => onPick(id)}
      className={`block text-left ${className} ${isBlocked ? 'opacity-30 cursor-not-allowed' : ''}`}
    >
      <span className="relative flex items-center justify-center w-full bg-wav-field text-white" style={{ aspectRatio: '8 / 5', ...pictureStyle(id) }}>
        {Icon && <Icon className="w-6 h-6" />}
        {isOn && <span className="absolute inset-0 border-[3px] border-white" />}
        {place > 0 && <span className="absolute right-0 bottom-0 min-w-5 px-1 bg-white text-black text-[10px] font-bold text-center">{place}</span>}
      </span>
      <span className={`block truncate py-0.5 text-[11px] leading-4 ${isOn ? 'px-1 bg-white text-black font-bold' : 'text-white'}`}>{EFFECT_LABELS[id]}</span>
    </button>
  );
}

/** Choosing an effect on a phone, by picture. Below full height it is one sideways row for the chosen group, under the
 *  settings; at full height it is every group in a grid, and the group names jump to their part of it. */
export function EffectPicker({ activeEffects, isMulti, isFull, isBlocked, onPick, onAdjust }: {
  activeEffects: EffectType[];
  isMulti: boolean;
  isFull: boolean;
  isBlocked: (id: EffectType) => boolean;
  onPick: (id: EffectType) => void;
  /** Leaves the grid for the settings; absent when they are already on screen. */
  onAdjust?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const last = activeEffects[activeEffects.length - 1];
  const [group, setGroup] = useState(() => groupOfEffect(last) ?? EFFECT_GROUPS[0].id);
  const groupRef = useRef(group);
  groupRef.current = group;
  const panel = () => rootRef.current?.closest<HTMLElement>('[role="dialog"]') ?? null;
  const sections = () => [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-effect-group]') ?? [])];

  const jumpTo = (id: string) => {
    const el = panel();
    const section = sections().find(s => s.dataset.effectGroup === id);
    if (el && section) el.scrollTop += section.getBoundingClientRect().top - el.getBoundingClientRect().top - SHEET_HEADER - CHIPS;
  };
  // Shuffle can turn on something in another group: show that one.
  const lastRef = useRef(last);
  useEffect(() => {
    if (lastRef.current === last) return;
    lastRef.current = last;
    const next = groupOfEffect(last);
    if (!next || next === groupRef.current) return;
    setGroup(next);
    if (isFull) jumpTo(next);
  }, [last, isFull]);
  useLayoutEffect(() => {
    if (isFull) jumpTo(groupRef.current);
    else panel()?.scrollTo({ top: 0 });
  }, [isFull]);
  // The row starts at its first picture, or with what is on in the middle.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip || isFull) return;
    const on = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
    strip.scrollLeft = on ? on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2 : 0;
  }, [group, isFull]);
  // The group name follows the grid as it is scrolled. At the very end it is the last one, which may not reach the top.
  useEffect(() => {
    const el = panel();
    if (!isFull || !el) return;
    const follow = () => {
      const all = sections();
      const line = el.getBoundingClientRect().top + SHEET_HEADER + CHIPS + 24;
      const isEnd = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      const at = isEnd ? all[all.length - 1] : [...all].reverse().find(s => s.getBoundingClientRect().top <= line);
      if (at?.dataset.effectGroup) setGroup(at.dataset.effectGroup);
    };
    el.addEventListener('scroll', follow, { passive: true });
    return () => el.removeEventListener('scroll', follow);
  }, [isFull]);

  const tile = (id: EffectType, className: string) => (
    <EffectTile key={id} id={id} className={className} isOn={activeEffects.includes(id)} place={isMulti ? activeEffects.indexOf(id) + 1 : 0} isBlocked={isBlocked(id)} onPick={onPick} />
  );
  const shown = EFFECT_GROUPS.find(g => g.id === group) ?? EFFECT_GROUPS[0];

  return (
    <div ref={rootRef} className="min-w-0">
      <div role="group" aria-label="Effect groups" className="sticky z-10 flex bg-black border-b border-wav-line-strong" style={{ top: SHEET_HEADER, height: CHIPS }}>
        {EFFECT_GROUPS.map(g => (
          <button
            key={g.id}
            type="button"
            aria-pressed={g.id === group}
            onClick={() => { setGroup(g.id); if (isFull) jumpTo(g.id); }}
            className={`flex-auto px-1 text-[12px] font-semibold ${g.id === group ? 'bg-white text-black' : 'text-white'}`}
          >{g.label}</button>
        ))}
      </div>
      {isFull ? (<>
        <div className="px-3 pb-3">
          {EFFECT_GROUPS.map(g => (
            <section key={g.id} data-effect-group={g.id} aria-label={g.label}>
              <h3 className="pt-3 pb-2 text-[12px] font-bold text-white">{g.label} <span className="font-normal text-wav-text-2">{g.effects.length}</span></h3>
              <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))' }}>{g.effects.map(id => tile(id, 'min-w-0'))}</div>
            </section>
          ))}
        </div>
        {onAdjust && activeEffects.length > 0 && (
          <div className="sticky bottom-0 z-10 flex items-center justify-between gap-2 pl-3 bg-black border-t border-wav-line-strong">
            <span className="min-w-0 truncate text-[12px] text-white"><b>{EFFECT_LABELS[last]}{activeEffects.length > 1 ? ` + ${activeEffects.length - 1}` : ''}</b> is on</span>
            <button type="button" onClick={onAdjust} className="shrink-0 h-11 px-5 bg-white text-black text-[12px] font-bold">Adjust</button>
          </div>
        )}
      </>) : (
        <div ref={stripRef} className="relative flex gap-2 px-3 pt-2 pb-1 overflow-x-auto overflow-y-hidden overscroll-x-contain">
          {shown.effects.map(id => tile(id, 'shrink-0 w-28'))}
        </div>
      )}
    </div>
  );
}
