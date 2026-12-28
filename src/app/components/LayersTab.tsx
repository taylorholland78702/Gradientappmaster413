import React, { useEffect, useRef, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react';
import { GRADIENT_FAMILIES, type ColorRGB, type GradientType } from '../constants/gradientEffects';
import { GRADIENT_LOOKS } from '../constants/gradientLooks';
import { GRADIENT_PICTURE_ORDER } from '../constants/gradientGroups';
import { STYLE_SHAPE_CONTROLS, SHAPE_MAX, SHAPE_MIN } from '../constants/styleShapeControls';
import {
  LOGO_FILLS, LOGO_SIZE, MAX_LINES, MAX_WORDS, SCENE_MIXES, SCENE_SCALE, WORD_FILLS, WORD_FONTS, WORD_REVEALS, WORD_SIZE,
  MODEL_GRADIENTS, canBeScene, isSceneInside, newLogo, newScene, newWords, restingShapes, trimWords, type Layers, type LogoLayer, type SceneLayer, type WordsLayer,
} from '../utils/layers';
import { wordFamily } from '../utils/layerFonts';
import { addLogo } from '../utils/logoFile';
import { GRADIENT_SHEET } from '../constants/pictureSheets';
import { notify } from '../utils/notify';
import { ChoiceChips, choice } from './choice';
import { LooksMenu } from './LooksMenu';
import { ModelRows } from './ModelRows';
import { PictureTile } from './PicturePicker';
import { PointPad } from './PointPad';
import { SliderRow } from './SliderRow';
import { Switch } from './Switch';

export interface LayersTabProps {
  layers: Layers;
  setLayers: (next: Layers | ((now: Layers) => Layers)) => void;
  /** Makes what is on screen now a step that Undo comes back to. */
  saveCurrentState: () => void;
  gradientType: GradientType;
  gradientColors: ColorRGB[];
  getGradientDisplayName: (type: GradientType) => string;
}

/** The gradients that can be a second scene, by the entry they have in the Gradients list, with the modes that can. */
const SCENE_ENTRIES = GRADIENT_PICTURE_ORDER.map(id => ({
  id,
  modes: (GRADIENT_FAMILIES.find(f => f.id === id)?.members ?? [{ type: id as GradientType, label: '' }]).filter(m => canBeScene(m.type)),
})).filter(e => e.modes.length > 0);
// The 3D scenes on black are what a second scene is best at, so they come first.
const FIRST = ['liquidmetal', 'crystals', 'fractals', 'clouds'];
const ENTRIES = [...FIRST.flatMap(id => SCENE_ENTRIES.filter(e => e.id === id)), ...SCENE_ENTRIES.filter(e => !FIRST.includes(e.id))];

/** One part of the panel: its name, whether it is on, and what it has when it is. */
function Part({ name, note, on, onToggle, children }: { name: string; note: string; on: boolean; onToggle: (next: boolean) => void; children: React.ReactNode }) {
  return (
    <section aria-label={name} className="w-full px-1.5 pt-2 pb-1 flex flex-col gap-2 border-t border-wav-line first:border-0">
      <div className="flex items-center justify-between gap-2 min-h-6">
        <div className="min-w-0">
          <h3 className="text-[12px] leading-[18px] text-white font-semibold">{name}</h3>
          {!on && <span className="block text-[10px] text-wav-text-2">{note}</span>}
        </div>
        <Switch on={on} onChange={onToggle} label={name} />
      </div>
      {on && children}
    </section>
  );
}
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1"><span className="text-[10px] text-wav-text-2">{label}</span>{children}</div>
);

/** What the words and the logo have in common: how large, how clear, where, and how they meet the sound and the effects. */
function Placing<T extends WordsLayer | LogoLayer>({ value, size, name, change }: { value: T; size: { min: number; max: number }; name: string; change: (part: Partial<WordsLayer & LogoLayer>) => void }) {
  return (
    <>
      <SliderRow label="Size:" value={value.size} onChange={v => change({ size: v })} min={size.min} max={size.max} step={0.005} rest={name === 'Logo' ? 0.3 : 0.12} />
      <SliderRow label="Opacity:" value={value.opacity} onChange={v => change({ opacity: v })} min={0} max={1} step={0.01} rest={1} />
      <SliderRow label="Glow:" value={value.glow} onChange={v => change({ glow: v })} min={0} max={1} step={0.01} rest={0} />
      <SliderRow label="Pulse:" title="How far it grows with the bass. Needs sound" value={value.pulse} onChange={v => change({ pulse: v })} min={0} max={1} step={0.01} rest={0} />
      <Row label="Position"><PointPad label={`${name} position`} x={value.x} y={value.y} onChange={(x, y) => change({ x, y })} height={84} /></Row>
      <div className="flex items-center justify-between gap-2 text-[10px] text-wav-text-2">
        <span>Effects change it too</span>
        <Switch on={value.under} onChange={v => change({ under: v })} label={`Effects change the ${name.toLowerCase()} too`} title="Off: it stays crisp on top of the effects" />
      </div>
    </>
  );
}

function SceneSettings({ scene, inside, change, p }: { scene: SceneLayer; inside: boolean; change: (part: Partial<SceneLayer>) => void; p: LayersTabProps }) {
  const type = scene.type as GradientType;
  const entry = ENTRIES.find(e => e.modes.some(m => m.type === type));
  const pick = (next: string) => { if (next !== type) { p.saveCurrentState(); change({ type: next, shapes: restingShapes(next) }); } };
  const rowRef = useRef<HTMLDivElement>(null);
  // The picture of what is on comes into view when the panel opens.
  useEffect(() => {
    const row = rowRef.current, tile = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && tile) row.scrollLeft = tile.offsetLeft - row.offsetLeft - 8;
  }, []);
  return (
    <>
      <div ref={rowRef} data-drag-row role="group" aria-label="Second scene" className="flex gap-1.5 overflow-x-auto pb-1 -mx-0.5 px-0.5">
        {ENTRIES.map(e => (
          <PictureTile
            key={e.id} id={e.id} sheet={GRADIENT_SHEET} className="w-[76px] shrink-0" isOn={e === entry} onPick={() => { if (e !== entry) pick(e.modes[0].type); }}
            label={GRADIENT_FAMILIES.find(f => f.id === e.id)?.label ?? p.getGradientDisplayName(e.id as GradientType)}
          />
        ))}
      </div>
      {entry && entry.modes.length > 1 && (
        <ChoiceChips ariaLabel="Mode of the second scene" options={entry.modes.map(m => ({ id: m.type as string, label: m.label }))} value={scene.type} onChange={pick} />
      )}
      {MODEL_GRADIENTS.includes(type) && <ModelRows layers={p.layers} setLayers={p.setLayers} saveCurrentState={p.saveCurrentState} />}
      {inside
        ? <p className="text-[10px] text-wav-text-2">It plays inside the text or logo that is filled with Scene. Give those another fill to see it everywhere.</p>
        : <>
          <Row label="Mix"><ChoiceChips ariaLabel="How the second scene mixes" options={SCENE_MIXES.map(m => ({ ...m }))} value={scene.mix} onChange={mix => { p.saveCurrentState(); change({ mix }); }} /></Row>
          <SliderRow label="Amount:" value={scene.amount} onChange={v => change({ amount: v })} min={0} max={1} step={0.01} rest={1} />
        </>}
      <SliderRow label="Scale:" value={scene.scale} onChange={v => change({ scale: v })} min={SCENE_SCALE.min} max={SCENE_SCALE.max} step={0.01} rest={1} />
      {(STYLE_SHAPE_CONTROLS[type] ?? []).map((c, i) => (
        <SliderRow
          key={`${type}${c.label}`} label={`${c.label}:`} title={c.hint} value={scene.shapes[i] ?? 1} min={c.min ?? SHAPE_MIN} max={c.max ?? SHAPE_MAX} step={c.step ?? 0.05} rest={c.initial ?? 1}
          onChange={v => change({ shapes: scene.shapes.map((old, k) => (k === i ? v : old)) })}
        />
      ))}
      <Row label="Colors">
        <ChoiceChips
          ariaLabel="Colors of the second scene" options={[{ id: 'same', label: 'Same as background' }, { id: 'own', label: 'Its own' }]} value={scene.colors ? 'own' : 'same'}
          onChange={v => { p.saveCurrentState(); change({ colors: v === 'same' ? null : scene.colors ?? firstLook(type) ?? p.gradientColors }); }}
        />
        {scene.colors && (
          <LooksMenu
            gradientName={p.getGradientDisplayName(type)} looks={GRADIENT_LOOKS[type] ?? []} gradientColors={scene.colors}
            onLook={look => { p.saveCurrentState(); change({ colors: look.colors.map(toRgb) }); }}
            onPalette={palette => { p.saveCurrentState(); change({ colors: palette.colors.map(toRgb) }); }}
          />
        )}
      </Row>
    </>
  );
}
const toRgb = (hex: string): ColorRGB => ({ r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16) });
const firstLook = (type: GradientType): ColorRGB[] | null => GRADIENT_LOOKS[type]?.[0]?.colors.map(toRgb) ?? null;

function FontChips({ value, onChange }: { value: WordsLayer['font']; onChange: (id: WordsLayer['font']) => void }) {
  return (
    <div role="group" aria-label="Font" className="grid grid-cols-3 gap-1">
      {WORD_FONTS.map(f => (
        <button key={f.id} type="button" onClick={() => onChange(f.id)} aria-pressed={value === f.id} className={choice(value === f.id, 'min-w-0 truncate')} style={{ fontFamily: wordFamily(f.id), fontWeight: 400 }}>{f.label}</button>
      ))}
    </div>
  );
}

/** Layers: a second scene over the background, a few words, and a logo. */
export const LayersTab: React.FC<LayersTabProps> = (p) => {
  const { layers, setLayers, saveCurrentState } = p;
  const fileRef = useRef<HTMLInputElement>(null);
  const [isReading, setIsReading] = useState(false);
  const change = <K extends keyof Layers>(key: K) => (part: Partial<NonNullable<Layers[K]>>) =>
    setLayers(now => (now[key] ? { ...now, [key]: { ...now[key], ...part } } : now));
  const put = <K extends keyof Layers>(key: K, value: Layers[K]) => {
    saveCurrentState();
    setLayers(now => { const next = { ...now }; if (value) next[key] = value; else delete next[key]; return next; });
  };
  const toWords = change('words'), toLogo = change('logo');
  // Filling something with the scene brings a scene along when there is none.
  const fill = (key: 'words' | 'logo', id: string) => {
    saveCurrentState();
    setLayers(now => (now[key] ? { ...now, ...(id === 'scene' && !now.scene ? { scene: newScene(p.gradientType) } : {}), [key]: { ...now[key], fill: id } } : now));
  };
  const readLogo = async (file: File | undefined) => {
    if (!file) return;
    setIsReading(true);
    const ref = await addLogo(file);
    setIsReading(false);
    if (!ref) { notify(`"${file.name}" can't be read as a picture. Use an SVG, PNG, JPG or WebP file.`); return; }
    saveCurrentState();
    setLayers(now => ({ ...now, logo: now.logo ? { ...now.logo, file: ref } : newLogo(ref) }));
  };
  const chooseLogo = () => fileRef.current?.click();
  return (
    <div className="w-full flex flex-col">
      <input ref={fileRef} type="file" accept="image/svg+xml,image/png,image/webp,image/jpeg,.svg" aria-label="Logo file" className="hidden" onChange={e => { void readLogo(e.target.files?.[0]); e.target.value = ''; }} />
      <Part name="Second scene" note="Another gradient over this one" on={!!layers.scene} onToggle={on => put('scene', on ? newScene(p.gradientType) : undefined)}>
        {layers.scene && <SceneSettings scene={layers.scene} inside={isSceneInside(layers)} change={change('scene')} p={p} />}
      </Part>
      <Part name="Text" note="A name, a title, a caption" on={!!layers.words} onToggle={on => put('words', on ? newWords() : undefined)}>
        {layers.words && (<>
          <textarea
            value={layers.words.text} onChange={e => toWords({ text: trimWords(e.target.value) })} onFocus={e => { saveCurrentState(); if (e.target.value === 'Your text') e.target.select(); }}
            rows={Math.min(MAX_LINES, Math.max(2, layers.words.text.split('\n').length))} maxLength={MAX_WORDS} aria-label="Text" placeholder="Your text"
            className="w-full resize-none bg-wav-field border border-wav-line px-2 py-1.5 text-[12px] text-white placeholder:text-wav-text-3 focus:outline-none focus-visible:border-white"
          />
          <FontChips value={layers.words.font} onChange={font => { saveCurrentState(); toWords({ font }); }} />
          <Row label="Fill"><ChoiceChips ariaLabel="Text fill" options={WORD_FILLS.map(f => ({ ...f, title: f.id === 'scene' ? 'The second scene plays inside the letters' : undefined }))} value={layers.words.fill} onChange={id => fill('words', id)} /></Row>
          <ChoiceChips ariaLabel="Letters" options={[{ id: 'solid', label: 'Solid' }, { id: 'outline', label: 'Outline' }]} value={layers.words.outline ? 'outline' : 'solid'} onChange={v => { saveCurrentState(); toWords({ outline: v === 'outline' }); }} />
          <Row label="Motion"><ChoiceChips ariaLabel="How the text comes in" options={WORD_REVEALS.map(r => ({ ...r }))} value={layers.words.reveal} onChange={reveal => { saveCurrentState(); toWords({ reveal }); }} /></Row>
          <SliderRow label="Spacing:" value={layers.words.spacing} onChange={v => toWords({ spacing: v })} min={0} max={1} step={0.01} rest={0} />
          <Placing value={layers.words} size={WORD_SIZE} name="Text" change={toWords} />
        </>)}
      </Part>
      <Part name="Logo" note="SVG, PNG, JPG or WebP" on={!!layers.logo} onToggle={on => { if (on) chooseLogo(); else put('logo', undefined); }}>
        {layers.logo && (<>
          <button type="button" onClick={chooseLogo} disabled={isReading} className="w-full flex items-center gap-2 px-2 py-1.5 bg-wav-field border border-wav-line text-[10px] text-white hover:bg-wav-hover">
            <UploadSimple className="w-3.5 h-3.5 shrink-0" /><span className="min-w-0 truncate flex-1 text-left">{layers.logo.file.name}</span><span className="text-wav-text-2">Change</span>
          </button>
          <Row label="Fill"><ChoiceChips ariaLabel="Logo fill" options={LOGO_FILLS.map(f => ({ ...f, title: f.id === 'scene' ? 'The second scene plays inside the logo' : f.id === 'original' ? undefined : 'Needs a logo with a see-through background' }))} value={layers.logo.fill} onChange={id => fill('logo', id)} /></Row>
          <Placing value={layers.logo} size={LOGO_SIZE} name="Logo" change={toLogo} />
          <p className="text-[10px] text-wav-text-2">The logo stays on this device. Links to this look leave it out.</p>
        </>)}
      </Part>
    </div>
  );
};
