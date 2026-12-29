import { Shuffle } from '@phosphor-icons/react';

/** The panels that can be shuffled by themselves. */
export type ShuffleOne = Record<'gradients' | 'color' | 'effects' | 'audio', () => void>;
const WHAT: Record<keyof ShuffleOne, { label: string; title: string }> = {
  gradients: { label: 'Shuffle Gradient', title: 'A new gradient, its settings and its speed. Colors, effects and sound stay (Shift+G)' },
  color: { label: 'Shuffle Colors', title: 'New colors, how many and how they are spaced. Everything else stays (Shift+C)' },
  effects: { label: 'Shuffle Effects', title: 'New effects. The gradient, colors and sound stay (Shift+F)' },
  audio: { label: 'Shuffle Audio', title: 'What moves, how strongly, and what happens on the beat. The picture stays (Shift+A)' },
};
export const canShuffleOne = (tab: string | null): tab is keyof ShuffleOne => !!tab && tab in WHAT;

/** The Shuffle in a panel's title: it changes that panel's settings and nothing else. */
export function ShuffleOneButton({ what, shuffleOne, className }: { what: keyof ShuffleOne; shuffleOne: ShuffleOne; className: string }) {
  const { label, title } = WHAT[what];
  return (
    <button
      type="button" onClick={() => shuffleOne[what]()} aria-label={label} title={`${label}: ${title}`}
      className={`h-full flex items-center justify-center text-white hover:bg-wav-hover ${className}`}
    ><Shuffle className="w-4 h-4" /></button>
  );
}
