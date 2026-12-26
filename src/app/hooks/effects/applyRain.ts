import { FULLSCREEN_VERT_SRC, linkProgram, drawFullscreen, getSharedEffectGL, detectEffectGLSupport } from './glEffectShared';
import { applyFrost } from './applyFrost';
import { makeClock } from './warpCommon';
import type { EffectCtx } from '../canvasDrawTypes';

// Rain Window: the picture seen through a wet, fogged window. Beads sit on the glass and trickles run down it; each one is a small
// lens that shows the picture behind it upside down and sharp, and a trickle wipes the fog away as it goes. Beads is mostly
// sitting water, Running is mostly trickles.
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uTime, uAmount, uFog, uRunning, uLod;
in vec2 vUv;
out vec4 outColor;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 h3(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
// Sitting beads: one per cell, each swelling, holding and drying up in its own time. xy = where on the bead, z = how much of it is here.
vec3 beads(vec2 p, float cells, float seed) {
  vec2 g = p * cells, id = floor(g);
  vec3 r = h3(id + seed);
  float life = fract(uTime * 0.025 * (0.4 + r.z) + r.x * 7.0);
  float size = (0.12 + 0.26 * r.y * r.y) * smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.85, life);
  size *= step(h1(dot(id, vec2(3.7, 9.1)) + seed), uAmount * (uRunning > 0.5 ? 0.45 : 0.95));
  vec2 c = (r.xy - 0.5) * (1.0 - 2.0 * size) ;
  vec2 d = (fract(g) - 0.5 - c) / max(size, 0.0001);
  d.y *= 0.92;
  return vec3(d, smoothstep(1.0, 0.82, length(d)) * step(0.02, size));
}
// Running drops: a drop per tall cell, sliding in fits and starts, with small beads left in its wake. w = fog wiped away.
vec4 trickles(vec2 p, float cols, float seed) {
  float col = floor(p.x * cols);
  float r = h1(col + seed);
  float rows = 0.75;
  float y = p.y * rows - uTime * (0.05 + 0.09 * r) - r * 9.0;
  vec2 id = vec2(col, floor(y));
  vec3 n = h3(id + seed * 3.0);
  float on = step(n.z, uAmount * (uRunning > 0.5 ? 1.0 : 0.3));
  float fy = fract(y);
  float t = uTime * (0.25 + 0.3 * n.y) + n.x * 6.283;
  float head = 0.62 + 0.22 * sin(t + 0.7 * sin(t) + 0.3 * sin(2.0 * t));
  // each cell is as wide as 1/cols of the height; px and py are both in units of that width
  float wob = sin(p.y * 17.0 + n.x * 30.0) * 0.07 + sin(p.y * 41.0 + n.y * 20.0) * 0.03;
  float px = fract(p.x * cols) - 0.5 - (n.x - 0.5) * 0.45 - wob;
  float py = (fy - head) / rows * cols;
  float size = 0.12 + 0.1 * n.y;
  vec2 d = vec2(px, py * (py < 0.0 ? 0.62 : 1.0)) / size;
  float drop = smoothstep(1.0, 0.8, length(d)) * on;
  float up = smoothstep(0.0, 0.35, fy) * step(fy, head);
  float path = smoothstep(size * 0.85, size * 0.35, abs(px)) * up * on;
  // the beads left behind
  float bead = p.y * cols * 2.6;
  vec2 b = vec2(px, (fract(bead) - 0.5) / 2.6) / (size * 0.42 * (0.4 + 0.8 * h1(floor(bead) + col)));
  float left = smoothstep(1.0, 0.7, length(b)) * up * on * step(fy, head - 0.04) * step(0.45, h1(floor(bead) * 1.7 + col + seed));
  return left > drop ? vec4(b, left, path) : vec4(d, drop, path);
}
vec3 fogged(vec2 uv, float lod) {
  if (lod < 0.05) return texture(uTex, uv).rgb;
  vec2 r = exp2(lod) * 0.75 / vec2(textureSize(uTex, 0));
  vec3 c = textureLod(uTex, uv, lod).rgb * 2.0;
  for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566 + 0.39; c += textureLod(uTex, uv + vec2(cos(a), sin(a)) * r * 1.6, lod).rgb; }
  return c / 7.0;
}
void main() {
  vec2 p = vec2(vUv.x * uSize.x / uSize.y, vUv.y);
  vec3 a = beads(p, 26.0, 1.0), b = beads(p + 0.37, 13.0, 40.0);
  vec4 c = trickles(p, 9.0, 3.0), d = trickles(p + vec2(0.31, 0.2), 15.0, 71.0);
  vec3 drop = vec3(0.0); float reach = 0.0;
  if (a.z > drop.z) { drop = a; reach = 0.018; }
  if (b.z > drop.z) { drop = b; reach = 0.035; }
  if (d.z >= drop.z && d.z > 0.0) { drop = d.xyz; reach = 0.03; }
  if (c.z >= drop.z && c.z > 0.0) { drop = c.xyz; reach = 0.045; }
  float clear = max(c.w, d.w);
  float lod = uLod * uFog * (1.0 - 0.92 * clear);
  vec3 col = fogged(vUv, lod);
  // the breath on the glass: a pale veil, wiped off by the trickles
  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, mix(vec3(lum), col, 0.75) * 0.9 + 0.09, uFog * 0.7 * (1.0 - clear));
  if (drop.z > 0.0) {
    vec2 n = drop.xy;
    float r2 = min(1.0, dot(n, n));
    // upside down, and bent harder toward the rim
    vec2 off = -n * reach * (1.6 + 2.6 * r2) * vec2(uSize.y / uSize.x, 1.0);
    vec3 lens = texture(uTex, clamp(vUv + off, 0.002, 0.998)).rgb;
    lens *= 1.12 - 0.55 * smoothstep(0.45, 1.0, r2) * (0.65 - 0.35 * n.y);
    lens += 0.55 * smoothstep(0.34, 0.0, length(n - vec2(-0.36, -0.42)));
    lens += 0.12 * smoothstep(0.55, 1.0, r2) * max(0.0, n.y);
    col = mix(col, lens, drop.z);
  }
  outColor = vec4(col, 1.0);
}`;

let program: WebGLProgram | null = null;
let owner: WebGL2RenderingContext | null = null;
let texture: WebGLTexture | null = null;
const tick = makeClock();
const unit = (v: number | undefined, d: number) => Math.max(0, Math.min(1, v ?? d));

export function applyRain(P: EffectCtx): void {
  const { ctx, canvas, displayWidth: W, displayHeight: H } = P;
  if (canvas.width === 0 || canvas.height === 0) return;
  const amount = unit(P.rainAmount, 0.6), fog = unit(P.rainFog, 0.5);
  const time = tick(unit(P.rainSpeed, 0.4) * 2.5);
  // Without WebGL there is still the fogged glass.
  if (!detectEffectGLSupport()) { applyFrost({ ...P, frostMode: 'milky', frostBlur: fog * 0.5, frostAmount: 0.9 }); return; }
  const { gl, canvas: out } = getSharedEffectGL(W, H);
  if (!program || owner !== gl) {
    program = linkProgram(gl, FULLSCREEN_VERT_SRC, FRAG);
    texture = gl.createTexture();
    owner = gl;
  }
  // A texture of its own: the fog reads the smaller copies (mipmaps), which the shared one does not keep.
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, out.width, out.height);
  gl.useProgram(program);
  const at = (n: string) => gl.getUniformLocation(program!, n);
  gl.uniform1i(at('uTex'), 0);
  gl.uniform2f(at('uSize'), W, H);
  gl.uniform1f(at('uTime'), time);
  gl.uniform1f(at('uAmount'), amount);
  gl.uniform1f(at('uFog'), fog);
  gl.uniform1f(at('uRunning'), P.rainMode === 'running' ? 1 : 0);
  // the same softness whatever size the canvas is
  gl.uniform1f(at('uLod'), Math.max(0, Math.log2(canvas.height / 22)));
  drawFullscreen(gl);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(out, 0, 0, out.width, out.height, 0, 0, W, H);
  ctx.restore();
}
