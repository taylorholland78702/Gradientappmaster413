import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { NEW_REACTION, eqBand } from './eqReact';
import { percentToAmount } from './modSources';

/** How far a slider swings when it is first given something to follow, in percent of the slider. */
export const NEW_AMOUNT = 40;
export const newBinding = (param: string, band: string, amount: number): AudioBinding => ({ id: `${Date.now()}-${Math.random()}`, param, band, amount });
/** What the button beside a slider starts with: it jumps on each kick. */
export const firstReaction = (param: string): AudioBinding => newBinding(param, eqBand(NEW_REACTION), percentToAmount(param, NEW_AMOUNT));
