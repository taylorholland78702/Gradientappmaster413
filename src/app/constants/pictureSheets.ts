import gradientPictures from '../../assets/gradient-pictures.webp';
import effectPictures from '../../assets/effect-pictures.webp';
import type { PictureSheet } from '../components/PicturePicker';
import { PICTURE_COLUMNS, PICTURE_ORDER } from './effectGroups';
import { familyOf } from './gradientEffects';
import { GRADIENT_PICTURE_COLUMNS, GRADIENT_PICTURE_ORDER } from './gradientGroups';
import { MODE_PICTURE_COLUMNS, MODE_PICTURE_ORDER } from './modePictures';

export const GRADIENT_SHEET: PictureSheet = { url: gradientPictures, columns: GRADIENT_PICTURE_COLUMNS, order: GRADIENT_PICTURE_ORDER };
export const EFFECT_SHEET: PictureSheet = { url: effectPictures, columns: PICTURE_COLUMNS, order: PICTURE_ORDER };

const MODE_FILES = import.meta.glob('../../assets/mode-pictures/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const modeSheet = (family: string): PictureSheet => ({ url: MODE_FILES[`../../assets/mode-pictures/${family}.webp`], columns: MODE_PICTURE_COLUMNS, order: MODE_PICTURE_ORDER[family] ?? [] });

/** Where any gradient's own picture is: its family's sheet, or the one for gradients that are in no family. */
export function gradientPicture(type: string): { sheet: PictureSheet; id: string } {
  const family = familyOf(type as never);
  return family ? { sheet: modeSheet(family.id), id: type } : { sheet: GRADIENT_SHEET, id: type };
}
