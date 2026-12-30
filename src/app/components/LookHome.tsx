import { useEffect, useMemo, useRef, useState } from 'react';
import { MagicWand, MagnifyingGlass, X } from '@phosphor-icons/react';
import { EFFECT_LABELS, type EffectType } from '../constants/effectRegistry';
import { pickRandomEmojiSet } from '../constants/emojiPicker';
import type { Feature } from '../constants/features';
import { FINISHES, FORMS } from '../constants/forms';
import type { GradientType } from '../constants/gradientEffects';
import type { LookRow } from '../constants/lookRows';
import { EFFECT_SHEET, gradientPicture } from '../constants/pictureSheets';
import type { DialId } from '../utils/dials';
import { dialControls } from '../utils/dials';
import { find, understand, type Asked, type Found } from '../utils/finder';
import { afterEffectPress, chooseGradient, isOverBudget, type GradientSetters } from '../utils/pickScene';
import { pointTo } from '../utils/pointTo';
import { LookRows, type LookSummary } from './LookRows';
import { MakeLook } from './MakeLook';
import { PictureTile, pictureStyle } from './PicturePicker';
import { PresetPicture } from './PresetPicture';
import type { ShuffleOne } from './ShuffleOneButton';
import { dialMemory, SimpleSliders, valuesOf, writeSetting, type LookSettings } from './SimpleSliders';

export interface LookHomeProps extends LookSummary, LookSettings, GradientSetters {
  gradientType: GradientType; activeEffects: EffectType[];
  setActiveEffects: (v: EffectType[]) => void;
  isMultiFxMode: boolean; setIsMultiFxMode: (v: boolean) => void;
  setEmojiChars: (v: string) => void;
  applyPalette: (p: { colors: string[] }) => void;
  loadPreset: (p: { id: string; name: string; data: unknown; builtin?: boolean }) => void;
}

const FRONT_FINISHES = FINISHES.filter(f => f.front);
const GRADIENTS = FORMS.reduce((n, f) => n + f.items.length, 0), EFFECTS = FINISHES.reduce((n, f) => n + f.items.length, 0);

function Heading({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-2 pt-3 pb-1.5"><h3 className="text-[11px] text-white font-semibold">{title}</h3><span className="flex items-center gap-3">{children}</span></div>;
}
const link = 'wav-hit relative text-[10px] text-wav-text-2 hover:text-white';

/** The picture in front of something that was found. */
function FoundPicture({ it }: { it: Found }) {
  if (it.kind === 'look') return <PresetPicture id={it.look.id} data={it.look.data} className="w-9" />;
  const g = it.kind === 'gradient' ? gradientPicture(it.id) : null;
  const style = g ? pictureStyle(g.sheet, g.id) : it.kind === 'effect' ? pictureStyle(EFFECT_SHEET, it.id) : it.kind === 'palette' ? { background: `linear-gradient(to right, ${it.colors.join(', ')})` } : undefined;
  return <span aria-hidden="true" className={`w-9 aspect-[8/5] shrink-0 ${style ? 'bg-wav-field' : ''}`} style={style} />;
}

/** Look: one line to find or say anything, the four parts of the look, twelve forms, twelve finishes and seven sliders. Everything else is
 *  one press behind one of them. */
export function LookHome({ look: p, shuffleOne, isMobile, onOpenRow, onOpenAll, onGo }: {
  look: LookHomeProps; shuffleOne: ShuffleOne; isMobile: boolean;
  onOpenRow: (row: LookRow) => void; onOpenAll: (row: 'gradients' | 'effects') => void; onGo: (feature: Feature) => void;
}) {
  const { gradientType, activeEffects, isMultiFxMode } = p;
  const [text, setText] = useState('');
  const [said, setSaid] = useState('');
  const seed = useRef(0);
  const asked = useMemo(() => understand(text, seed.current), [text]);
  const found = useMemo(() => find(text, [gradientType, ...activeEffects]), [text, gradientType, activeEffects]);

  const pickGradient = (id: GradientType) => { p.saveCurrentState(); chooseGradient(id, p); };
  const turnOn = (id: EffectType) => {
    if (activeEffects.includes(id) || isOverBudget(id, activeEffects, isMultiFxMode)) return;
    p.saveCurrentState();
    if (id === 'emoji') p.setEmojiChars(pickRandomEmojiSet(5));
    p.setActiveEffects(afterEffectPress(id, activeEffects, isMultiFxMode));
  };
  const pressForm = (f: typeof FORMS[number]) => { if (f.items.includes(gradientType)) onOpenAll('gradients'); else pickGradient(f.front); };
  const pressFinish = (f: typeof FINISHES[number]) => {
    const on = f.items.filter(id => activeEffects.includes(id));
    if (!on.length) { turnOn(f.front!); return; }
    p.saveCurrentState();
    p.setActiveEffects(activeEffects.filter(id => !on.includes(id)));
  };

  // The nudges wait until the form and finishes they are for are on: each slider moves what is on by then.
  const [nudges, setNudges] = useState<Partial<Record<DialId, number>> | null>(null);
  useEffect(() => {
    if (!nudges) return;
    setNudges(null);
    const controls = dialControls(gradientType, activeEffects, p);
    for (const [id, at] of Object.entries(nudges) as [DialId, number][]) {
      const values = dialMemory.move(id, at, controls[id], valuesOf(p, controls[id]));
      for (const key in values) writeSetting(p, key, values[key]);
    }
  }, [nudges]);
  const doIt = (a: Asked) => {
    p.saveCurrentState();
    if (a.form) chooseGradient(a.form, p);
    if (a.clear) p.setActiveEffects([]);
    else if (a.finishes.length) {
      // What was said is the whole finish: more than one of them needs Multi.
      const next = a.finishes.reduce<EffectType[]>((all, id) => (all.length && isOverBudget(id, all, true) ? all : [...all, id]), []);
      if (next.length > 1 && !isMultiFxMode) p.setIsMultiFxMode(true);
      p.setActiveEffects(next);
    }
    if (a.colors) p.applyPalette({ colors: a.colors });
    if (Object.keys(a.dials).length) setNudges(a.dials);
    seed.current += 1;
    setSaid(a.says.join(', '));
    setText('');
  };
  const pick = (it: Found) => {
    setText(''); setSaid('');
    if (it.kind === 'feature') { onGo(it.feature); return; }
    if (it.kind === 'look') { p.loadPreset(it.look); return; }
    if (it.kind === 'palette') { p.applyPalette({ colors: it.colors }); return; }
    if (it.kind === 'gradient') { if (it.id !== gradientType) pickGradient(it.id); if (it.control) { onOpenRow('gradients'); pointTo(it.control); } return; }
    turnOn(it.id);
    if (it.control) { onOpenRow('effects'); pointTo(it.control, it.id); }
  };
  const go = () => {
    if (found[0] && found[0].name.toLowerCase() === text.trim().toLowerCase()) pick(found[0]);
    else if (asked) doIt(asked);
    else if (found[0]) pick(found[0]);
  };
  const isLooking = text.trim().length > 1;
  const row = 'wav-tap w-full min-h-8 flex items-center gap-2 border-b border-wav-line text-left hover:bg-wav-hover';

  return (
    <div className="flex flex-col px-1.5 pb-3">
      <form role="search" onSubmit={e => { e.preventDefault(); go(); }} className="relative flex items-center mt-2 mb-2 border-b border-white">
        <MagnifyingGlass aria-hidden="true" className="absolute left-0 w-3.5 h-3.5 text-wav-text-2" />
        <input
          type="search" value={text} onChange={e => { setText(e.target.value); setSaid(''); }} onKeyDown={e => { if (e.key === 'Escape' && text) { e.stopPropagation(); setText(''); } }}
          placeholder="Find anything, or say it" aria-label="Find anything, or say what you want" enterKeyHint="go" autoComplete="off"
          className="wav-find flex-1 min-w-0 h-9 pl-5 text-[12px] text-white bg-transparent outline-none"
        />
        {text && <button type="button" onClick={() => setText('')} aria-label="Clear" className="wav-tap h-9 px-1.5 flex items-center justify-center text-wav-text-2 hover:text-white"><X weight="bold" className="w-3 h-3" /></button>}
        <button type="submit" disabled={!asked && !found.length} className="wav-tap h-9 px-1.5 text-[12px] font-bold text-white disabled:text-wav-text-3">Go</button>
      </form>
      {isLooking ? (
        <div role="group" aria-label="What was found" className="flex flex-col">
          {asked && (
            <button type="button" onClick={() => doIt(asked)} className={row}>
              <span aria-hidden="true" className="w-9 shrink-0 flex justify-center text-white"><MagicWand className="w-4 h-4" /></span>
              <span className="min-w-0 py-1"><span className="block text-[11px] leading-4 text-white font-semibold">Change this look</span><span className="block text-[10px] leading-3 text-wav-text-2">{asked.says.join(', ')}</span></span>
            </button>
          )}
          {found.map(it => (
            <button key={it.key} type="button" onClick={() => pick(it)} className={row}>
              <FoundPicture it={it} />
              <span className="min-w-0 py-1"><span className="block truncate text-[11px] leading-4 text-white">{it.name}</span><span className="block truncate text-[10px] leading-3 text-wav-text-2">{it.note}</span></span>
            </button>
          ))}
          {!asked && !found.length && <p role="status" className="py-2 text-[10px] text-wav-text-2">Nothing has that name.</p>}
          <div className="pt-2"><MakeLook text={text} isNothingFound={!found.length} isMobile={isMobile} loadLook={p.loadPreset} /></div>
        </div>
      ) : (<>
        {said && <p role="status" className="pb-2 text-[10px] text-wav-text-2">Done: {said}. Undo brings the old look back.</p>}
        <LookRows onOpen={onOpenRow} shuffleOne={shuffleOne} summary={p} />
        <section aria-label="Form">
          <Heading title="Form"><button type="button" onClick={() => onOpenAll('gradients')} className={link}>See all {GRADIENTS}</button></Heading>
          <div className="grid grid-cols-4 gap-1.5">
            {FORMS.map(f => {
              // While it is on, a form shows the gradient that is really there.
              const isOn = f.items.includes(gradientType), g = gradientPicture(isOn ? gradientType : f.front);
              return <PictureTile key={f.id} id={g.id} label={f.label} sheet={g.sheet} isOn={isOn} onPick={() => pressForm(f)} className="min-w-0 enabled:hover:opacity-80" />;
            })}
          </div>
        </section>
        <section aria-label="Finish">
          <Heading title="Finish">
            <button
              type="button" aria-pressed={isMultiFxMode} onClick={() => { p.setIsMultiFxMode(!isMultiFxMode); if (isMultiFxMode && activeEffects.length > 1) p.setActiveEffects([activeEffects[0]]); }}
              title="Stack more than one finish" className={`${link} ${isMultiFxMode ? 'wav-on px-1' : ''}`}
            >Multi</button>
            <button type="button" onClick={() => onOpenAll('effects')} className={link}>See all {EFFECTS}</button>
          </Heading>
          <div className="grid grid-cols-4 gap-1.5">
            {FRONT_FINISHES.map(f => {
              const on = f.items.filter(id => activeEffects.includes(id)), isOn = on.length > 0;
              return (
                <PictureTile
                  key={f.id} id={on[0] ?? f.front!} label={f.label} sheet={EFFECT_SHEET} isOn={isOn} onPick={() => pressFinish(f)} className="min-w-0 enabled:hover:opacity-80"
                  blocked={!isOn && isOverBudget(f.front!, activeEffects, isMultiFxMode) ? 'Too many effects at once: remove one to add this' : undefined}
                  badge={on.length > 1 ? { text: `${on.length}`, title: on.map(id => EFFECT_LABELS[id]).join(', ') } : undefined}
                />
              );
            })}
          </div>
        </section>
        <section aria-label="Simple sliders" className="mt-3 pt-2 border-t border-wav-line"><SimpleSliders settings={p} onOpen={tab => onGo({ label: '', place: tab as Feature['place'] })} /></section>
      </>)}
    </div>
  );
}
