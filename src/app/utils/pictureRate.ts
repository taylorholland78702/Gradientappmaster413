// How often the picture really gets redrawn. A take copies the canvas about 30 times a second, but if the machine cannot draw
// that fast the copies are repeats of the same picture, and the clip looks choppy however many frames it holds. The master
// clock counts every real draw here; the recorder and the Save popout read the count.
export const renderStats = { draws: 0 };

export const TARGET_PICTURE_FPS = 30;
export const SMOOTH_PICTURE_FPS = 24; // at or above this a 30 fps take looks smooth
export const IDLE_PICTURE_FPS = 0.5;  // below this nothing is animating, which is not a speed problem

export type PictureRate = 'idle' | 'choppy' | 'smooth';
export const assessPictureRate = (drawsPerSecond: number): PictureRate =>
  drawsPerSecond < IDLE_PICTURE_FPS ? 'idle' : drawsPerSecond < SMOOTH_PICTURE_FPS ? 'choppy' : 'smooth';

export const choppyAdvice = (drawsPerSecond: number): string =>
  `The picture was only redrawn about ${Math.round(drawsPerSecond)} times a second, so this clip will look choppy. ` +
  'Try closing other recorders and tabs, a narrower window, the Square shape, a lighter gradient or fewer effects, then record again.';
