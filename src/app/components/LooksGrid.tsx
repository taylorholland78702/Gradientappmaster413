import lookPictures from '../../assets/look-pictures.webp';
import { LOOK_PICTURE_COLUMNS, LOOK_PICTURE_ORDER, READY_LOOKS, readyLookOnScreen } from '../constants/readyLooks';
import type { BuiltInPreset } from '../constants/ratPackPresets';
import { PICTURE_GRID, PictureTile, type PictureSheet } from './PicturePicker';

export const LOOKS_SHEET: PictureSheet = { url: lookPictures, columns: LOOK_PICTURE_COLUMNS, order: LOOK_PICTURE_ORDER };

/** Every look that ships with the app, by its picture. A tap loads it. */
export function LooksGrid({ current, onPick }: { current: unknown; onPick: (look: BuiltInPreset) => void }) {
  const on = readyLookOnScreen(current);
  return (
    <div className="px-1.5 pb-1">
      {READY_LOOKS.map(g => (
        <section key={g.label} aria-label={g.label}>
          <h3 className="pt-3 pb-2 text-[12px] font-bold text-white">{g.label} <span className="font-normal text-wav-text-2">{g.looks.length}</span></h3>
          <div className="grid gap-2" style={PICTURE_GRID}>
            {g.looks.map(l => <PictureTile key={l.id} id={l.id} label={l.name} sheet={LOOKS_SHEET} isOn={l.id === on} onPick={() => onPick(l)} className="min-w-0" />)}
          </div>
        </section>
      ))}
    </div>
  );
}
