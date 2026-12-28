import gradientPictures from '../../assets/gradient-pictures.webp';
import effectPictures from '../../assets/effect-pictures.webp';
import type { PictureSheet } from '../components/PicturePicker';
import { PICTURE_COLUMNS, PICTURE_ORDER } from './effectGroups';
import { GRADIENT_PICTURE_COLUMNS, GRADIENT_PICTURE_ORDER } from './gradientGroups';

export const GRADIENT_SHEET: PictureSheet = { url: gradientPictures, columns: GRADIENT_PICTURE_COLUMNS, order: GRADIENT_PICTURE_ORDER };
export const EFFECT_SHEET: PictureSheet = { url: effectPictures, columns: PICTURE_COLUMNS, order: PICTURE_ORDER };
