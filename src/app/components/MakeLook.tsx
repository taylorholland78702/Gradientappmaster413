import { useMemo, useState } from 'react';
import { MagicWand } from '@phosphor-icons/react';
import { lookFromPrompt } from '../utils/promptLook';

/** Under the search box: what was typed can also be made into a look. It is word matching on this device (utils/promptLook.ts), not
 *  an AI model, so once made it says what it understood. It is offered when it knows a word, or when nothing was found. */
export function MakeLook({ text, isNothingFound, isMobile, loadLook }: {
  text: string; isNothingFound: boolean; isMobile: boolean; loadLook: (look: { id: string; name: string; data: unknown; builtin: true }) => void;
}) {
  const [made, setMade] = useState<{ text: string; seed: number } | null>(null);
  const first = useMemo(() => lookFromPrompt(text, 0), [text]);
  if (!first || (first.matched === 0 && !isNothingFound)) return null;
  const isMade = made?.text === text;
  const make = () => {
    const seed = isMade ? made.seed + 1 : 0, r = lookFromPrompt(text, seed);
    if (!r) return;
    setMade({ text, seed });
    loadLook({ id: 'prompt-look', name: r.name, data: r.data, builtin: true });
  };
  const size = isMobile ? 'text-[12px]' : 'text-[10px]';
  return (
    <div className="flex flex-col gap-1">
      <button type="button" onClick={make} className={`w-full flex items-center gap-2 px-3 bg-wav-field border border-wav-line text-white text-left hover:bg-wav-hover ${size} ${isMobile ? 'min-h-[44px]' : 'min-h-7'}`}>
        <MagicWand className={isMobile ? 'w-4 h-4 shrink-0' : 'w-3 h-3 shrink-0'} />
        <span className="min-w-0 truncate">{isMade ? 'Make another from' : 'Make a look from'} <b>{text}</b></span>
      </button>
      {isMade && (
        <p role="status" className={`${size} text-wav-text-2`}>
          {first.matched === 0 ? 'None of these words are ones I know, so this is a guess. Try colors, moods and textures.' : `Understood: ${lookFromPrompt(text, made.seed)?.understood.join(', ')}.`}
        </p>
      )}
    </div>
  );
}
