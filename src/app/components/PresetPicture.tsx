import type { CSSProperties } from 'react';
import { colorsOf, usePictures } from '../utils/lookPictures';
import lookPictures from '../../assets/look-pictures.webp';
import { LOOK_PICTURE_COLUMNS, LOOK_PICTURE_ORDER } from '../constants/readyLooks';
import { pictureStyle, type PictureSheet } from './PicturePicker';

const LOOKS_SHEET: PictureSheet = { url: lookPictures, columns: LOOK_PICTURE_COLUMNS, order: LOOK_PICTURE_ORDER };

/** The small picture in front of a preset's name: the one taken when it was saved, the ready-made look's own, or its colors. */
export function PresetPicture({ id, data, className }: { id: string; data: unknown; className: string }) {
  const taken = usePictures().get(id);
  const style: CSSProperties | undefined = taken
    ? { backgroundImage: `url(${taken.url})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : pictureStyle(LOOKS_SHEET, id) ?? { background: colorsOf(data) };
  return <span aria-hidden="true" className={`block shrink-0 bg-wav-field ${className}`} style={{ aspectRatio: '8 / 5', ...style }} />;
}
