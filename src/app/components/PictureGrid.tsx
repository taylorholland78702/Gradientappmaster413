import { PictureTile, sheetOf, type PictureSheets } from './PicturePicker';

/** Every item as a picture, three across under its group's name: desktop's way of choosing a gradient or an effect. */
export function PictureGrid({ label, groups, sheet, labelOf, active, onPick, blockedReason, badgeOf, iconOf }: {
  label: string;
  groups: { id: string; label: string; items: string[] }[];
  sheet: PictureSheets;
  labelOf: (id: string) => string;
  active: string[];
  onPick: (id: string) => void;
  blockedReason?: (id: string) => string | undefined;
  badgeOf?: (id: string) => { text: string; title: string } | undefined;
  iconOf?: (id: string) => React.ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="w-full px-1.5 pb-2">
      {groups.map(g => (
        <section key={g.id} aria-label={g.label} data-picture-group={g.id}>
          <h3 className="pt-2.5 pb-1 text-[11px] text-white font-semibold">{g.label} <span className="font-normal text-wav-text-2">{g.items.length}</span></h3>
          <div className="grid grid-cols-3 gap-1.5">
            {g.items.map(id => (
              <PictureTile
                key={id} id={id} label={labelOf(id)} sheet={sheetOf(sheet, id)} isOn={active.includes(id)} onPick={() => onPick(id)}
                blocked={blockedReason?.(id)} badge={badgeOf?.(id)} icon={iconOf?.(id)} className="min-w-0 enabled:hover:opacity-80"
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
