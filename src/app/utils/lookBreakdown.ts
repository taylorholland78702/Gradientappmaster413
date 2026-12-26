/**
 * "Step by step": shows how a look is made, starting from the gradient alone and adding one effect at a time. Nothing in the look
 * changes; the drawing reads from here how much of each effect to show.
 */
export const breakdownLive: { on: boolean; weights: Record<string, number>; /** Drawn on the picture; '' draws nothing. */ label: string; labelAlpha: number } = { on: false, weights: {}, label: '', labelAlpha: 1 };
export const breakdownWeight = (effect: string): number => (breakdownLive.on ? breakdownLive.weights[effect] ?? 1 : 1);

/** One trip through the look. Both are lengths a looping video can have. */
export const BREAKDOWN_SECONDS = [5, 10] as const;
export type BreakdownSeconds = (typeof BREAKDOWN_SECONDS)[number];

/** The part of a step that is spent fading. */
const FADE = 0.35;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/**
 * Where a repeating trip is at `phase` (0 to 1). Step 0 is the gradient alone, step n has the first n effects. The finished look is held
 * for two steps, then every effect fades out together, so the end meets the start and a recording repeats without a jump.
 */
export function breakdownAt(phase: number, count: number): { step: number; weights: number[]; labelAlpha: number } {
  const units = count + 2, u = (((phase % 1) + 1) % 1) * units;
  const out = 1 - smooth((u - (units - FADE)) / FADE);
  const step = Math.min(count, Math.floor(u));
  const since = u - step;
  return {
    step,
    weights: Array.from({ length: count }, (_, i) => smooth((u - (i + 1)) / FADE) * out),
    labelAlpha: smooth(since / FADE) * (step < count ? 1 - smooth((since - (1 - FADE / 2)) / (FADE / 2)) : out),
  };
}

/** Moves `from` toward the held step's amounts, `dt` seconds later. */
export const easeToStep = (from: readonly number[], step: number, count: number, dt: number): number[] =>
  Array.from({ length: count }, (_, i) => { const w = from[i] ?? 0, to = i < step ? 1 : 0; return to > w ? Math.min(to, w + dt / 0.35) : Math.max(to, w - dt / 0.35); });

/** The step's name, in the middle near the top, where a square or tall crop keeps it. */
export function drawBreakdownLabel(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  if (!breakdownLive.on || !breakdownLive.label || breakdownLive.labelAlpha <= 0.01) return;
  const size = Math.max(13, Math.min(width, height) * 0.042);
  ctx.save();
  ctx.globalAlpha = breakdownLive.labelAlpha;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';
  ctx.font = `600 ${size}px Inter, "Helvetica Neue", Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = size * 0.6;
  ctx.fillStyle = '#fff';
  ctx.fillText(breakdownLive.label, width / 2, height * 0.09, width * 0.8);
  ctx.restore();
}
