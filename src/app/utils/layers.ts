import { STYLE_FIELD_GRADIENT_TYPES, type ColorRGB, type GradientType } from '../constants/gradientEffects';
import { STYLE_SHAPE_CONTROLS, SHAPE_MAX, SHAPE_MIN } from '../constants/styleShapeControls';
import { asClipRef, type ClipRef } from './clipStore';

// What can lie over the background: a second scene, a few words and a logo. They are part of the look, so presets, undo and links keep them.

export const SCENE_MIXES = [
  { id: 'light', label: 'Light', title: 'Adds its light to the background. Best for scenes on black' },
  { id: 'blend', label: 'Blend', title: 'Covers the background as far as Amount says' },
  { id: 'dark', label: 'Dark', title: 'Darkens the background with it' },
  { id: 'difference', label: 'Difference', title: 'Inverts the background where it is bright' },
] as const;
export type SceneMix = (typeof SCENE_MIXES)[number]['id'];
export const MIX_OPERATION: Record<SceneMix, GlobalCompositeOperation> = { light: 'screen', blend: 'source-over', dark: 'multiply', difference: 'difference' };

export const WORD_FONTS = [
  { id: 'grotesk', label: 'Grotesk' }, { id: 'poster', label: 'Poster' }, { id: 'serif', label: 'Serif' },
  { id: 'mono', label: 'Mono' }, { id: 'wide', label: 'Wide' }, { id: 'neon', label: 'Neon' },
] as const;
export type WordFont = (typeof WORD_FONTS)[number]['id'];

export const WORD_FILLS = [
  { id: 'white', label: 'White' }, { id: 'black', label: 'Black' }, { id: 'colors', label: 'Colors' }, { id: 'scene', label: 'Scene' },
] as const;
export const LOGO_FILLS = [
  { id: 'original', label: 'Original' }, { id: 'white', label: 'White' }, { id: 'colors', label: 'Colors' }, { id: 'scene', label: 'Scene' },
] as const;
export type WordFill = (typeof WORD_FILLS)[number]['id'];
export type LogoFill = (typeof LOGO_FILLS)[number]['id'];

/** How the words come in. They stay a moment, leave, and start over. */
export const WORD_REVEALS = [
  { id: 'none', label: 'Still' }, { id: 'type', label: 'Type' }, { id: 'fade', label: 'Fade' }, { id: 'rise', label: 'Rise' },
] as const;
export type WordReveal = (typeof WORD_REVEALS)[number]['id'];

export interface SceneLayer { type: string; mix: SceneMix; amount: number; scale: number; shapes: number[]; /** Its own palette, or null for the background's. */ colors: ColorRGB[] | null }
/** Where and how a title sits. x and y are its middle, 0 to 100; size is a share of the picture's width. */
interface Placed { size: number; opacity: number; x: number; y: number; glow: number; /** How far it grows with the bass. */ pulse: number; /** Drawn before the effects, so they act on it too. */ under: boolean }
export interface WordsLayer extends Placed { text: string; font: WordFont; fill: WordFill; outline: boolean; spacing: number; reveal: WordReveal }
export interface LogoLayer extends Placed { file: ClipRef; fill: LogoFill }
export const MODEL_MOTIONS = [
  { id: 'spin', label: 'Spin', title: 'Turns all the way around' }, { id: 'sway', label: 'Sway', title: 'Rocks from side to side, so the front stays in view' },
] as const;
export type ModelMotion = (typeof MODEL_MOTIONS)[number]['id'];
/** The model that 3D Model and Point Cloud show, as the background or as the second scene. Without a file they show the built-in knot. */
export interface ModelSetup { file?: ClipRef; /** Degrees, to stand the model up. */ turn: number; tip: number; motion: ModelMotion }
export const MODEL_GRADIENTS: readonly string[] = ['model3d', 'pointcloud'];
export const PLAIN_MODEL: ModelSetup = { turn: 0, tip: 0, motion: 'spin' };
export interface Layers { scene?: SceneLayer; words?: WordsLayer; logo?: LogoLayer; model?: ModelSetup }
export const NO_LAYERS: Layers = {};

export const MAX_WORDS = 80;
export const MAX_LINES = 4;
export const WORD_SIZE = { min: 0.02, max: 0.4 };
export const LOGO_SIZE = { min: 0.05, max: 1 };
export const SCENE_SCALE = { min: 0.3, max: 3 };

/** Any shader gradient can be the second scene. The older ones keep running state or have settings of their own, so they can't be drawn on the side. */
export const canBeScene = (type: string): boolean => (STYLE_FIELD_GRADIENT_TYPES as string[]).includes(type);
export const restingShapes = (type: string): number[] => [0, 1, 2].map(i => STYLE_SHAPE_CONTROLS[type as GradientType]?.[i]?.initial ?? 1);

export const newScene = (background: string): SceneLayer => {
  const type = background === 'metalblobs' ? 'crystalcluster' : 'metalblobs';
  return { type, mix: 'light', amount: 1, scale: 1, shapes: restingShapes(type), colors: null };
};
export const newWords = (): WordsLayer => ({ text: 'Your text', font: 'grotesk', fill: 'white', outline: false, spacing: 0, reveal: 'none', size: 0.12, opacity: 1, x: 50, y: 50, glow: 0, pulse: 0, under: false });
export const newLogo = (file: ClipRef): LogoLayer => ({ file, fill: 'original', size: 0.3, opacity: 1, x: 50, y: 50, glow: 0, pulse: 0, under: false });

/** The scene plays inside the words or the logo instead of over the whole picture as soon as one of them is filled with it. */
export const isSceneInside = (l: Layers): boolean => !!l.scene && ((!!l.words?.text.trim() && l.words.fill === 'scene') || l.logo?.fill === 'scene');
/** Whether anything has to be drawn between the background and the effects. */
export const hasLayersUnderEffects = (l: Layers): boolean => !!l.scene || !!l.words?.under || !!l.logo?.under;
export const isEmpty = (l: Layers): boolean => !l.scene && !l.words && !l.logo;

const num = (v: unknown, min: number, max: number, rest: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : rest);
const oneOf = <T extends string>(v: unknown, list: readonly { id: T }[], rest: T): T => list.find(o => o.id === v)?.id ?? rest;
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null);
const byte = (v: unknown) => Math.round(num(v, 0, 255, 0));

export const trimWords = (text: string): string => text.replace(/\r/g, '').split('\n').slice(0, MAX_LINES).join('\n').slice(0, MAX_WORDS);

function cleanPlaced(o: Record<string, unknown>, size: { min: number; max: number }, rest: Placed): Placed {
  return {
    size: num(o.size, size.min, size.max, rest.size), opacity: num(o.opacity, 0, 1, 1), x: num(o.x, 0, 100, 50), y: num(o.y, 0, 100, 50),
    glow: num(o.glow, 0, 1, 0), pulse: num(o.pulse, 0, 1, 0), under: o.under === true,
  };
}

/** Cleans layers that came from a link, a saved preset or a timeline. */
export function cleanLayers(raw: unknown): Layers {
  const src = obj(raw), out: Layers = {};
  if (!src) return out;
  const s = obj(src.scene);
  if (s && typeof s.type === 'string' && canBeScene(s.type)) {
    const controls = STYLE_SHAPE_CONTROLS[s.type as GradientType], given = Array.isArray(s.shapes) ? s.shapes : [];
    const colors = Array.isArray(s.colors) ? s.colors.map(obj).filter((c): c is Record<string, unknown> => !!c).slice(0, 24).map(c => ({ r: byte(c.r), g: byte(c.g), b: byte(c.b) })) : [];
    out.scene = {
      type: s.type, mix: oneOf(s.mix, SCENE_MIXES, 'light'), amount: num(s.amount, 0, 1, 1), scale: num(s.scale, SCENE_SCALE.min, SCENE_SCALE.max, 1),
      shapes: restingShapes(s.type).map((rest, i) => num(given[i], controls?.[i]?.min ?? SHAPE_MIN, controls?.[i]?.max ?? SHAPE_MAX, rest)),
      colors: colors.length >= 2 ? colors : null,
    };
  }
  const w = obj(src.words);
  if (w && typeof w.text === 'string') {
    out.words = { ...cleanPlaced(w, WORD_SIZE, newWords()), text: trimWords(w.text), font: oneOf(w.font, WORD_FONTS, 'grotesk'), fill: oneOf(w.fill, WORD_FILLS, 'white'), outline: w.outline === true, reveal: oneOf(w.reveal, WORD_REVEALS, 'none'), spacing: num(w.spacing, 0, 1, 0) };
  }
  const l = obj(src.logo), file = asClipRef(l?.file);
  if (l && file) out.logo = { ...cleanPlaced(l, LOGO_SIZE, newLogo(file)), file, fill: oneOf(l.fill, LOGO_FILLS, 'original') };
  const m = obj(src.model), shape = asClipRef(m?.file);
  if (m) out.model = { turn: num(m.turn, -180, 180, 0), tip: num(m.tip, -180, 180, 0), motion: oneOf(m.motion, MODEL_MOTIONS, 'spin'), ...(shape ? { file: shape } : {}) };
  return out;
}

/** The logo file a saved look keeps, so it can be thrown away with the look. */
export const logoFileOf = (data: unknown): ClipRef | undefined => asClipRef(obj(obj(obj(data)?.layers)?.logo)?.file);

/** The same for a model. */
export const modelFileOf = (data: unknown): ClipRef | undefined => asClipRef(obj(obj(obj(data)?.layers)?.model)?.file);

/** What a link can carry: a logo or a model is a file on this device, so it stays behind. */
export const shareableLayers = (raw: unknown): Layers | null => {
  const { scene, words, model } = cleanLayers(raw), own = model && !model.file ? model : undefined;
  return scene || words || own ? { ...(scene ? { scene } : {}), ...(words ? { words } : {}), ...(own ? { model: own } : {}) } : null;
};

/** The layers `t` of the way from one look to another. The same scene, words or logo moves across; a different one fades out and the next one in. */
export function mixLayers(a: Layers = NO_LAYERS, b: Layers = NO_LAYERS, t: number): Layers {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const near = t < 0.5 ? a : b, fade = Math.abs(1 - 2 * t), out: Layers = {};
  const lerp = <T extends object>(x: T, y: T, n: T): T => {
    const to = y as Record<string, unknown>;
    return Object.fromEntries(Object.entries(n).map(([k, v]) => {
      const from = (x as Record<string, unknown>)[k];
      return [k, typeof from === 'number' && typeof to[k] === 'number' ? from + ((to[k] as number) - from) * t : v];
    })) as T;
  };
  if (near.scene) out.scene = a.scene && b.scene && a.scene.type === b.scene.type && a.scene.mix === b.scene.mix
    ? { ...lerp(a.scene, b.scene, near.scene), shapes: a.scene.shapes.map((v, i) => v + ((b.scene?.shapes[i] ?? v) - v) * t) }
    : { ...near.scene, amount: near.scene.amount * fade };
  if (near.words) out.words = a.words && b.words && a.words.text === b.words.text && a.words.font === b.words.font
    ? lerp(a.words, b.words, near.words) : { ...near.words, opacity: near.words.opacity * fade };
  if (near.logo) out.logo = a.logo && b.logo && a.logo.file.id === b.logo.file.id
    ? lerp(a.logo, b.logo, near.logo) : { ...near.logo, opacity: near.logo.opacity * fade };
  if (near.model) out.model = a.model && b.model && a.model.file?.id === b.model.file?.id ? lerp(a.model, b.model, near.model) : near.model;
  return out;
}
