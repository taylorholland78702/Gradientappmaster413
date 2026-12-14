import type { ColorRGB } from '../constants/gradientEffects';
import { rgbToHex } from './color';

// Design handoff: the look's palette as things a designer or developer can drop into other tools. The live picture is drawn by
// shaders that CSS, SVG and Lottie cannot reproduce, so these carry the colours and the overall shape (a sweep, a glow from
// the middle, or a ramp at an angle), not the exact pattern.
export type HandoffShape = 'linear' | 'radial' | 'conic';
export interface HandoffLook { colors: ColorRGB[]; stops: number[] | null; gradientType: string; angle: number }

const CONIC = new Set(['angle', 'windmill', 'prismspokes', 'lightrails', 'beadspokes', 'sawswirl', 'radial-burst', 'rays', 'vortex', 'fanfold', 'halfmoons']);
const RADIAL = new Set(['radial', 'eclipse', 'orb', 'breathingorb', 'orbfield', 'tunnel', 'corridor', 'wormhole', 'hextunnel', 'contentcorridor', 'contentdrum', 'globe', 'globedots', 'globewire', 'planet', 'bokeh', 'edge-glow', 'caustics']);
export const handoffShape = (gradientType: string): HandoffShape => (CONIC.has(gradientType) ? 'conic' : RADIAL.has(gradientType) ? 'radial' : 'linear');

const hex = (c: ColorRGB) => rgbToHex({ r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) });
export function stopPositions(look: HandoffLook): number[] {
  const n = look.colors.length;
  if (look.stops && look.stops.length === n) return look.stops;
  return look.colors.map((_, i) => (n === 1 ? 0 : i / (n - 1)));
}
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
const deg = (a: number) => ((Math.round(a) % 360) + 360) % 360;

// The gradient as one CSS value.
export function cssGradient(look: HandoffLook): string {
  const pos = stopPositions(look);
  const stops = look.colors.map((c, i) => `${hex(c)} ${pct(pos[i])}`).join(', ');
  const shape = handoffShape(look.gradientType);
  if (shape === 'conic') return `conic-gradient(from ${deg(look.angle)}deg at 50% 50%, ${stops})`;
  if (shape === 'radial') return `radial-gradient(circle at 50% 50%, ${stops})`;
  return `linear-gradient(${deg(look.angle)}deg, ${stops})`;
}

// A ready-to-paste block: the colours as custom properties, the gradient, and a slow drift that stops for people who ask for less motion.
export function cssBlock(look: HandoffLook): string {
  const vars = look.colors.map((c, i) => `  --wav-${i + 1}: ${hex(c)};`).join('\n');
  const pos = stopPositions(look);
  const stops = look.colors.map((c, i) => `var(--wav-${i + 1}) ${pct(pos[i])}`).join(', ');
  const shape = handoffShape(look.gradientType);
  const value = shape === 'conic' ? `conic-gradient(from ${deg(look.angle)}deg at 50% 50%, ${stops})` : shape === 'radial' ? `radial-gradient(circle at 50% 50%, ${stops})` : `linear-gradient(${deg(look.angle)}deg, ${stops})`;
  const drift = shape === 'linear'
    ? `  background-size: 200% 200%;\n  animation: wav-drift 18s ease-in-out infinite alternate;\n}\n@keyframes wav-drift {\n  from { background-position: 0% 50%; }\n  to { background-position: 100% 50%; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .wav-gradient { animation: none; }\n}`
    : `}`;
  return `:root {\n${vars}\n}\n.wav-gradient {\n  background: ${value};\n${drift}\n`;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// The palette's colour at position t (0 to 1), blended between its stops.
export function colourAt(look: HandoffLook, t: number): ColorRGB {
  const pos = stopPositions(look);
  const cs = look.colors;
  if (t <= pos[0]) return cs[0];
  for (let i = 1; i < cs.length; i++) {
    if (t <= pos[i]) { const k = pos[i] === pos[i - 1] ? 0 : (t - pos[i - 1]) / (pos[i] - pos[i - 1]); return { r: lerp(cs[i - 1].r, cs[i].r, k), g: lerp(cs[i - 1].g, cs[i].g, k), b: lerp(cs[i - 1].b, cs[i].b, k) }; }
  }
  return cs[cs.length - 1];
}

// An SVG file, 1920 x 1080. SVG has no sweep gradient, so a sweep is drawn as 90 thin wedges.
export function svgFile(look: HandoffLook, w = 1920, h = 1080): string {
  const pos = stopPositions(look);
  const stops = look.colors.map((c, i) => `<stop offset="${pct(pos[i])}" stop-color="${hex(c)}"/>`).join('');
  const shape = handoffShape(look.gradientType);
  const head = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
  if (shape === 'conic') {
    const n = 90, cx = w / 2, cy = h / 2, r = Math.hypot(w, h) / 2 + 2, start = (deg(look.angle) - 90) * Math.PI / 180;
    let wedges = '';
    for (let i = 0; i < n; i++) {
      const a0 = start + (i / n) * Math.PI * 2, a1 = start + ((i + 1.5) / n) * Math.PI * 2;
      const p = (a: number) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
      wedges += `<path d="M${cx} ${cy}L${p(a0)}L${p(a1)}Z" fill="${hex(colourAt(look, (i + 0.5) / n))}"/>`;
    }
    return `${head}<rect width="${w}" height="${h}" fill="${hex(look.colors[0])}"/>${wedges}</svg>`;
  }
  if (shape === 'radial') {
    return `${head}<defs><radialGradient id="g" cx="50%" cy="50%" r="71%">${stops}</radialGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`;
  }
  return `${head}<defs><linearGradient id="g" gradientUnits="objectBoundingBox" gradientTransform="rotate(${deg(look.angle) - 90} .5 .5)" x1="0" y1="0.5" x2="1" y2="0.5">${stops}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`;
}

// A Lottie animation (1920 x 1080, 4 seconds at 30 fps, looping): the gradient turns once all the way round. A sweep is drawn
// as a ramp, since Lottie has no sweep gradient.
export function lottieJson(look: HandoffLook, w = 1920, h = 1080): string {
  const pos = stopPositions(look);
  const flat: number[] = [];
  look.colors.forEach((c, i) => flat.push(Math.round(pos[i] * 1000) / 1000, Math.round(c.r) / 255, Math.round(c.g) / 255, Math.round(c.b) / 255));
  const shape = handoffShape(look.gradientType);
  const cx = w / 2, cy = h / 2, r = Math.hypot(w, h) / 2;
  const a0 = (deg(look.angle) - 90) * Math.PI / 180;
  const end = (k: number, sign: number): number[] => { const a = a0 + (k / 4) * Math.PI * 2; return [Math.round(cx + sign * Math.cos(a) * r), Math.round(cy + sign * Math.sin(a) * r)]; };
  const ease = { o: { x: 0, y: 0 }, i: { x: 1, y: 1 } };
  const track = (sign: number) => ({ a: 1, k: [0, 1, 2, 3, 4].map(k => ({ t: k * 30, s: end(k, sign), ...(k < 4 ? ease : {}) })) });
  const grad = shape === 'radial'
    ? { ty: 'gf', o: { a: 0, k: 100 }, r: 1, bm: 0, g: { p: look.colors.length, k: { a: 0, k: flat } }, s: { a: 0, k: [cx, cy] }, e: { a: 0, k: [cx + r, cy] }, t: 2, h: { a: 0, k: 0 }, a: { a: 0, k: 0 }, nm: 'Gradient' }
    : { ty: 'gf', o: { a: 0, k: 100 }, r: 1, bm: 0, g: { p: look.colors.length, k: { a: 0, k: flat } }, s: track(-1), e: track(1), t: 1, nm: 'Gradient' };
  return JSON.stringify({
    v: '5.7.0', fr: 30, ip: 0, op: 120, w, h, nm: 'WAV gradient', ddd: 0, assets: [],
    layers: [{ ddd: 0, ind: 1, ty: 4, nm: 'Gradient', sr: 1, ks: { o: { a: 0, k: 100 }, r: { a: 0, k: 0 }, p: { a: 0, k: [0, 0, 0] }, a: { a: 0, k: [0, 0, 0] }, s: { a: 0, k: [100, 100, 100] } }, ao: 0, ip: 0, op: 120, st: 0, bm: 0,
      shapes: [{ ty: 'gr', nm: 'Fill', it: [{ ty: 'rc', d: 1, s: { a: 0, k: [w, h] }, p: { a: 0, k: [cx, cy] }, r: { a: 0, k: 0 }, nm: 'Rect' }, grad, { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }] }] }],
  });
}

// The palette as design tokens (a flat JSON a design-token tool can read).
export function tokensJson(look: HandoffLook): string {
  const pos = stopPositions(look);
  const out: Record<string, { $value: string; $type: string; position: number }> = {};
  look.colors.forEach((c, i) => { out[`wav-${i + 1}`] = { $value: hex(c), $type: 'color', position: Math.round(pos[i] * 1000) / 1000 }; });
  return JSON.stringify(out, null, 2);
}
