import type { DrawCtx } from '../canvasDrawTypes';

// The gradient draw context for the frame being drawn, kept here so Tile Wall (an effect, which does not get the gradient's own
// context) can redraw the gradient once per tile.
let latest: DrawCtx | null = null;
export const setTileWallSource = (ctx: DrawCtx): void => { latest = ctx; };
export const getTileWallSource = (): DrawCtx | null => latest;
