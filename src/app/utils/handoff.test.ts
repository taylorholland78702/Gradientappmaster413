import { describe, it, expect } from 'vitest';
import { handoffShape, cssGradient, cssBlock, svgFile, lottieJson, tokensJson, colourAt, type HandoffLook } from './handoff';

const look = (gradientType: string, angle = 45): HandoffLook => ({ colors: [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }], stops: null, gradientType, angle });

describe('design handoff', () => {
  it('picks a shape from the gradient', () => {
    expect(handoffShape('angle')).toBe('conic'); expect(handoffShape('eclipse')).toBe('radial'); expect(handoffShape('noise')).toBe('linear');
  });
  it('writes CSS for each shape', () => {
    expect(cssGradient(look('noise'))).toBe('linear-gradient(45deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)');
    expect(cssGradient(look('eclipse'))).toMatch(/^radial-gradient\(circle at 50% 50%, #ff0000 0%/);
    expect(cssGradient(look('angle'))).toMatch(/^conic-gradient\(from 45deg/);
    const block = cssBlock(look('noise'));
    expect(block).toContain('--wav-3: #0000ff;'); expect(block).toContain('prefers-reduced-motion'); expect(block.trim().endsWith('}')).toBe(true);
    expect(cssBlock(look('angle'))).not.toContain('@keyframes');
  });
  it('uses custom stop positions and wraps the angle', () => {
    const l = { ...look('noise', -90), stops: [0, 0.2, 1] };
    expect(cssGradient(l)).toBe('linear-gradient(270deg, #ff0000 0%, #00ff00 20%, #0000ff 100%)');
  });
  it('blends between stops', () => { const c = colourAt(look('noise'), 0.25); expect(Math.round(c.r)).toBe(128); expect(Math.round(c.g)).toBe(128); });
  it('writes well-formed SVG for each shape', () => {
    for (const t of ['noise', 'eclipse', 'angle']) { const s = svgFile(look(t)); expect(s.startsWith('<svg')).toBe(true); expect(s.endsWith('</svg>')).toBe(true); }
    expect(svgFile(look('angle')).match(/<path /g)!.length).toBe(90);
    expect(svgFile(look('noise'))).toContain('<linearGradient');
  });
  it('writes a looping Lottie with the palette in it', () => {
    const j = JSON.parse(lottieJson(look('noise')));
    expect(j.op).toBe(120); expect(j.w).toBe(1920);
    const g = j.layers[0].shapes[0].it[1];
    expect(g.ty).toBe('gf'); expect(g.g.p).toBe(3); expect(g.g.k.k.length).toBe(12);
    expect(g.s.k[0].s).toEqual(g.s.k[4].s);
    expect(JSON.parse(lottieJson(look('eclipse'))).layers[0].shapes[0].it[1].t).toBe(2);
  });
  it('writes tokens', () => { expect(JSON.parse(tokensJson(look('noise')))['wav-2']).toEqual({ $value: '#00ff00', $type: 'color', position: 0.5 }); });
});
