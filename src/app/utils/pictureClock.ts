// The one pause for the whole picture. While it is on, nothing that moves by itself moves: every clock below stands still, sound no longer
// steers the picture, and the master clock draws only what is changed by hand. Set by InteractiveGradient; the output window follows its controller.
let ownPause = false, controllerPause = false;
/** performance.now() at the moment it paused, or null while the picture moves. */
let heldAt: number | null = null;
/** Milliseconds spent paused so far, so motion carries on from where it stopped. */
let lost = 0;

const real = (): number => performance.now();
function update(): void {
  const paused = ownPause || controllerPause;
  if (paused === (heldAt !== null)) return;
  if (paused) heldAt = real();
  else { lost += real() - heldAt!; heldAt = null; }
}

export const isPicturePaused = (): boolean => heldAt !== null;
export function setPicturePaused(paused: boolean): void { ownPause = paused; update(); }

/** For everything that moves by itself: milliseconds that stand still while paused and carry on without a jump. */
export const pictureNow = (): number => (heldAt ?? real()) - lost;
/** For what follows the beat: real milliseconds, held while paused, and back in time with the music afterwards. */
export const beatNow = (): number => heldAt ?? real();
export const pausedMs = (): number => lost;

export interface PauseState { at: number | null; lost: number }
/** The pause as other windows can use it: each window counts from its own start, so the moment is given on the shared clock. */
export const pauseSend = (): PauseState => ({ at: heldAt === null ? null : performance.timeOrigin + heldAt, lost });
export function pauseReceive(s: PauseState): void {
  controllerPause = s.at !== null;
  update();
  if (s.at !== null) heldAt = s.at - performance.timeOrigin;
  lost = s.lost;
}
