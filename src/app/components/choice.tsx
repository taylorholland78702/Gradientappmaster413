import type { ReactNode } from 'react';

// Single-choice buttons. Two looks only: chips (this file) for up to about six options, and the
// hairline grid for long lists (Gradients, Effects). Both share .wav-choice for height, so the whole
// app has one control height (24px desktop, 44px mobile; see index.css).
//
// Chips are square, 10px text and a faint resting fill. What is selected is lit and underlined in white (.wav-on in index.css), the
// same mark in every list, tab row and chip row. Solid white is kept for the one button that finishes something.

/** Class string for one chip. `layout` carries only placement (flex-1, shrink-0, min-w-0, ...). */
export const choice = (active: boolean, layout = '') =>
  `wav-choice px-1.5 text-[10px] transition-all ${layout} ${active ? 'wav-on' : 'bg-wav-field text-wav-text-2 hover:bg-wav-hover hover:text-white'}`.replace(/\s+/g, ' ').trim();

export interface ChoiceOption<T extends string | number> {
  id: T;
  label: ReactNode;
  title?: string;
  disabled?: boolean;
}

/** A row of chips where exactly one option is selected. */
export function ChoiceChips<T extends string | number>({ options, value, onChange, ariaLabel, disabled, grow = true }: {
  options: ChoiceOption<T>[];
  value: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  disabled?: boolean;
  /** Chips share the row (default). Turn off for chips that keep their own width. */
  grow?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={ariaLabel}>
      {options.map(o => (
        <button
          key={String(o.id)}
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          title={o.title}
          disabled={disabled || o.disabled}
          className={`${choice(value === o.id, `${grow ? 'flex-auto' : ''} whitespace-nowrap`)} disabled:opacity-50`}
        >{o.label}</button>
      ))}
    </div>
  );
}

/** How many columns a row of n tabs gets: one line for up to three, a 2x2 for four, two rows of three for six. */
export const tabColumns = (n: number): number => (n === 4 ? 2 : Math.max(1, Math.min(3, n)));

export interface TabOption<T extends string | number> {
  id: T;
  label: ReactNode;
  title?: string;
  /** Accessible name when the label is only a symbol. */
  aria?: string;
}

/**
 * The one look for every row of tabs and one-click looks in the app: equal-width buttons in a grid, rows of three (a 2x2
 * for four), at the same height as a chip. `value` null means nothing is selected, which is how a row of one-click looks works.
 */
export function TabGrid<T extends string | number>({ options, value, onChange, ariaLabel, oneRow }: {
  options: TabOption<T>[];
  /** Short names that fit side by side even in the narrow panel. */
  oneRow?: boolean;
  value: T | null;
  onChange: (id: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      className="grid flex-1 min-w-0 gap-1"
      style={{ gridTemplateColumns: `repeat(${oneRow ? options.length : tabColumns(options.length)}, minmax(0, 1fr))` }}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map(o => (
        <button
          key={String(o.id)}
          onClick={() => onChange(o.id)}
          aria-pressed={value === null ? undefined : value === o.id}
          aria-label={o.aria}
          title={o.title}
          className={choice(value !== null && value === o.id, `min-w-0 truncate ${oneRow ? '!px-0' : ''}`)}
        >{o.label}</button>
      ))}
    </div>
  );
}
