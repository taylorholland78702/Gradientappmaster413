// 3D Model and Point Cloud: a real shape, the person's own or the built-in knot. The shape is drawn into a texture first, with smooth
// outlines, and a shade() body like any other scene's puts it over the background. So Scale, Swirl, dragging, layers, effects and
// exports work on it as they do on every styled gradient.

import type { Mesh } from '../../utils/meshFile';
import { spreadPoints } from '../../utils/meshFile';
import { modelMesh } from '../../utils/modelFile';
import { PLAIN_MODEL, type ModelSetup } from '../../utils/layers';
import { linkProgram } from './glShared';
import { STUDIO } from './scenes3dForms';

const POINTS = 42_000;
const CAMERA = 3.7, LENS = 2.0; // how far away, and how long the lens is

const SAMPLE = `
uniform sampler2D uModel;
// Where a place on the (swirled, moved, scaled) plane is on the drawn shape.
vec2 onModel() { vec2 at = (cpos() / uScale * uSize.y + uCenter) / uSize; return vec2(at.x, 1.0 - at.y); }
vec4 modelAt(vec2 at, float blur) {
  vec2 in2 = step(vec2(0.0), at) * step(at, vec2(1.0));
  return textureLod(uModel, at, blur) * (blur > 0.0 ? 1.0 : in2.x * in2.y);
}
vec3 modelGlow(vec2 at) {
  // Counted from the picture's height, so the glow is as wide at any size.
  float top = log2(float(textureSize(uModel, 0).y));
  return modelAt(at, top - 7.0).rgb * 0.45 + modelAt(at, top - 5.6).rgb * 0.35 + modelAt(at, top - 4.4).rgb * 0.30;
}
`;
const SOLID = STUDIO + SAMPLE + `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667, at = onModel();
  float r2 = dot(q, q);
  vec3 back = filmic(hue(0.0) * 0.05 + hue(0.40) * 0.34 * exp(-r2 * 0.9) + hue(0.60) * 0.12 * uBass * exp(-r2 * 3.0));
  vec4 m = modelAt(at, 0.0);
  return back * (1.0 - m.a) + m.rgb + modelGlow(at) * (0.10 + 0.14 * uBass);
}`;
const CLOUD = STUDIO + SAMPLE + `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667, at = onModel();
  vec3 back = hue(0.0) * 0.10 + hue(0.30) * 0.10 * exp(-dot(q, q) * 1.3);
  vec4 m = modelAt(at, 0.0);
  return back * (1.0 - m.a) + m.rgb + modelGlow(at) * (0.75 + 0.55 * uBass);
}`;
export const MODEL_BODIES = { model3d: SOLID, pointcloud: CLOUD };

// The bends are functions of the place alone, so a surface never tears where its corners face different ways. Each has the exact
// direction that goes with it.
const BEND = `
uniform mat3 uTurn;
uniform vec4 uFrame; // what turns the picture plane into clip space: scale in x and y, middle in x and y
uniform float uPunch;
uniform float uTwist;
void bend(inout vec3 p, inout vec3 n) {
  float a = uTwist * p.y, s = sin(a), c = cos(a);
  vec3 v = uTwist * vec3(p.z, 0.0, -p.x);
  n -= vec3(0.0, dot(v, n), 0.0);
  p.xz = vec2(c * p.x + s * p.z, -s * p.x + c * p.z);
  n.xz = vec2(c * n.x + s * n.z, -s * n.x + c * n.z);
  vec3 k = p * 5.2 + vec3(0.0, uTime * 2.6, uTime * 1.3);
  float w = uPunch * (0.16 * uMids + 0.10 * uBass), wave = sin(k.x) * sin(k.y) * sin(k.z);
  float grow = uPunch * 0.16 * uBass + w * wave;
  vec3 g = w * 5.2 * vec3(cos(k.x) * sin(k.y) * sin(k.z), sin(k.x) * cos(k.y) * sin(k.z), sin(k.x) * sin(k.y) * cos(k.z));
  n -= g * dot(p, n) / max(0.2, 1.0 + grow + dot(p, g));
  p *= 1.0 + grow;
}
// The camera looks from the front, where +Z is. Directions leave with z away from it, as the studio has them.
vec4 place(vec3 p) {
  float away = ${CAMERA.toFixed(2)} - p.z;
  return vec4(p.x * ${LENS.toFixed(2)} * uFrame.x + uFrame.z * away, p.y * ${LENS.toFixed(2)} * uFrame.y + uFrame.w * away, (away - 1.0) * 1.2 - 1.0, away);
}
`;
const HEAD = '#version 300 es\nprecision highp float;\nuniform float uTime, uBass, uMids, uTreble;\nout vec2 vUv;\n';
const SOLID_VERT = `${HEAD}${BEND}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
// centroid: read inside the triangle even at an outline, where the direction would otherwise overshoot and sparkle
centroid out vec3 vPos; centroid out vec3 vNrm; centroid out vec3 vOwn;
void main() {
  vec3 p = aPos, n = aNrm;
  vOwn = p;
  bend(p, n);
  p = uTurn * p; n = uTurn * n;
  vPos = p; vNrm = n;
  gl_Position = place(p);
  vUv = vec2(0.0); // the palette code names it
}`;
// `prelude` brings the palette, STUDIO the lights.
const SOLID_FRAG = (prelude: string) => `${prelude}${STUDIO}
centroid in vec3 vPos; centroid in vec3 vNrm; centroid in vec3 vOwn;
uniform float uPolish;
void main() {
  setStudio();
  vec3 rd = normalize(vec3(vPos.xy, ${CAMERA.toFixed(2)} - vPos.z)), n = normalize(vec3(vNrm.xy, -vNrm.z));
  if (dot(n, rd) > 0.0) n = -n;
  float facing = clamp(-dot(rd, n), 0.0, 1.0), edge = pow(1.0 - facing, 4.0);
  vec3 mirror = studio(reflect(rd, n)) * mix(vec3(1.0), hue(0.62), 0.10 * (1.0 - facing)) * (0.80 + 0.20 * edge);
  float key = max(dot(n, normalize(vec3(-0.45, 0.75, -0.55))), 0.0), fill = 0.5 + 0.5 * n.y;
  vec3 skin = hue(clamp(0.40 + 0.34 * vOwn.y + 0.16 * key, 0.12, 0.92));
  vec3 matte = skin * (0.16 + 0.30 * fill + 0.95 * key) + gRim * 0.55 * edge;
  outColor = vec4(filmic(min(mix(matte, mirror, uPolish), 3.0)), 1.0);
}`;
const DOT_VERT = `${HEAD}${BEND}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
layout(location = 2) in vec3 aRnd;
uniform float uDot, uScatter;
out float vShade; out float vLight;
void main() {
  vec3 p = aPos, n = aNrm, r = aRnd * 2.0 - 1.0;
  float own = p.y;
  bend(p, n);
  // Off the surface and back, each point at its own pace. High sounds shake a few of them loose.
  float wander = 0.5 + 0.5 * sin(uTime * (0.5 + aRnd.x) + aRnd.y * 6.283), loose = step(0.86, aRnd.z) * uTreble * 0.28;
  p += (r * 0.55 + normalize(n + 1e-5) * 0.6) * (uScatter * (0.12 + 0.34 * aRnd.z) * (0.45 + 0.55 * wander) + loose * wander);
  p = uTurn * p; n = uTurn * n;
  gl_Position = place(p);
  vUv = vec2(0.0); // the palette code names it
  float near = clamp(0.5 + 0.5 * p.z, 0.0, 1.0);
  vShade = clamp(0.30 + 0.30 * own + 0.38 * near + 0.14 * r.x, 0.06, 0.99);
  vLight = (0.36 + 0.84 * near * near) * (0.72 + 0.34 * sin(uTime * (1.0 + 2.0 * aRnd.y) + aRnd.x * 6.283)) + loose;
  gl_PointSize = max(1.0, uDot * (0.55 + 0.9 * aRnd.x * aRnd.x) * ${CAMERA.toFixed(2)} / gl_Position.w);
}`;
const DOT_FRAG = (prelude: string) => `${prelude}
in float vShade; in float vLight;
void main() {
  float d = length(gl_PointCoord * 2.0 - 1.0), a = smoothstep(1.0, 0.45, d) * clamp(vLight, 0.0, 1.0);
  vec3 c = mix(getMappedColor(vShade), vec3(1.0), 0.25 * smoothstep(0.75, 1.2, vLight));
  outColor = vec4(c * a, a * 0.55);
}`;

interface Drawn { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number }
interface Target { w: number; h: number; samples: number; smooth: WebGLFramebuffer; plain: WebGLFramebuffer; color: WebGLRenderbuffer; depth: WebGLRenderbuffer; texture: WebGLTexture }
let owner: WebGL2RenderingContext | null = null;
let target: Target | null = null;
const programs = new Map<string, WebGLProgram>();
const drawn = new Map<Mesh, Partial<Record<string, Drawn>>>();
const KEPT = 3;

function upload(gl: WebGL2RenderingContext, parts: { data: ArrayBufferView; stride: number; at: { place: number; from: number }[] }[], count: number): Drawn {
  const vao = gl.createVertexArray()!, buffers: WebGLBuffer[] = [];
  gl.bindVertexArray(vao);
  for (const { data, stride, at } of parts) {
    const b = gl.createBuffer()!; buffers.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const a of at) { gl.enableVertexAttribArray(a.place); gl.vertexAttribPointer(a.place, 3, gl.FLOAT, false, stride, a.from); }
  }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return { vao, buffers, count };
}
function shapeFor(gl: WebGL2RenderingContext, id: string, mesh: Mesh): Drawn {
  const has = drawn.get(mesh) ?? {};
  drawn.delete(mesh); drawn.set(mesh, has); // the last one used goes last
  for (const [old, sets] of drawn) {
    if (drawn.size <= KEPT) break;
    for (const d of Object.values(sets)) if (d) { gl.deleteVertexArray(d.vao); d.buffers.forEach(b => gl.deleteBuffer(b)); }
    drawn.delete(old);
  }
  return has[id] ??= id === 'pointcloud'
    ? upload(gl, [{ data: spreadPoints(mesh, POINTS), stride: 36, at: [0, 1, 2].map(place => ({ place, from: place * 12 })) }], POINTS)
    : upload(gl, [{ data: mesh.pos, stride: 0, at: [{ place: 0, from: 0 }] }, { data: mesh.nrm, stride: 0, at: [{ place: 1, from: 0 }] }], mesh.pos.length / 3);
}
function targetFor(gl: WebGL2RenderingContext, w: number, h: number): Target {
  if (target && target.w === w && target.h === h) return target;
  if (target) { gl.deleteFramebuffer(target.smooth); gl.deleteFramebuffer(target.plain); gl.deleteRenderbuffer(target.color); gl.deleteRenderbuffer(target.depth); gl.deleteTexture(target.texture); }
  // Smooth outlines cost memory: a very large export gets fewer samples.
  const most = Math.min(gl.getParameter(gl.MAX_SAMPLES) as number, w * h > 20e6 ? 0 : w * h > 9e6 ? 2 : 4);
  const t: Target = { w, h, samples: most, smooth: gl.createFramebuffer()!, plain: gl.createFramebuffer()!, color: gl.createRenderbuffer()!, depth: gl.createRenderbuffer()!, texture: gl.createTexture()! };
  gl.bindRenderbuffer(gl.RENDERBUFFER, t.color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, most, gl.RGBA8, w, h);
  gl.bindRenderbuffer(gl.RENDERBUFFER, t.depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, most, gl.DEPTH_COMPONENT24, w, h);
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.smooth);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t.color);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.depth);
  gl.bindTexture(gl.TEXTURE_2D, t.texture);
  gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.plain);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.texture, 0);
  return target = t;
}

type Turn = [number, number, number, number, number, number, number, number, number];
const about = (axis: 'x' | 'y', a: number): Turn => { const s = Math.sin(a), c = Math.cos(a); return axis === 'x' ? [1, 0, 0, 0, c, s, 0, -s, c] : [c, 0, -s, 0, 1, 0, s, 0, c]; };
const then = (a: Turn, b: Turn): Turn => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2])) as Turn;
/** How the shape is turned at a moment (a 3 x 3 matrix, column by column): stood up as the sliders say, then moving, seen slightly from above. */
export function turnAt(time: number, { turn, tip, motion }: ModelSetup): Turn {
  const deg = Math.PI / 180, go = motion === 'sway' ? 0.55 * Math.sin(time * 0.55) : time * 0.38;
  return then(about('x', 0.16 + 0.06 * Math.sin(time * 0.31)), then(about('y', go), then(about('x', tip * deg), about('y', turn * deg))));
}
/** How much the plane is widened for a picture of this shape, so the whole model stays in view on a tall one. */
export const modelFit = (w: number, h: number): number => Math.min(1.8, Math.max(0.74, (0.66 * h) / w));

export interface ModelFrame { w: number; h: number; displayWidth: number; displayHeight: number; centerX: number; centerY: number; scale: number; time: number; a: number; b: number; c: number; bass: number; mids: number; treble: number; setup?: ModelSetup }
/** Draws the shape, and leaves it in texture unit 0 as the program's uModel. `prelude` and `setColors` bring the palette. */
export function drawModel(gl: WebGL2RenderingContext, id: string, f: ModelFrame, prelude: string, setColors: (program: WebGLProgram) => void): void {
  if (owner !== gl) { owner = gl; target = null; programs.clear(); drawn.clear(); }
  const isCloud = id === 'pointcloud', setup = f.setup ?? PLAIN_MODEL;
  let program = programs.get(id);
  if (!program) programs.set(id, program = linkProgram(gl, isCloud ? DOT_VERT : SOLID_VERT, isCloud ? DOT_FRAG(prelude) : SOLID_FRAG(prelude)));
  gl.activeTexture(gl.TEXTURE0);
  const shape = shapeFor(gl, id, modelMesh(setup.file)), t = targetFor(gl, f.w, f.h);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.smooth);
  gl.viewport(0, 0, f.w, f.h);
  gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program!, name);
  gl.uniform1f(at('uTime'), f.time); gl.uniform1f(at('uBass'), f.bass); gl.uniform1f(at('uMids'), f.mids); gl.uniform1f(at('uTreble'), f.treble);
  gl.uniform1f(at('uPunch'), f.b);
  gl.uniformMatrix3fv(at('uTurn'), false, turnAt(f.time, setup));
  // The same plane cpos() has: Scale 1 shows 3 units of height, of which two thirds are the camera's.
  const wide = 1 / (0.6667 * modelFit(f.displayWidth, f.displayHeight) * f.scale), W = f.displayWidth, H = f.displayHeight;
  gl.uniform4f(at('uFrame'), (2 * wide * H) / W, 2 * wide, (2 * f.centerX) / W - 1, 1 - (2 * f.centerY) / H);
  if (isCloud) { gl.uniform1f(at('uTwist'), 0); gl.uniform1f(at('uScatter'), f.c); gl.uniform1f(at('uDot'), (f.a * 4.8 * wide * f.h) / 900); }
  else { gl.uniform1f(at('uTwist'), f.c * 1.2); gl.uniform1f(at('uPolish'), Math.max(0, Math.min(1, (f.a - 0.4) / 0.72))); }
  setColors(program);
  if (isCloud) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); }
  gl.bindVertexArray(shape.vao);
  gl.drawArrays(isCloud ? gl.POINTS : gl.TRIANGLES, 0, shape.count);
  gl.bindVertexArray(null);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.smooth); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.plain);
  gl.blitFramebuffer(0, 0, f.w, f.h, 0, 0, f.w, f.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, t.texture);
  gl.generateMipmap(gl.TEXTURE_2D);
}
