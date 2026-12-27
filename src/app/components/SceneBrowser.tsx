import type React from 'react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Image, MagnifyingGlass, Pause, Play, Star, TextT, X } from '@phosphor-icons/react';
import type { EffectType } from '../constants/effectRegistry';
import { pickRandomEmojiSet } from '../constants/emojiPicker';
import type { GradientType } from '../constants/gradientEffects';
import { READY_LOOKS, readyLookOnScreen } from '../constants/readyLooks';
import type { BuiltInPreset } from '../constants/ratPackPresets';
import { SCENES, findScenes, groupScenes, type Scene, type SceneKind } from '../constants/scenes';
import { toggleFavorite, useFavorites } from '../utils/favorites';
import { afterEffectPress, chooseGradient, isOverBudget, type GradientSetters } from '../utils/pickScene';
import { Switch } from './Switch';
import { choice } from './choice';

// Each scene's moving picture: 2.5 seconds, looping. Fetched only when its tile comes near the screen.
const FILES = import.meta.glob('../../assets/loops/*.webp', { eager: true, query: '?url&no-inline', import: 'default' }) as Record<string, string>;
const loopOf = (key: string): string | undefined => FILES[`../../assets/loops/${key}.webp`];

type View = SceneKind | 'favorites';
const VIEWS: { id: View; label: string }[] = [
  { id: 'gradients', label: 'Gradients' }, { id: 'effects', label: 'Effects' }, { id: 'looks', label: 'Looks' }, { id: 'favorites', label: 'Favorites' },
];
const STILL_KEY = 'wavBrowseStill';
const startsStill = () => {
  try { const s = localStorage.getItem(STILL_KEY); if (s !== null) return s === '1'; } catch { /* storage blocked: go by the system setting */ }
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export interface SceneBrowserProps extends GradientSetters {
  isMobile: boolean;
  /** The rail's right edge: on a computer the browser fills everything beside it. */
  left: number;
  onClose: () => void;
  gradientType: GradientType;
  activeEffects: EffectType[];
  setActiveEffects: (v: EffectType[]) => void;
  isMultiFxMode: boolean;
  setEmojiChars: (v: string) => void;
  loadPreset: (look: BuiltInPreset) => void;
  getCurrentLook: () => unknown;
}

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

function SceneTile({ scene, isOn, isStarred, isStill, showGroup, blocked, onPick }: {
  scene: Scene; isOn: boolean; isStarred: boolean; isStill: boolean; showGroup: boolean; blocked: boolean; onPick: () => void;
}) {
  const src = loopOf(scene.key);
  return (
    <div className="wav-scene group relative min-w-0">
      <button
        type="button" onClick={onPick} aria-pressed={isOn} disabled={blocked}
        title={blocked ? 'Effect stack is at its performance budget: remove one to add another' : undefined}
        className={`block w-full text-left ${blocked ? 'opacity-30 cursor-not-allowed' : ''}`}
      >
        <span className="relative flex items-center justify-center w-full overflow-hidden bg-wav-field text-white" style={{ aspectRatio: '8 / 5' }}>
          {src ? <Loop key={String(isStill)} src={src} isStill={isStill} /> : scene.id === 'caption' ? <TextT className="w-7 h-7" /> : <Image className="w-7 h-7" />}
          <span className={`absolute inset-0 ${isOn ? 'border-[3px] border-white' : 'group-hover:border group-hover:border-white'}`} />
        </span>
        <span className={`flex items-baseline gap-2 min-w-0 py-1 text-[12px] leading-4 ${isOn ? 'px-1.5 wav-on' : 'text-white'}`}>
          <span className="truncate">{scene.name}</span>
          {showGroup && <span className="ml-auto shrink-0 text-[11px] font-normal text-wav-text-2">{scene.group}</span>}
        </span>
      </button>
      <button
        type="button" onClick={() => toggleFavorite(scene.key)} aria-pressed={isStarred}
        aria-label={isStarred ? `Remove ${scene.name} from favorites` : `Add ${scene.name} to favorites`}
        className={`wav-scene-star absolute top-0 right-0 flex items-center justify-center text-white ${isStarred ? 'is-on' : ''}`}
      ><Star weight={isStarred ? 'fill' : 'bold'} className="w-4 h-4" /></button>
    </div>
  );
}

/** Every gradient, effect and ready-made look in one place, by a picture that moves, with search and favorites. */
export default function SceneBrowser(p: SceneBrowserProps) {
  const { isMobile, left, onClose, gradientType, activeEffects, isMultiFxMode } = p;
  const [view, setView] = useState<View>('gradients');
  const [text, setText] = useState('');
  const [isStill, setIsStill] = useState(startsStill);
  const setIsMoving = (on: boolean) => { setIsStill(!on); try { localStorage.setItem(STILL_KEY, on ? '0' : '1'); } catch { /* not saved this time */ } };
  const favorites = useFavorites();
  const search = useDeferredValue(text.trim());
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const lookOn = useMemo(() => readyLookOnScreen(p.getCurrentLook()), [gradientType, activeEffects]);

  // A search looks through everything, whichever tab is showing.
  const sections = useMemo(() => {
    if (search) return [{ label: '', items: findScenes(search) }];
    if (view === 'favorites') return [{ label: '', items: favorites.flatMap(k => SCENES.find(s => s.key === k) ?? []) }];
    return groupScenes(SCENES.filter(s => s.kind === view));
  }, [search, view, favorites]);
  const count = sections.reduce((n, s) => n + s.items.length, 0);

  // A phone's keyboard would cover half the pictures, so there the search box waits to be tapped.
  useEffect(() => {
    const before = document.activeElement;
    (isMobile ? rootRef.current : searchRef.current)?.focus();
    return () => { if (before instanceof HTMLElement && before.isConnected) before.focus(); };
  }, []);
  useEffect(() => { listRef.current?.scrollTo({ top: 0 }); }, [search, view]);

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
    onClose();
  };

  return (
    <div
      ref={rootRef} role="dialog" aria-label="Browse" tabIndex={-1}
      className={`${isMobile ? 'wav-mobile ' : ''}fixed inset-y-0 right-0 z-[55] flex flex-col bg-wav-surface text-white outline-none`}
      style={{ left: isMobile ? 0 : left, paddingTop: 'env(safe-area-inset-top, 0px)' }}
      // The app's own keys (G, F, S...) must not act on the picture behind.
      onKeyDown={e => {
        const isTyping = e.target instanceof HTMLInputElement;
        if (e.key === 'Escape' && isTyping && text) { setText(''); e.stopPropagation(); return; }
        if (e.key === 'Escape' || (!isTyping && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === 'b')) { e.preventDefault(); onClose(); }
        if (!e.metaKey && !e.ctrlKey) e.stopPropagation();
      }}
    >
      <div className="relative shrink-0 flex items-center justify-center h-12 border-b border-wav-line-strong">
        {isMobile && (
          <button type="button" onClick={() => setIsMoving(isStill)} aria-label={isStill ? 'Move the previews' : 'Hold the previews still'} className="absolute left-0 top-0 w-12 h-12 flex items-center justify-center">
            {isStill ? <Play weight="bold" className="w-4 h-4" /> : <Pause weight="bold" className="w-4 h-4" />}
          </button>
        )}
        <h2 className="text-[17px] font-semibold">Browse</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-0 top-0 w-12 h-12 flex items-center justify-center hover:bg-wav-hover"><X weight="bold" className="w-4 h-4" /></button>
      </div>
      <div className={`shrink-0 flex gap-3 border-b border-wav-line-strong ${isMobile ? 'flex-col p-3' : 'items-center px-5 py-3'}`}>
        <label className={`flex items-center gap-2 px-3 bg-wav-field border border-wav-line focus-within:border-white ${isMobile ? 'h-11' : 'h-9 w-72'}`}>
          <MagnifyingGlass className="w-4 h-4 shrink-0 text-wav-text-2" />
          <input
            ref={searchRef} type="text" enterKeyHint="search" value={text} onChange={e => setText(e.target.value)} aria-label="Search scenes" placeholder={`Search ${SCENES.length} scenes`}
            className="flex-1 min-w-0 bg-transparent text-white outline-none placeholder:text-wav-text-2" style={{ fontSize: isMobile ? 16 : 13 }}
          />
          {text && <button type="button" onClick={() => { setText(''); searchRef.current?.focus(); }} aria-label="Clear search" className="w-7 h-7 -mr-2 flex items-center justify-center text-wav-text-2 hover:text-white"><X weight="bold" className="w-3.5 h-3.5" /></button>}
        </label>
        <div role="group" aria-label="What to browse" className="flex gap-1" style={{ '--ctl-h': isMobile ? '44px' : '36px' } as React.CSSProperties}>
          {VIEWS.map(v => (
            <button key={v.id} type="button" aria-pressed={!search && view === v.id} onClick={() => { setText(''); setView(v.id); }} className={choice(!search && view === v.id, `flex-1 ${isMobile ? '' : 'min-w-[88px]'}`).replace('text-[10px]', 'text-[13px]')}>{v.label}</button>
          ))}
        </div>
        <span className="sr-only" role="status">{count} {count === 1 ? 'scene' : 'scenes'}</span>
        {!isMobile && (
          <div className="flex items-center gap-2 ml-auto text-[12px] text-wav-text-2">
            Moving previews
            <Switch on={!isStill} label="Moving previews" onChange={setIsMoving} />
          </div>
        )}
      </div>
      <div ref={listRef} className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${isMobile ? 'px-3' : 'px-5'}`} style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))' }}>
        {count === 0 && <p className="py-10 text-center text-[13px] text-wav-text-2">{search ? `Nothing matches “${search}”.` : 'Press the star on any scene to keep it here.'}</p>}
        {count > 0 && sections.map(sec => (
          <section key={sec.label} aria-label={sec.label || (search ? 'Search results' : 'Favorites')}>
            {sec.label ? <h3 className="pt-5 pb-2 text-[13px] font-bold">{sec.label} <span className="font-normal text-wav-text-2">{sec.items.length}</span></h3> : <div className="h-4" />}
            <div className="grid gap-x-3 gap-y-2" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${isMobile ? 150 : 176}px, 1fr))` }}>
              {sec.items.map(s => (
                <SceneTile
                  key={s.key} scene={s} isOn={isOn(s)} isStarred={favorites.includes(s.key)} isStill={isStill} showGroup={!sec.label}
                  blocked={s.kind === 'effects' && isOverBudget(s.id as EffectType, activeEffects, isMultiFxMode)} onPick={() => pick(s)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
