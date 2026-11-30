import type { EffectCtx } from '../canvasDrawTypes';
import { applyGlitchBlocks } from './applyGlitchBlocks';
import { applyRowSmear } from './applyRowSmear';
import { applyScanTear, applySliceTear } from './applyScanTear';

// Glitch is four digital-tearing effects in one: Blocks (rectangles that jump sideways with a colour split), Rows
// (rows of held pixels dragged into streaks), Tear (thin strips thrown sideways, the damage building over a cycle) and Slice
// (the same, with vertical strips thrown up and down).
// Each keeps its own settings, so switching mode switches which are used.
export function applyGlitch(P: EffectCtx): void {
  if (P.glitchMode === 'rows') applyRowSmear(P);
  else if (P.glitchMode === 'tear') applyScanTear(P);
  else if (P.glitchMode === 'slice') applySliceTear(P);
  else applyGlitchBlocks(P);
}
