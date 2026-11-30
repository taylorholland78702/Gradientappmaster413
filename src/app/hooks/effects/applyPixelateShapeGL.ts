// WebGL2 version of Pixelate's Diamond and Hex cells. The canvas version draws one path per cell, which is fine for
// big cells but far too slow once they get small; here every pixel just works out which cell it belongs to and reads
// the colour at that cell's centre, so the cell size no longer matters to the cost.
import { FULLSCREEN_VERT_SRC, linkProgram, drawFullscreen, getSharedEffectGL, uploadCanvasTexture, detectEffectGLSupport, setSizeUniform } from './glEffectShared';
import type { EffectCtx } from '../canvasDrawTypes';

const FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uCell;
uniform int uShape; // 1 = diamond, 2 = hex, 3 = dot
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 p = vUv * uSize;
  vec2 c;
  if (uShape == 3) {
    // round dots: each square cell keeps its centre colour inside a circle and goes black outside it
    c = (floor(p / uCell) + 0.5) * uCell;
    if (length(p - c) > uCell * 0.5) { outColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  } else if (uShape == 1) {
    // A diamond grid is a square grid turned 45 degrees.
    vec2 q = vec2(p.x + p.y, p.x - p.y) / uCell;
    vec2 k = floor(q) + 0.5;
    c = vec2(k.x + k.y, k.x - k.y) * uCell * 0.5;
  } else {
    // Pointy-top hexes of width uCell. Rows are 0.866 * uCell apart and every other row shifts half a cell; the
    // nearest of the two candidate centres wins.
    float rs = uCell * 0.8660254;
    vec2 g = vec2(uCell, 2.0 * rs);
    vec2 ia = floor(p / g);
    vec2 ib = floor(p / g - 0.5);
    float best = 1e20;
    vec2 pick = p;
    for (int dy = 0; dy <= 1; dy++) {
      for (int dx = 0; dx <= 1; dx++) {
        vec2 d = vec2(float(dx), float(dy));
        vec2 ca = (ia + d) * g;
        vec2 cb = (ib + d + 0.5) * g;
        float da = dot(p - ca, p - ca);
        float db = dot(p - cb, p - cb);
        if (da < best) { best = da; pick = ca; }
        if (db < best) { best = db; pick = cb; }
      }
    }
    c = pick;
  }
  vec2 suv = clamp(c, vec2(0.5), uSize - 0.5) / uSize;
  outColor = vec4(texture(uTex, suv).rgb, 1.0);
}`;

let program: WebGLProgram | null = null;
let programGL: WebGL2RenderingContext | null = null;

export function detectPixelateShapeGLSupport(): boolean {
  return detectEffectGLSupport();
}

export function applyPixelateShapeGL(P: EffectCtx, shape: 'diamond' | 'hex' | 'dot', cell: number): void {
  const { canvas, ctx, displayWidth, displayHeight } = P;
  if (canvas.width === 0 || canvas.height === 0) return;
  const { gl, canvas: glCanvas } = getSharedEffectGL(displayWidth, displayHeight);
  const tex = uploadCanvasTexture(gl, canvas);
  if (!program || programGL !== gl) {
    program = linkProgram(gl, FULLSCREEN_VERT_SRC, FRAG_SRC);
    programGL = gl;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, glCanvas.width, glCanvas.height);
  gl.useProgram(program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(gl.getUniformLocation(program, 'uTex'), 0);
  setSizeUniform(gl, program, glCanvas.width, glCanvas.height);
  // The shader works in the GL canvas's pixels; scale the cell if that canvas is not the display size.
  gl.uniform1f(gl.getUniformLocation(program, 'uCell'), cell * (glCanvas.width / displayWidth));
  gl.uniform1i(gl.getUniformLocation(program, 'uShape'), shape === 'diamond' ? 1 : shape === 'dot' ? 3 : 2);
  drawFullscreen(gl);
  ctx.clearRect(0, 0, displayWidth, displayHeight);
  ctx.drawImage(glCanvas, 0, 0, glCanvas.width, glCanvas.height, 0, 0, displayWidth, displayHeight);
}
