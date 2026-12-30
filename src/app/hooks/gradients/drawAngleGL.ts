// WebGL2 pilot renderer for Angle — see the CPU version (drawAngle.ts) for
// the reference implementation. Pure function of (x, y, t), no simulation
// state — one fragment shader pass at full display resolution instead of
// the CPU path's half-res-then-upscale compromise. Color mapping indexes/
// interpolates gradientColors directly by angle fraction (no contrast/
// palette-mode step), matching the CPU path exactly.
// _registry.ts falls back to the CPU implementation if WebGL2 isn't
// available or this throws.
import { BLEND_COLORS_GLSL, setPaletteMapUniforms, FULLSCREEN_VERT_SRC, MAX_FIELD_COLORS, linkProgram, drawFieldFullscreen, detectFieldGLSupport, DITHER_GLSL, setSizeUniform, getSharedFieldGL } from './glShared';
import type { GLEffectStage } from '../effects/glEffectPipeline';
import type { DrawCtx } from '../canvasDrawTypes';

const FRAG_SRC = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uZoom;
uniform float uStartAngle;
uniform float uTurns;
uniform vec3 uColors[${MAX_FIELD_COLORS}];
uniform int uColorCount;
${BLEND_COLORS_GLSL}
in vec2 vUv;
out vec4 outColor;
${DITHER_GLSL}

void main() {
  vec2 fp = vUv * uSize;
  float dx = (fp.x - uCenter.x) / uZoom;
  float dy = (fp.y - uCenter.y) / uZoom;
  float pixelAngle = atan(dy, dx) - uStartAngle;
  const float TWO_PI = 6.28318530718;
  pixelAngle = mod(mod(pixelAngle, TWO_PI) + TWO_PI, TWO_PI);
  // Scale: how many times round the palette goes, so less than one is part of it, drawn wider.
  float t = fract(pixelAngle / TWO_PI * uTurns);

  outColor = vec4(antiBand(paletteLookup(t)), 1.0);
}`;

let program: WebGLProgram | null = null;
let programGL: WebGL2RenderingContext | null = null;

export function detectAngleGLSupport(): boolean {
  return detectFieldGLSupport();
}

function deriveUniforms(P: DrawCtx) {
  const {
    gradientColors, angleCenterX, angleCenterY, angleStartOffset, angleRad, zoom, fieldScale,
    isAudioEnabled, isAudioReactive, audioTrebleLevel,
    displayWidth, displayHeight,
  } = P;
  const audioActive = isAudioEnabled && isAudioReactive;
  const audioConicAngleOffset = audioActive ? audioTrebleLevel * Math.PI * 0.004 : 0;
  const conicCenterX = (displayWidth * angleCenterX) / 100;
  const conicCenterY = (displayHeight * angleCenterY) / 100;
  const conicZoom = audioActive ? 1 : Math.max(1, zoom);
  const conicStartAngle = angleRad + (angleStartOffset * Math.PI) / 180 + audioConicAngleOffset;

  const colorCount = Math.max(1, Math.min(MAX_FIELD_COLORS, gradientColors.length));
  const colorArr = new Float32Array(MAX_FIELD_COLORS * 3);
  for (let i = 0; i < colorCount; i++) {
    colorArr[i * 3] = gradientColors[i].r / 255;
    colorArr[i * 3 + 1] = gradientColors[i].g / 255;
    colorArr[i * 3 + 2] = gradientColors[i].b / 255;
  }

  return { centerX: conicCenterX, centerY: conicCenterY, zoom: conicZoom, startAngle: conicStartAngle, turns: fieldScale ?? 1, colorArr, colorCount };
}

function renderAngleStage(gl: WebGL2RenderingContext, outputFramebuffer: WebGLFramebuffer | null, width: number, height: number, u: ReturnType<typeof deriveUniforms>): void {
  if (!program || programGL !== gl) {
    program = linkProgram(gl, FULLSCREEN_VERT_SRC, FRAG_SRC);
    programGL = gl;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, outputFramebuffer);
  gl.viewport(0, 0, width, height);
  gl.useProgram(program);
  setSizeUniform(gl, program, width, height);
  gl.uniform2f(gl.getUniformLocation(program, 'uCenter'), u.centerX, u.centerY);
  gl.uniform1f(gl.getUniformLocation(program, 'uZoom'), u.zoom);
  gl.uniform1f(gl.getUniformLocation(program, 'uStartAngle'), u.startAngle);
  gl.uniform1f(gl.getUniformLocation(program, 'uTurns'), u.turns);
  gl.uniform3fv(gl.getUniformLocation(program, 'uColors'), u.colorArr);
  gl.uniform1i(gl.getUniformLocation(program, 'uColorCount'), u.colorCount);
  setPaletteMapUniforms(gl, program, u.colorCount);
  drawFieldFullscreen(gl);
}

export function drawAngleGL(P: DrawCtx): CanvasGradient | undefined {
  const { canvas, ctx, displayWidth, displayHeight } = P;
  const gradient: CanvasGradient | undefined = undefined;
  if (canvas.width === 0 || canvas.height === 0) return gradient;

  const { gl, canvas: glCanvas } = getSharedFieldGL(displayWidth, displayHeight);
  renderAngleStage(gl, null, glCanvas.width, glCanvas.height, deriveUniforms(P));

  ctx.drawImage(glCanvas, 0, 0, glCanvas.width, glCanvas.height, 0, 0, displayWidth, displayHeight);
  return gradient;
}

// Used by useCanvasDraw.ts's gradient-pipeline eligibility check — see
// glEffectPipeline.ts for why chaining avoids a per-stage canvas round-trip.
export function getAngleGLStage(P: DrawCtx): GLEffectStage {
  const u = deriveUniforms(P);
  return {
    type: 'angle',
    render: (gl, _inputTexture, outputFramebuffer, width, height) => renderAngleStage(gl, outputFramebuffer, width, height, u),
  };
}
