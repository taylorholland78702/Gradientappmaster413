import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CaretLeft } from '@phosphor-icons/react';
import { SHEET_HEADER } from '../utils/sheet';

const CHIPS = 44;
/** The group names and one row of pictures: what is left for the settings above them is the rest of the panel. */
export const PICKER_ROW_HEIGHT = 146;

/** One image holding every picture, in cells of 8:5, and which item is in which cell. */
export interface PictureSheet { url: string; columns: number; order: string[] }

export function pictureStyle({ url, columns, order }: PictureSheet, id: string): React.CSSProperties | undefined {
  const at = order.indexOf(id);
  if (at < 0) return undefined;
  const rows = Math.ceil(order.length / columns);
  return {
    backgroundImage: `url(${url})`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${((at % columns) / (columns - 1)) * 100}% ${(Math.floor(at / columns) / (rows - 1)) * 100}%`,
  };
}

/** Pictures that are all on one sheet, or a way to say which sheet an item is on. */
export type PictureSheets = PictureSheet | ((id: string) => PictureSheet);
export const sheetOf = (sheets: PictureSheets, id: string): PictureSheet => (typeof sheets === 'function' ? sheets(id) : sheets);

/** Three across on a phone held upright. */
export const PICTURE_GRID: React.CSSProperties = { gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))' };

/** One picture with its name under it. */
export function PictureTile({ id, label, sheet, isOn, onPick, blocked, badge, icon, className }: {
  id: string; label: string; sheet: PictureSheet; isOn: boolean; onPick: () => void;
  blocked?: string; badge?: { text: string; title: string }; icon?: React.ReactNode; className: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      disabled={!!blocked}
      title={blocked}
      onClick={onPick}
      className={`block text-left ${className} ${blocked ? 'opacity-30 cursor-not-allowed' : ''}`}
    >
      <span className="relative flex items-center justify-center w-full bg-wav-field text-white" style={{ aspectRatio: '8 / 5', ...pictureStyle(sheet, id) }}>
        {icon}
        {isOn && <span className="absolute inset-0 border-[3px] border-white" />}
        {badge && <span title={badge.title} className={`absolute right-0 bottom-0 min-w-5 px-1 text-[10px] font-bold text-center ${isOn ? 'bg-white text-black' : 'bg-black text-white'}`}>{badge.text}</span>}
      </span>
      <span className={`block truncate py-0.5 text-[11px] leading-4 ${isOn ? 'px-1 wav-on' : 'text-white'}`}>{label}</span>
    </button>
  );
}

export interface PicturePickerProps {
  /** What the groups hold, for a screen reader: "Effect groups". */
  groupsLabel: string;
  groups: { id: string; label: string; items: string[] }[];
  sheet: PictureSheets;
  labelOf: (id: string) => string;
  /** What is on, most recent last. */
  active: string[];
  isFull: boolean;
  onPick: (id: string) => void;
  /** Leaves the grid for the settings; absent when they are already on screen. */
  onAdjust?: () => void;
  /** Something more at the bottom of the full grid. */
  footer?: React.ReactNode;
  /** Said of an item that can't be picked now; nothing for one that can. */
  blockedReason?: (id: string) => string | undefined;
  /** A small number on the picture. */
  badgeOf?: (id: string) => { text: string; title: string } | undefined;
  /** Stands in for an item that has no picture. */
  iconOf?: (id: string) => React.ReactNode;
  /** For a list inside another, such as the modes of one gradient: a way back takes the place of the group names. */
  back?: { label: string; onBack: () => void; note: string };
}

/** Choosing something on a phone by its picture. Below full height it is one sideways row for the chosen group, under the
 *  settings; at full height it is every group in a grid, and the group names jump to their part of it. */
export function PicturePicker({ groupsLabel, groups, sheet, labelOf, active, isFull, onPick, onAdjust, footer, blockedReason, badgeOf, iconOf, back }: PicturePickerProps) {
  const groupOf = (id: string) => groups.find(g => g.items.includes(id))?.id;
  const rootRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const last = active[active.length - 1];
  const [group, setGroup] = useState(() => groupOf(last) ?? groups[0].id);
  const groupRef = useRef(group);
  groupRef.current = group;
  const panel = () => rootRef.current?.closest<HTMLElement>('[role="dialog"]') ?? null;
  const sections = () => [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-picture-group]') ?? [])];

  const jumpTo = (id: string) => {
    const el = panel();
    const section = sections().find(s => s.dataset.pictureGroup === id);
    if (el && section) el.scrollTop += section.getBoundingClientRect().top - el.getBoundingClientRect().top - SHEET_HEADER - CHIPS;
  };
  // Shuffle can turn on something in another group: show that one.
  const lastRef = useRef(last);
  useEffect(() => {
    if (lastRef.current === last) return;
    lastRef.current = last;
    const next = groupOf(last);
    if (!next || next === groupRef.current) return;
    setGroup(next);
    if (isFull) jumpTo(next);
  }, [last, isFull]);
  useLayoutEffect(() => {
    const el = panel();
    if (!isFull) { el?.scrollTo({ top: 0 }); return; }
    jumpTo(groupRef.current);
    // A long group can still leave what is on below the fold.
    const on = rootRef.current?.querySelector<HTMLElement>('section [aria-pressed="true"]')?.getBoundingClientRect();
    if (!el || !on) return;
    // The panel may still be growing, so measure against the height it is going to.
    const height = parseFloat(el.style.getPropertyValue('--sheet-h')) || el.clientHeight;
    const bottom = on.bottom - el.getBoundingClientRect().top;
    if (bottom > height - CHIPS) el.scrollTop += bottom - height / 2;
  }, [isFull]);
  // The row starts at its first picture, or with what is on in the middle.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (!strip || isFull) return;
    const on = strip.querySelector<HTMLElement>('[aria-pressed="true"]');
    strip.scrollLeft = on ? on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2 : 0;
  }, [group, isFull]);
  // The names run off the side: keep the chosen one in sight.
  useLayoutEffect(() => {
    const chips = chipsRef.current, on = chips?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (chips && on) chips.scrollLeft = on.offsetLeft - (chips.clientWidth - on.offsetWidth) / 2;
  }, [group]);
  // The group name follows the grid as it is scrolled. At the very end it is the last one, which may not reach the top.
  useEffect(() => {
    const el = panel();
    if (!isFull || !el) return;
    const follow = () => {
      const all = sections();
      const line = el.getBoundingClientRect().top + SHEET_HEADER + CHIPS + 24;
      const isEnd = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      const at = isEnd ? all[all.length - 1] : [...all].reverse().find(s => s.getBoundingClientRect().top <= line);
      if (at?.dataset.pictureGroup) setGroup(at.dataset.pictureGroup);
    };
    el.addEventListener('scroll', follow, { passive: true });
    return () => el.removeEventListener('scroll', follow);
  }, [isFull]);

  const tile = (id: string, className: string) => (
    <PictureTile
      key={id} id={id} label={labelOf(id)} sheet={sheetOf(sheet, id)} isOn={active.includes(id)} onPick={() => onPick(id)}
      blocked={blockedReason?.(id)} badge={badgeOf?.(id)} icon={iconOf?.(id)} className={className}
    />
  );
  const shown = groups.find(g => g.id === group) ?? groups[0];

  return (
    <div ref={rootRef} className="min-w-0">
      <div role="group" aria-label={groupsLabel} ref={chipsRef} className="sticky z-10 flex overflow-x-auto overscroll-x-contain bg-wav-surface border-b border-wav-line-strong" style={{ top: SHEET_HEADER, height: CHIPS }}>
        {back ? (<>
          <button type="button" onClick={back.onBack} className="flex items-center gap-1 pl-2 pr-3 text-[12px] font-semibold text-white"><CaretLeft weight="bold" className="w-4 h-4" />{back.label}</button>
          <span className="flex-1 self-center pr-3 text-right text-[12px] text-wav-text-2">{back.note}</span>
        </>) : groups.map(g => (
          <button
            key={g.id}
            type="button"
            aria-pressed={g.id === group}
            onClick={() => { setGroup(g.id); if (isFull) jumpTo(g.id); }}
            className={`flex-auto shrink-0 px-2.5 text-[12px] font-semibold ${g.id === group ? 'wav-on' : 'text-white'}`}
          >{g.label}</button>
        ))}
      </div>
      {isFull ? (<>
        <div className="px-3 pb-3">
          {groups.map(g => (
            <section key={g.id} data-picture-group={g.id} aria-label={g.label}>
              <h3 className={back ? 'sr-only' : 'pt-3 pb-2 text-[12px] font-bold text-white'}>{g.label} <span className="font-normal text-wav-text-2">{g.items.length}</span></h3>
              <div className={`grid gap-2 ${back ? 'pt-3' : ''}`} style={PICTURE_GRID}>{g.items.map(id => tile(id, 'min-w-0'))}</div>
            </section>
          ))}
        </div>
        {onAdjust && (active.length > 0 || footer) && (
          <div className="sticky bottom-0 z-10 flex items-center justify-between gap-2 pl-3 bg-wav-surface border-t border-wav-line-strong">
            <span className="flex-1 min-w-0 truncate text-[12px] text-white">{active.length ? <><b>{labelOf(last)}{active.length > 1 ? ` + ${active.length - 1}` : ''}</b> is on</> : 'Nothing is on'}</span>
            {footer}
            <button type="button" onClick={onAdjust} className="shrink-0 h-11 px-5 bg-white text-black text-[12px] font-bold">Adjust</button>
          </div>
        )}
      </>) : (
        <div ref={stripRef} className="relative flex gap-2 px-3 pt-2 pb-1 overflow-x-auto overflow-y-hidden overscroll-x-contain">
          {shown.items.map(id => tile(id, 'shrink-0 w-28'))}
        </div>
      )}
    </div>
  );
}
