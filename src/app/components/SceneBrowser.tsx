import type React from 'react';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowsOutSimple, Image, MagnifyingGlass, Pause, Play, Star, X } from '@phosphor-icons/react';
import type { EffectType } from '../constants/effectRegistry';
import { pickRandomEmojiSet } from '../constants/emojiPicker';
import type { GradientType } from '../constants/gradientEffects';
import { READY_LOOKS, readyLookOnScreen } from '../constants/readyLooks';
import type { BuiltInPreset } from '../constants/ratPackPresets';
import { SCENES, findScenes, groupScenes, type Scene, type SceneKind } from '../constants/scenes';
import { toggleFavorite, useFavorites } from '../utils/favorites';
import { afterEffectPress, chooseGradient, isOverBudget, type GradientSetters } from '../utils/pickScene';
import { Switch } from './Switch';
import { MakeLook } from './MakeLook';
import { choice, TabGrid } from './choice';

// Each scene's moving picture: 2.5 seconds, looping. Fetched only when its tile comes near the screen.
const FILES = import.meta.glob('../../assets/loops/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const loopOf = (key: string): string | undefined => FILES[`../../assets/loops/${key}.webp`];

type View = SceneKind | 'favorites';
const VIEWS: { id: View; label: string }[] = [
  { id: 'looks', label: 'Looks' }, { id: 'gradients', label: 'Gradients' }, { id: 'effects', label: 'Effects' }, { id: 'favorites', label: 'Favorites' },
];
// Beside the picture it is for whole looks: gradients and effects are picked in Look. A search still finds everything.
const PANEL_VIEWS: typeof VIEWS = [{ id: 'looks', label: 'All' }, { id: 'favorites', label: 'Favorites' }];
const STILL_KEY = 'wavBrowseStill';
const startsStill = () => {
  try { const s = localStorage.getItem(STILL_KEY); if (s !== null) return s === '1'; } catch { /* storage blocked: go by the system setting */ }
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/** What it needs to know and change, whichever way it is shown. */
export interface SceneProps extends GradientSetters {
  gradientType: GradientType;
  activeEffects: EffectType[];
  setActiveEffects: (v: EffectType[]) => void;
  isMultiFxMode: boolean;
  setEmojiChars: (v: string) => void;
  loadPreset: (look: BuiltInPreset) => void;
  getCurrentLook: () => unknown;
}
export type SceneBrowserProps = SceneProps & { isMobile: boolean } & ({
  /** Full size, over the picture. `left` is the rail's right edge: on a computer it fills everything beside it. */
  inPanel: false; left: number; onClose: () => void;
} | {
  /** Inside the Presets panel, beside the picture. */
  inPanel: true; onFullSize: () => void; /** A button at the end of a group's heading. */ afterHeading?: (group: string) => React.ReactNode;
});

/** The moving picture, or its first frame when previews are held still. */
function Loop({ src, isStill }: { src: string; isStill: boolean }) {
  const frame = useRef<HTMLCanvasElement>(null);
  return (<>
    <img
      src={src} alt="" loading="lazy" decoding="async" draggable={false} width={200} height={125}
      className={`absolute inset-0 w-full h-full object-cover ${isStill ? 'invisible' : ''}`}
      onLoad={e => frame.current?.getContext('2d')?.drawImage(e.currentTarget, 0, 0, 200, 125)}
    />
    {isStill && <canvas ref={frame} width={200} height={125} className="absolute inset-0 w-full h-full" />}
  </>);
}

const SceneTile = memo(function SceneTile({ scene, isOn, isStarred, isStill, showGroup, blocked, small, onPick }: {
  scene: Scene; isOn: boolean; isStarred: boolean; isStill: boolean; showGroup: boolean; blocked: boolean; small: boolean; onPick: (scene: Scene) => void;
}) {
  const src = loopOf(scene.key);
  return (
    <div className="wav-scene group relative min-w-0">
      <button
        type="button" onClick={() => onPick(scene)} aria-pressed={isOn} disabled={blocked}
        title={blocked ? 'Effect stack is at its performance budget: remove one to add another' : undefined}
        className={`block w-full text-left ${blocked ? 'opacity-30 cursor-not-allowed' : ''}`}
      >
        <span className="relative flex items-center justify-center w-full overflow-hidden bg-wav-field text-white" style={{ aspectRatio: '8 / 5' }}>
          {src ? <Loop key={String(isStill)} src={src} isStill={isStill} /> : <Image className="w-7 h-7" />}
          <span className={`absolute inset-0 ${isOn ? 'border-[3px] border-white' : 'group-hover:border group-hover:border-white'}`} />
        </span>
        <span className={`flex items-baseline gap-2 min-w-0 py-1 ${small ? 'text-[10px] leading-3' : 'text-[12px] leading-4'} ${isOn ? 'px-1.5 wav-on' : 'text-white'}`}>
          <span className="truncate">{scene.name}</span>
          {showGroup && <span className={`ml-auto min-w-0 truncate font-normal ${small ? 'text-[9px]' : 'text-[11px]'} text-wav-text-2`}>{scene.group}</span>}
        </span>
      </button>
      <button
        type="button" onClick={() => toggleFavorite(scene.key)} aria-pressed={isStarred}
        aria-label={isStarred ? `Remove ${scene.name} from favorites` : `Add ${scene.name} to favorites`}
        className={`wav-scene-star absolute top-0 right-0 flex items-center justify-center text-white ${isStarred ? 'is-on' : ''}`}
      ><Star weight={isStarred ? 'fill' : 'bold'} className={small ? 'w-3 h-3' : 'w-4 h-4'} /></button>
    </div>
  );
});

/** What the app comes with, by a picture that moves, with search and favorites: the ready-made looks in the Looks tab of Presets, and
 *  every look, gradient and effect full size. */
export default function SceneBrowser(p: SceneBrowserProps) {
  const { isMobile, inPanel, gradientType, activeEffects, isMultiFxMode } = p;
  const [view, setView] = useState<View>('looks');
  const [text, setText] = useState('');
  const [isStill, setIsStill] = useState(startsStill);
  const setIsMoving = (on: boolean) => { setIsStill(!on); try { localStorage.setItem(STILL_KEY, on ? '0' : '1'); } catch { /* not saved this time */ } };
  const favorites = useFavorites();
  const search = useDeferredValue(text.trim());
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const showsLooks = view !== 'gradients' && view !== 'effects' || !!search;
  const lookOn = useMemo(() => (showsLooks ? readyLookOnScreen(p.getCurrentLook()) : null), [showsLooks, gradientType, activeEffects, p.getCurrentLook]);

  // A search looks through everything, whichever tab is showing.
  const sections = useMemo(() => {
    if (search) return [{ label: '', items: findScenes(search) }];
    if (view === 'favorites') return [{ label: '', items: favorites.flatMap(k => SCENES.find(s => s.key === k) ?? []) }];
    return groupScenes(SCENES.filter(s => s.kind === view));
  }, [search, view, favorites]);
  const count = sections.reduce((n, s) => n + s.items.length, 0);

  // A phone's keyboard would cover half the pictures, so there the search box waits to be tapped.
  useEffect(() => {
    if (inPanel) return;
    const before = document.activeElement;
    (isMobile ? rootRef.current : searchRef.current)?.focus();
    return () => { if (before instanceof HTMLElement && before.isConnected) before.focus(); };
  }, []);
  useEffect(() => { (inPanel ? rootRef.current?.closest('[role="dialog"]') : listRef.current)?.scrollTo({ top: 0 }); }, [search, view]);

  const isOn = (s: Scene) => (s.kind === 'gradients' ? s.id === gradientType : s.kind === 'effects' ? activeEffects.includes(s.id as EffectType) : s.id === lookOn);
  const pick = (s: Scene) => {
    if (s.kind === 'effects') {
      const id = s.id as EffectType;
      if (id === 'emoji' && !activeEffects.includes(id)) p.setEmojiChars(pickRandomEmojiSet(5));
      p.setActiveEffects(afterEffectPress(id, activeEffects, isMultiFxMode));
      // With Multi on there is likely another to add.
      if (isMultiFxMode) return;
    } else if (s.kind === 'gradients') chooseGradient(s.id as GradientType, p);
    else { const look = READY_LOOKS.flatMap(g => g.looks).find(l => l.id === s.id); if (look) p.loadPreset(look); }
    // Full size it hides the picture, so it steps aside. In the panel you can go on trying scenes.
    if (p.inPanel === false) p.onClose();
  };
  const latestPick = useRef(pick);
  latestPick.current = pick;
  const onPick = useCallback((s: Scene) => latestPick.current(s), []);

  const small = !!inPanel && !isMobile;
  const searchBox = (
    <label className={`flex items-center gap-2 bg-wav-field border border-wav-line focus-within:border-white ${isMobile ? `h-11 px-3 ${inPanel ? 'flex-1 min-w-0' : ''}` : inPanel ? 'h-7 px-2 flex-1 min-w-0' : 'h-9 px-3 w-72'}`}>
      <MagnifyingGlass className={`${small ? 'w-3 h-3' : 'w-4 h-4'} shrink-0 text-wav-text-2`} />
      <input
        ref={searchRef} type="text" enterKeyHint="search" value={text} onChange={e => setText(e.target.value)} aria-label="Search looks, gradients and effects, or describe a mood" placeholder="Search, or describe a mood"
        className="flex-1 min-w-0 bg-transparent text-white outline-none placeholder:text-wav-text-2" style={{ fontSize: isMobile ? 16 : inPanel ? 10 : 13 }}
      />
      {text && <button type="button" onClick={() => { setText(''); searchRef.current?.focus(); }} aria-label="Clear search" className="w-7 h-7 -mr-2 flex items-center justify-center text-wav-text-2 hover:text-white"><X weight="bold" className="w-3.5 h-3.5" /></button>}
    </label>
  );
  const grid = (<>
    {count === 0 && <p className={`py-10 text-center text-wav-text-2 ${small ? 'text-[10px]' : 'text-[13px]'}`}>{search ? `Nothing is called “${search}”.` : 'Press the star on any picture to keep it here.'}</p>}
    {count > 0 && sections.map(sec => (
      <section key={sec.label} aria-label={sec.label || (search ? 'Search results' : 'Favorites')}>
        {sec.label ? <div className="flex items-end justify-between gap-2"><h3 className={small ? 'pt-3 pb-1.5 text-[10px] font-bold' : inPanel ? 'pt-3 pb-2 text-[12px] font-bold' : 'pt-5 pb-2 text-[13px] font-bold'}>{sec.label} <span className="font-normal text-wav-text-2">{sec.items.length}</span></h3>{p.inPanel === true && p.afterHeading?.(sec.label)}</div> : <div className={inPanel ? 'h-2' : 'h-4'} />}
        <div className={`grid gap-y-2 ${inPanel ? 'gap-x-2' : 'gap-x-3'}`} style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${inPanel ? 100 : isMobile ? 150 : 176}px, 1fr))` }}>
          {sec.items.map(s => (
            <SceneTile
              key={s.key} scene={s} isOn={isOn(s)} isStarred={favorites.includes(s.key)} isStill={isStill} showGroup={!sec.label}
              blocked={s.kind === 'effects' && isOverBudget(s.id as EffectType, activeEffects, isMultiFxMode)} small={small} onPick={onPick}
            />
          ))}
        </div>
      </section>
    ))}
  </>);
  const makeLook = search && <MakeLook text={search} isNothingFound={count === 0} isMobile={isMobile} loadLook={look => { p.loadPreset(look as BuiltInPreset); if (p.inPanel === false) p.onClose(); }} />;
  const status = <span className="sr-only" role="status">{count} {count === 1 ? 'scene' : 'scenes'}</span>;

  if (p.inPanel === true) return (
    <div ref={rootRef} className="text-white">
      <div className="flex flex-col gap-1.5 py-1.5">
        <div className="flex gap-1.5">
          {searchBox}
          {isMobile ? (
            <button type="button" onClick={() => setIsMoving(isStill)} aria-label={isStill ? 'Move the previews' : 'Hold the previews still'} className="shrink-0 w-11 h-11 flex items-center justify-center bg-wav-field border border-wav-line">
              {isStill ? <Play weight="bold" className="w-4 h-4" /> : <Pause weight="bold" className="w-4 h-4" />}
            </button>
          ) : (
            <button type="button" onClick={p.onFullSize} aria-label="Full size" title="Full size (B)" className="shrink-0 w-7 h-7 flex items-center justify-center bg-wav-field border border-wav-line text-white hover:bg-wav-hover">
              <ArrowsOutSimple weight="bold" className="w-3 h-3" />
            </button>
          )}
        </div>
        <TabGrid<View> oneRow ariaLabel="What to browse" value={search ? null : view} onChange={v => { setText(''); setView(v); }} options={PANEL_VIEWS} />
        {makeLook}
        {status}
      </div>
      {grid}
    </div>
  );

  return (
    <div
      ref={rootRef} role="dialog" aria-label="Presets, full size" tabIndex={-1}
      className={`${isMobile ? 'wav-mobile ' : ''}fixed inset-y-0 right-0 z-[55] flex flex-col bg-wav-surface text-white outline-none`}
      style={{ left: isMobile ? 0 : p.left, paddingTop: 'env(safe-area-inset-top, 0px)' }}
      // The app's own keys (G, F, S...) must not act on the picture behind.
      onKeyDown={e => {
        const isTyping = e.target instanceof HTMLInputElement;
        if (e.key === 'Escape' && isTyping && text) { setText(''); e.stopPropagation(); return; }
        if (e.key === 'Escape' || (!isTyping && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'b')) { e.preventDefault(); p.onClose(); }
        if (!e.metaKey && !e.ctrlKey) e.stopPropagation();
      }}
    >
      <div className="relative shrink-0 flex items-center justify-center h-12 border-b border-wav-line-strong">
        {isMobile && (
          <button type="button" onClick={() => setIsMoving(isStill)} aria-label={isStill ? 'Move the previews' : 'Hold the previews still'} className="absolute left-0 top-0 w-12 h-12 flex items-center justify-center">
            {isStill ? <Play weight="bold" className="w-4 h-4" /> : <Pause weight="bold" className="w-4 h-4" />}
          </button>
        )}
        <h2 className="text-[17px] font-semibold">Presets</h2>
        <button type="button" onClick={p.onClose} aria-label="Close" className="absolute right-0 top-0 w-12 h-12 flex items-center justify-center hover:bg-wav-hover"><X weight="bold" className="w-4 h-4" /></button>
      </div>
      <div className={`shrink-0 flex gap-3 border-b border-wav-line-strong ${isMobile ? 'flex-col p-3' : 'items-center px-5 py-3'}`}>
        {searchBox}
        <div role="group" aria-label="What to browse" className="flex gap-1" style={{ '--ctl-h': isMobile ? '44px' : '36px' } as React.CSSProperties}>
          {VIEWS.map(v => (
            <button key={v.id} type="button" aria-pressed={!search && view === v.id} onClick={() => { setText(''); setView(v.id); }} className={choice(!search && view === v.id, `flex-1 ${isMobile ? '' : 'min-w-[88px]'}`).replace('text-[10px]', 'text-[13px]')}>{v.label}</button>
          ))}
        </div>
        {status}
        {!isMobile && (
          <div className="flex items-center gap-2 ml-auto text-[12px] text-wav-text-2">
            Moving previews
            <Switch on={!isStill} label="Moving previews" onChange={setIsMoving} />
          </div>
        )}
      </div>
      <div ref={listRef} className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${isMobile ? 'px-3' : 'px-5'}`} style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))' }}>
        {makeLook && <div className="pt-3 max-w-md">{makeLook}</div>}
        {grid}
      </div>
    </div>
  );
}
