// Backdrop for the particle-on-fading-trail gradients (Attractor, Particles). They used to sit on pure #000, which with
// thin points and short trails read as "nearly black". This paints a deep tint of the palette with a soft glow behind the
// middle instead, so the colour of the chosen palette shows even where no particle is.
interface RGB { r: number; g: number; b: number }

export function paintParticleBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number, colors: RGB[]): void {
  const c = colors.length ? colors : [{ r: 40, g: 40, b: 60 }];
  // The first stop is often near-black, so tint from the middle and upper stops.
  const lo = c[Math.floor(c.length * 0.4)], hi = c[Math.floor(c.length * 0.75)];
  const mix = (v: RGB, k: number) => `rgb(${Math.round(v.r * k)}, ${Math.round(v.g * k)}, ${Math.round(v.b * k)})`;
  ctx.fillStyle = mix(lo, 0.17);
  ctx.fillRect(0, 0, width, height);
  const g = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.6);
  g.addColorStop(0, mix(hi, 0.42));
  g.addColorStop(1, mix(hi, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}
