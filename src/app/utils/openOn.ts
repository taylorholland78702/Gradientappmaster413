// Which part of a panel should be showing when it is next opened, for whatever sends you there (Find, "Every feature"). It is kept apart
// from the panels so that asking for one doesn't load it.
export type PresetsView = 'looks' | 'saved' | 'combine' | 'shows';
const wanted: { presets: PresetsView | null; audioMore: boolean } = { presets: null, audioMore: false };
export const openPresetsOn = (view: PresetsView): void => { wanted.presets = view; };
export const openAudioMore = (): void => { wanted.audioMore = true; };
export const wantedPresets = (): PresetsView | null => wanted.presets;
export const wantsAudioMore = (): boolean => wanted.audioMore;
export const arrived = (): void => { wanted.presets = null; wanted.audioMore = false; };
