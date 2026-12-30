// A family of WebGL2 "styled field" gradients — Smoke, Glass, Mesh, Mercury,
// Contour, Tunnel, Prism, Holographic, Waves, Halftone, and
// the dark single-light looks (Light Beam, Edge Glow, Curtains, Eclipse, Rays,
// Bokeh), plus Vortex, Spectral, Drape and Flow Mesh.
// Each is a pure function of (position, time) rendered in one fragment pass
// and colored through the shared palette machinery in glShared.ts
// (getMappedColor: Contrast and Palette Mode/Bands apply), so a new look inherits every existing color control
// instead of reinventing them.
//
// They share one pair of controls (fieldScale, fieldSpeed) rather than each
// carrying its own sliders: these are atmospheric looks where "how zoomed in"
// and "how fast" are the two knobs that matter, and a shared pair keeps the
// state/snapshot/UI surface to a single addition instead of one per style.
//
// There is deliberately no bespoke CPU twin per style (the older field
// gradients each have one). On a device without WebGL2 these fall back to the
// existing CPU Noise gradient — see _registry.ts — which is a graceful
// degrade rather than a blank canvas.
import { FULLSCREEN_VERT_SRC, JS_MOD_GLSL, colorMappingGLSL, linkProgram, drawFieldFullscreen, setColorUniforms, detectFieldGLSupport, DITHER_GLSL, setSizeUniform, getSharedFieldGL, isGLExportMode, glFrameQuality } from './glShared';
import type { DrawCtx } from '../canvasDrawTypes';
import { thirdShapeRange } from '../../constants/styleShapeControls';
import { SCENE_BODIES, VOLUME_SCENES, VOLUME_PIXEL_BUDGET, VOLUME_EXPORT_BUDGET, bindCloudNoise, budgetScale } from './scenes3d';
import { MODEL_BODIES, drawModel } from './scenes3dModels';
import { audioSpectrum } from '../../utils/audioSpectrum';
import { PICTURE_GRADIENTS } from '../../constants/pictureGradients';
import { isMirrored } from '../../utils/cameraSource';

export type StyleFieldId =
  | 'model3d' | 'pointcloud' | 'cloudsunrise' | 'cloudstorm' | 'metalblobs' | 'metalsea' | 'fractalbulb' | 'fractalhalls' | 'smokecolumn' | 'smokeburst' | 'crystalcluster' | 'crystalcave'
  | 'smoke' | 'glass' | 'mesh' | 'mercury' | 'contour' | 'tunnel'
  | 'prism' | 'holographic' | 'waves'
  | 'edge-glow' | 'curtains' | 'eclipse' | 'rays' | 'bokeh'
  | 'vortex' | 'spectral' | 'drape' | 'flow-mesh'
  | 'ribbon' | 'iridescent' | 'embers' | 'bands' | 'corridor' | 'globe' | 'wormhole' | 'horizon' | 'shells' | 'linefield' | 'globedots' | 'globewire' | 'globecheck' | 'orb' | 'automata' | 'growth' | 'growthink' | 'discs' | 'planet' | 'wires' | 'isoblocks' | 'colony' | 'sprouts' | 'globemirror' | 'meshweave' | 'glassdrops' | 'prismfold' | 'curtainrain' | 'dotrings' | 'orbits' | 'urchin' | 'flowlines' | 'globecraters' | 'globecontour' | 'pearlblob' | 'squircles' | 'softcells' | 'lozenges' | 'scales' | 'paperwires' | 'pastelmaze' | 'metasplit' | 'strata' | 'ripples' | 'shards' | 'lenses' | 'bubbles' | 'discoballs' | 'chains' | 'gradstripes' | 'specbars' | 'specscope' | 'specring' | 'rosecurves' | 'dotmandala' | 'slice' | 'beams' | 'particlering' | 'inkplume' | 'inkblots' | 'satin' | 'cloth' | 'glassblob' | 'bubblering' | 'crumple' | 'beadcorridor' | 'skyline' | 'blinds' | 'terrace' | 'frost' | 'glassbricks' | 'gyro' | 'hextunnel' | 'bokehhex' | 'bokehring' | 'bokehclear' | 'ptsphere' | 'pttorus' | 'orbitgrid' | 'arccells' | 'glyphfield' | 'glyphtiles' | 'ptvase' | 'dotdissolve' | 'fibsphere' | 'armillary' | 'washes' | 'colorblocks' | 'starfield' | 'constellation' | 'warpgrid' | 'petaltiles' | 'tullecurtain' | 'crossstitch' | 'splitrings' | 'halfmoons' | 'overlaprosette' | 'sawswirl' | 'breathingorb' | 'orbfield' | 'echostack' | 'overlapdots' | 'shearquad' | 'fanfold' | 'brushbloom' | 'beadspokes' | 'linemaze' | 'isogrid' | 'softbarrel' | 'gzhelbrush' | 'capsulestack' | 'litcaps' | 'epicycle' | 'phyllo' | 'wirereveal' | 'facetdrift' | 'lightrails' | 'prismspokes' | 'contentcorridor' | 'contentdrum' | 'oilcells' | 'liquidlight' | 'wake' | 'dandelion' | 'parasite' | 'anemone';

// Shared noise toolkit + the per-pixel entry point. Each style supplies
// `vec3 shade(vec2 p, vec2 uv, float t)`:
//   p  — aspect-correct, centered, zoom-scaled plane coordinates (so features
//        stay round and the drag-to-move center / zoom work for free)
//   uv — raw 0-1 screen position (for styles anchored to the frame)
//   t  — seconds of animation time, already scaled by the Speed control
const PRELUDE = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uScale;
uniform float uFit;   // the Scale slider by itself, for the looks drawn on the frame: 1 is as designed, more is smaller
uniform float uTime;
uniform float uSeed;
uniform float uBass;
uniform float uMids;
uniform float uTreble;
// The two per-gradient shape sliders (constants/styleShapeControls.ts): 1.0 is the
// gradient's original look, and what each one does is specific to the gradient.
uniform float uA;
uniform float uB;
uniform float uSpec[32];   // live spectrum, 0-1 per band (low to high); a stand-in animation when no sound is arriving
uniform float uWave[64];   // live waveform, -1 to 1
uniform float uSpecOn;     // 1 while sound is arriving
uniform sampler2D uTex;   // the Photo source (a picture, a clip or the camera), for the few gradients that show it
uniform float uTexOn;     // 1 once a source has been loaded into uTex
uniform float uTexFlip;   // 1 to flip left and right (the front camera)
uniform float uC; // a third shape control, for the few gradients that have one (Sides)
uniform float uSwirl; // twist of the drawing plane about the center (0 = none)
float gTime = 0.0;    // the time the current sample is being drawn at (set in main)
in vec2 vUv;
out vec4 outColor;
${DITHER_GLSL}
${JS_MOD_GLSL}
${colorMappingGLSL()}

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash22(vec2 p) {
  float n = hash21(p);
  return vec2(n, hash21(p + n + 19.19));
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = m * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
// Three octaves only: broad, gently undulating surfaces for the styles that
// light a height field (Glass, Mercury) — the 5-octave fbm adds fine detail
// that turns a lit surface into noise once slopes are taken.
float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = m * p * 2.0 + vec2(1.7, 9.2);
    a *= 0.45;
  }
  return v;
}
// The shaded color, clamped for output.
vec3 finish(vec3 c) {
  return clamp(c, 0.0, 1.0);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// Centered, aspect-correct, zoom-scaled position WITHOUT the structural-seed
// offset that shade()'s p carries. The radial looks (Eclipse, Rays, Bokeh) use
// this so their center follows the drag-to-move center instead of wandering
// off with the seed.
// Twists a plane position about the center, more with distance and slowly breathing, so the
// pattern swirls, plus a flowing bend so round shapes change too. Does nothing at Swirl 0.
vec2 twist(vec2 q) {
  if (uSwirl <= 0.0) return q;
  float r = length(q);
  float a = uSwirl * (0.5 * r + 0.25 * sin(gTime * 0.3 + r * 1.5));
  float s = sin(a), c = cos(a);
  vec2 rq = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  // Rotation alone leaves anything round (rings, spheres, discs) looking the same, so also bend the plane with a slow
  // flowing push that does not depend on the angle around the center.
  // Scaled by r so the middle stays where it is instead of the whole picture sliding off to one side.
  float w = 0.22 * uSwirl * min(r, 1.2);
  return rq + w * vec2(sin(q.y * 2.3 + gTime * 0.4 + r), sin(q.x * 2.3 - gTime * 0.35 - r));
}
vec2 fit(vec2 uv) { return (uv - 0.5) * uFit + 0.5; }
vec2 cpos() { return twist((vUv * uSize - uCenter) / uSize.y * uScale); }

// Turns a 0..1+ light intensity into color for the dark, single-light looks:
// near-black ground (the palette's first color, heavily darkened) rising
// through the palette as intensity grows, with a hot near-white core at the
// very top. Intensity above 1 is allowed and just burns toward white.
vec3 lightRamp(float I) {
  I = max(I, 0.0);
  vec3 deep = getMappedColor(0.0) * 0.10;
  vec3 c = getMappedColor(clamp(0.12 + 0.88 * I, 0.0, 1.0));
  float k = smoothstep(0.0, 0.8, I);
  return mix(deep, c, k) * (0.30 + 0.70 * smoothstep(0.0, 1.0, I)) + pow(clamp(I, 0.0, 1.5), 4.0) * 0.22;
}
`;

const MAIN = `
// One sample of the picture at shader time t.
vec3 sampleAt(float t) {
  vec2 fp = vUv * uSize;
  gTime = t;
  vec2 p = twist((fp - uCenter) / uSize.y * uScale) + vec2(uSeed * 1.7, uSeed * 2.3);
  // Most looks build their own coordinates from uv and ignore p, so Swirl would never reach them. Hand them a swirled uv
  // too: the same twist, applied in aspect-corrected space about the middle of the frame.
  vec2 asp = vec2(uSize.x / uSize.y, 1.0);
  vec2 uvS = twist((vUv - 0.5) * asp * 2.0) / (asp * 2.0) + 0.5;
  return shade(p, uvS, t);
}
void main() {
  vec3 col = sampleAt(uTime);
  outColor = vec4(antiBand(finish(col)), 1.0);
}`;

// Domain-warped fractal noise (the "warp the warp" construction) — wispy,
// folding tendrils that never repeat, drifting slowly.
const SMOKE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.10)), fbm(p + vec2(5.2, 1.3) - t * 0.08));
  vec2 r = vec2(fbm(p + 3.6 * uA * q + vec2(1.7, 9.2) + 0.12 * t), fbm(p + 3.6 * uA * q + vec2(8.3, 2.8) - 0.10 * t));
  float f = fbm(p + 3.2 * uA * r);
  float v = smoothstep(0.12, 0.88, f + 0.30 * length(q) - 0.10 + (uB - 1.0) * 0.25 + uBass * 0.12);
  vec3 col = getMappedColor(v);
  // Thin, dark gaps between the wisps sell the volume.
  col *= mix(0.45, 1.0, smoothstep(0.0, 0.55, v));
  return col;
}`;

// A smooth refractive slab: a height field lit like polished glass — broad
// specular streaks, a fresnel rim, and the palette sampled through a slightly
// bent lookup so colors appear refracted rather than painted on.
const GLASS = `
float glassH(vec2 p, float t) {
  return fbm3(p * 0.95 + vec2(t * 0.04, -t * 0.03)) * 1.6
       + 0.20 * sin(p.x * 1.2 + t * 0.25) * sin(p.y * 1.0 - t * 0.2);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  float e = 0.03;
  float h = glassH(p, t);
  vec2 g = vec2(glassH(p + vec2(e, 0.0), t) - h, glassH(p + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-g * 0.95 * uA, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.65, 0.65));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), 60.0);
  float broad = pow(max(dot(n, H), 0.0), 7.0) * 0.07;
  float fres = pow(1.0 - max(n.z, 0.0), 2.2);
  float k = h * 0.85;
  vec3 base = getMappedColor(clamp(k, 0.0, 1.0));
  vec3 bent = getMappedColor(clamp(k + 0.55 * n.x - 0.4 * n.y, 0.0, 1.0));
  vec3 col = mix(base, bent, 0.7) * (0.55 + 0.5 * n.z);
  col += (spec * (0.4 + uTreble * 0.4) + broad) * uB + fres * 0.12;
  return col;
}`;

// Apple-style mesh gradient: one soft color blob per palette color, drifting
// on slow Lissajous paths, blended by inverse-distance weighting.
const MESH = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float asp = uSize.x / uSize.y;
  vec2 q = (uv - 0.5) * vec2(asp, 1.0) / max(uScale * 0.33, 0.05) + 0.5 * vec2(asp, 1.0);
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < ${12}; i++) {
    if (i >= uColorCount) break;
    float fi = float(i);
    vec2 h = hash22(vec2(fi * 7.13, 3.7 + uSeed * 0.01));
    vec2 c = vec2(0.5 * asp, 0.5) + vec2(
      sin(t * (0.10 + 0.16 * h.x) + fi * 2.399 + h.y * 6.28) * 0.46 * uB * asp,
      cos(t * (0.12 + 0.14 * h.y) + fi * 1.731 + h.x * 6.28) * 0.46 * uB);
    float d = length(q - c);
    float w = pow(1.0 / (d * d + 0.015 * uA * uA), 1.55);
    w *= 1.0 + 0.5 * uBass * step(0.5, fract(fi * 0.5));
    vec3 col = uColors[i];
    acc += w * blendIn(col);
    wsum += w;
  }
  acc /= max(wsum, 1e-5);
  return blendOut(acc);
}`;

// Liquid chrome: steep, blobby height field shaded as a mirror — the palette
// is indexed by the reflected direction, so it bands and pools like metal
// reflecting a studio environment.
const MERCURY = `
float mercH(vec2 p, float t) {
  vec2 w = vec2(fbm3(p * 0.55 + t * 0.05), fbm3(p * 0.55 + 4.0 - t * 0.04));
  return fbm3(p * 0.5 + w * 1.5 + vec2(t * 0.03, 0.0)) * 2.4;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  float e = 0.02;
  float h = mercH(p, t);
  vec2 g = vec2(mercH(p + vec2(e, 0.0), t) - h, mercH(p + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-g * 0.7 * uA, 1.0));
  float env = 0.5 + 0.5 * sin(dot(n.xy, vec2(2.7, 1.9)) * 2.6 + h * 3.4);
  env = pow(env, 1.5);
  vec3 H = normalize(normalize(vec3(-0.4, 0.55, 0.75)) + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), 110.0);
  vec3 col = getMappedColor(clamp(env, 0.0, 1.0));
  col *= 0.42 + 0.95 * env + uBass * 0.15;
  return col + spec * 0.85 * uB;
}`;

// Elevation-style isolines over a flowing height field: dim palette fill,
// anti-aliased lines, and a heavier line every fifth level.
const CONTOUR = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 w = vec2(fbm3(p * 0.5 + t * 0.03), fbm3(p * 0.5 - 5.0 - t * 0.025));
  float f = fbm3(p * 0.45 + w * 1.3 + vec2(0.0, t * 0.02));
  float levels = 14.0 * uA;
  float x = f * levels;
  float fw = max(fwidth(x), 1e-4);
  float d = abs(fract(x - 0.5) - 0.5) / fw;
  float line = 1.0 - smoothstep(0.0, 1.3 * uB, d);
  float major = 1.0 - smoothstep(0.0, 1.9, abs(fract(x / 5.0 - 0.5) - 0.5) * 5.0 / fw);
  vec3 fill = getMappedColor(clamp(f * 1.25 - 0.1, 0.0, 1.0));
  vec3 ink = getMappedColor(fract(f * 1.25 + 0.5));
  vec3 col = fill * 0.38;
  col = mix(col, ink * 1.15 + 0.1, line);
  col = mix(col, vec3(1.0), major * 0.55 * (0.7 + 0.3 * uMids));
  return col;
}`;

// Perspective tunnel: polar coordinates folded into rings and spokes that
// stream toward the viewer, with a twist and fog that deepens to the center.
const TUNNEL = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float r = max(length(q), 0.02);
  float a = atan(q.y, q.x);
  float depth = 1.0 / (r * uScale * 0.45);
  float z = depth * 1.15 * uB + t * 0.7;
  float twist = a / TAU * 8.0 + (depth * 0.18 + sin(t * 0.2) * 0.4) * uA;
  float rings = smoothstep(0.30, 0.50, abs(fract(z) - 0.5));
  float spokes = smoothstep(0.38, 0.5, abs(fract(twist) - 0.5));
  float v = fract(z * 0.5 + twist * 0.08);
  vec3 col = getMappedColor(v);
  col = mix(col, getMappedColor(fract(v + 0.5)), rings * 0.55);
  col *= 0.65 + 0.5 * (1.0 - rings) * (1.0 - spokes * 0.6);
  col *= smoothstep(0.0, 0.22, r) * (1.0 + uBass * 0.25);
  return col;
}`;

// The same flight as Tunnel, down a square corridor: the cross-section is a
// box (Chebyshev distance), so the walls, floor and ceiling each recede in
// perspective and the frames read as stepped rectangles. A lane of dashes
// runs along the floor to give the depth a rhythm.
const CORRIDOR = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float d = max(max(abs(q.x), abs(q.y)), 0.02);
  float depth = 1.0 / (d * uScale * 0.45);
  float z = depth * 1.15 * uB + t * 0.9;
  bool wall = abs(q.x) > abs(q.y);
  float lat = wall ? q.y / abs(q.x) : q.x / abs(q.y);
  float frame = smoothstep(0.38, 0.5, abs(fract(z) - 0.5));
  float v = fract(floor(z) * 0.11 + (wall ? 0.0 : 0.37) + lat * 0.06);
  vec3 col = getMappedColor(v);
  col = mix(col, getMappedColor(fract(v + 0.5)), frame * 0.6);
  float floorLane = (!wall && q.y > 0.0) ? 1.0 : 0.0;
  float dash = step(fract(z * 0.5 * uA), 0.5);
  float pill = floorLane * smoothstep(0.17, 0.13, abs(lat)) * dash;
  col = mix(col, mix(getMappedColor(0.98), vec3(1.0), 0.55), pill * 0.9);
  col *= 0.62 + 0.45 * (1.0 - frame);
  col *= smoothstep(0.0, 0.2, d) * (1.0 + uBass * 0.25);
  return col;
}`;

// A lit sphere with palette bands wrapping around it, turning slowly. The bands follow the sphere's longitude, so they bend
// toward the edge like stripes on a ball; the dark side and a rim light give it volume against a faint halo.
const GLOBE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float lon = atan(n.x, z) + t * 0.25;
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float v = fract(lon / TAU * 6.0 * uA * uScale + 0.12 * sin(lat * 3.0 + t * 0.3) + lat * 0.12);
    col = getMappedColor(v);
    float lit = max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0);
    col *= 0.22 + 0.95 * lit;
    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.3;
  } else {
    float halo = exp(-(r - 1.0) * 5.0);
    col = getMappedColor(0.02) * (0.55 - 0.3 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.32;
  }
  col *= 1.0 + uBass * 0.18;
  return col;
}`;

// A spiral funnel: arms twist down into the distance while rings stream toward the viewer, ending in a bright core.
const WORMHOLE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float r = max(length(q), 0.015);
  float a = atan(q.y, q.x);
  float depth = 1.0 / (r * uScale * 0.5);
  float arms = max(1.0, floor(3.0 * uA + 0.5));
  float spiral = a / TAU * arms + depth * 0.35 * uB - t * 0.5;
  float v = fract(spiral + (depth * 0.5 - t * 0.8) * 0.15);
  vec3 col = getMappedColor(v);
  float edge = smoothstep(0.35, 0.5, abs(fract(spiral + 0.5) - 0.5));
  col = mix(col, getMappedColor(fract(v + 0.5)), edge * 0.5);
  col *= 0.5 + 0.7 * (1.0 - edge * 0.5);
  float core = exp(-r * 6.0);
  col += core * mix(getMappedColor(0.95), vec3(1.0), 0.6) * (1.0 + uBass * 0.6);
  col *= smoothstep(0.0, 0.05, r) * 0.4 + 0.6;
  return col;
}`;

// The retro scene: a banded sun on the horizon over a perspective grid that streams toward the viewer.
const HORIZON = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float hy = -0.1;
  vec3 col;
  if (q.y > hy) {
    float dy = q.y - hy;
    float z = 1.0 / (dy * uScale * 0.9);
    float x = q.x * z;
    float lx = 0.5 - abs(fract(x * 0.6 * uA) - 0.5);
    float lz = 0.5 - abs(fract(z * 0.6 - t * 0.9) - 0.5);
    float wid = 0.03 + z * 0.004;
    float line = 1.0 - smoothstep(0.0, wid, min(lx, lz));
    float fog = smoothstep(0.0, 0.3, dy);
    col = mix(getMappedColor(0.05 + 0.12 * fog), getMappedColor(0.85), line * fog);
    col += getMappedColor(0.7) * exp(-dy * 7.0) * 0.45;
  } else {
    float h = hy - q.y;
    col = getMappedColor(clamp(0.55 - h * 0.55, 0.0, 0.9)) * (0.55 + 0.4 * (1.0 - clamp(h, 0.0, 1.0)));
    float sunY = hy - 0.3 * uB;
    float sd = length(q - vec2(0.0, sunY)) / (0.34 * uB);
    float sy = q.y - sunY;
    float cut = sy > 0.0 ? smoothstep(0.0, 0.08, fract(sy * 9.0 / uB - t * 0.15) - sy * 0.9 / uB) : 1.0;
    float sun = (1.0 - smoothstep(0.95, 1.0, sd)) * cut;
    col = mix(col, mix(getMappedColor(0.95), vec3(1.0), 0.25), sun);
    col += getMappedColor(0.8) * exp(-max(sd - 1.0, 0.0) * 3.0) * 0.18;
  }
  col *= 1.0 + uBass * 0.2;
  return col;
}`;

// The same shape drawn again and again: each copy a little smaller and shifted along a slowly turning direction, painted back
// to front, so a flat disc reads as a cone and a lobed one as a rosette or a shell. Every copy carries its own lit gradient.
const SHELLS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float count = clamp(floor(16.0 * uA + 0.5), 3.0, 40.0);
  float R = 1.2 / uScale;
  float reach = 0.8 * uB;
  float amp = 0.1 + 0.22 * (0.5 + 0.5 * sin(t * 0.35)) + uBass * 0.1;
  float twist = sin(t * 0.2) * 0.7;
  vec2 dir = vec2(cos(t * 0.15), sin(t * 0.15));
  vec3 col = getMappedColor(0.0) * 0.18;
  for (int k = 0; k < 40; k++) {
    if (float(k) >= count) break;
    float i = float(k);
    float f = i / max(count - 1.0, 1.0);
    float s = mix(1.0, 0.1, f);
    vec2 d = q - dir * f * reach * 0.5;
    float r = length(d);
    float ang = atan(d.y, d.x);
    float edge = R * s * (1.0 + amp * cos(6.0 * (ang + twist * f * 2.0)));
    if (r < edge) {
      float u = r / edge;
      vec3 shell = getMappedColor(clamp(mix(0.1, 0.92, f) + 0.05 * (1.0 - u), 0.0, 0.97));
      shell *= 0.75 + 0.35 * dot(d / max(edge, 0.001), dir) + 0.25 * (1.0 - u);
      shell = mix(shell, shell * 0.5, smoothstep(0.82, 1.0, u));
      col = shell * 1.25;
    }
  }
  return col;
}`;

// Thin lines only: rays out of the centre, nested squares and concentric rings at slightly different spacings, so where they cross
// they beat against each other into moire. Line width is held to about a pixel at any distance.
const LINEFIELD = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  q.y += sin(q.x * 2.2 + t * 0.4) * 0.12 * (uB - 0.4);
  float px = 2.0 / uSize.y;
  float r = max(length(q), 0.02);
  float a = atan(q.y, q.x);
  float n = max(floor(36.0 * uA + 0.5), 6.0);
  float fa = abs(fract(a / TAU * n) - 0.5);
  float lineA = smoothstep(0.5 - 1.4 * px / r * n / TAU, 0.5, fa);
  float f1 = 9.0 * uScale;
  float fs = abs(fract(max(abs(q.x), abs(q.y)) * f1 - t * 0.15) - 0.5);
  float lineS = smoothstep(0.5 - 1.4 * px * f1, 0.5, fs);
  float f2 = f1 * 1.06;
  float fr = abs(fract(r * f2 - t * 0.15) - 0.5);
  float lineR = smoothstep(0.5 - 1.4 * px * f2, 0.5, fr);
  float ink = clamp(lineA * 0.8 + lineS + lineR, 0.0, 1.0);
  vec3 bg = getMappedColor(0.0) * 0.12;
  vec3 fg = getMappedColor(clamp(0.35 + 0.45 * r, 0.0, 0.97));
  return mix(bg, fg, ink) * (1.0 + uBass * 0.4);
}`;

// The ball again, but covered in a grid of round dots that follow its longitude and latitude, so they bunch and flatten toward the edge.
const GLOBEDOTS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float lon = atan(n.x, z) + t * 0.25;
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lit = max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0);
    float N = max(floor(14.0 * uA * uScale + 0.5), 4.0);
    vec2 g = vec2(lon / TAU * N * 1.0, lat / 3.14159265 * N * 0.5);
    vec2 f = fract(g) - 0.5;
    float d = length(vec2(f.x * max(cos(lat), 0.2) * 2.0, f.y * 2.0)) * 0.5;
    float px = fwidth(d);
    float dotm = 1.0 - smoothstep(0.32 - px, 0.32 + px, d);
    float band = clamp(0.5 + lat / 3.14159265 + 0.06 * sin(lon * 2.0), 0.0, 0.97);
    col = mix(getMappedColor(0.0) * 0.15, getMappedColor(band), dotm);
    col *= 0.25 + 0.95 * lit;
    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.3;
  } else {
    float halo = exp(-(r - 1.0) * 5.0);
    col = getMappedColor(0.02) * (0.55 - 0.3 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.32;
  }
  col *= 1.0 + uBass * 0.18;
  return col;
}`;

// A wireframe ball: thin lines of longitude and latitude, one pixel wide at any size, lit on the near side.
const GLOBEWIRE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float lon = atan(n.x, z) + t * 0.25;
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lit = max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0);
    float N = max(floor(12.0 * uA * uScale + 0.5), 3.0);
    vec2 g = vec2(lon / TAU * N, lat / 3.14159265 * N * 0.5);
    vec2 d = abs(fract(g) - 0.5);
    vec2 w = fwidth(g) * 1.4;
    float lx = smoothstep(0.5 - w.x, 0.5, d.x);
    float ly = smoothstep(0.5 - w.y, 0.5, d.y);
    float ink = clamp(lx + ly, 0.0, 1.0);
    float band = clamp(0.4 + 0.5 * (lat / 3.14159265 + 0.5), 0.0, 0.97);
    col = mix(getMappedColor(0.0) * 0.1, getMappedColor(band), ink);
    lit = 0.5 + 0.7 * lit;
    col *= 0.25 + 0.95 * lit;
    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.3;
  } else {
    float halo = exp(-(r - 1.0) * 5.0);
    col = getMappedColor(0.02) * (0.55 - 0.3 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.32;
  }
  col *= 1.0 + uBass * 0.18;
  return col;
}`;

// An op-art ball: a checkerboard laid on longitude and latitude, so the squares bend with the surface.
const GLOBECHECK = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float lon = atan(n.x, z) + t * 0.25;
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lit = max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0);
    float N = max(floor(8.0 * uA * uScale + 0.5), 2.0);
    float cx = floor(lon / TAU * N * 2.0);
    float cy = floor(lat / 3.14159265 * N);
    float chk = mod(cx + cy, 2.0);
    col = mix(getMappedColor(0.12), getMappedColor(0.88), chk);
    col *= 0.25 + 0.95 * lit;
    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.3;
  } else {
    float halo = exp(-(r - 1.0) * 5.0);
    col = getMappedColor(0.02) * (0.55 - 0.3 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.32;
  }
  col *= 1.0 + uBass * 0.18;
  return col;
}`;

// One large soft glowing blob. Its edge slowly breathes and folds as a few sine waves around the rim drift against each other,
// and a halo bleeds out past it.
const ORB = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float r = length(q);
  float a = atan(q.y, q.x);
  float wob = sin(3.0 * a + t * 0.7) + 0.6 * sin(5.0 * a - t * 0.9) + 0.4 * sin(2.0 * a + t * 0.5);
  float R = (1.6 / uScale) * (1.0 + 0.16 * uA * wob + uBass * 0.08);
  float u = r / max(R, 0.05);
  vec3 col = getMappedColor(0.0) * 0.12;
  float halo = exp(-max(u - 1.0, 0.0) * (3.0 / max(uB, 0.2)));
  col += getMappedColor(0.55) * halo * 0.55;
  if (u < 1.0) {
    vec2 hl = q - vec2(-0.12, 0.14) * R;
    float core = 1.0 - clamp(length(hl) / R, 0.0, 1.0);
    vec3 body = getMappedColor(clamp(0.18 + 0.78 * pow(core, 0.8), 0.0, 0.97));
    float rim = smoothstep(0.7, 1.0, u);
    col = mix(body, getMappedColor(0.35) * 0.9, rim * 0.5) * (0.85 + 0.35 * core);
    col = mix(col, vec3(1.0), pow(core, 6.0) * 0.35);
  }
  return col * (1.0 + uBass * 0.25);
}`;

// Blocky colour domains in hard steps. Each block takes its colour from slowly drifting noise sampled at the block's centre, so the
// domains grow, merge and split like a cellular automaton (it is not a stepped simulation, which keeps it stateless), with a bright
// outline wherever neighbouring blocks differ.
const AUTOMATA = `
float autoIdx(vec2 c, float N, float t, float spd) {
  vec2 cc = (c + 0.5) / N;
  float f = fbm(cc * 2.4 + vec2(t * 0.05, -t * 0.04)) + 0.12 * sin(t * 0.25 + cc.x * 5.0);
  return floor(fract(f * 3.0 - t * 0.1 * spd) * 4.0);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(9.0 * uA * uScale + 0.5), 6.0);
  vec2 c = floor(q * N);
  vec2 f = fract(q * N);
  float spd = uB;
  float k = autoIdx(c, N, t, spd);
  vec3 col = getMappedColor(clamp(0.08 + k * 0.28, 0.0, 0.97));
  float edge = 0.0;
  float w = 0.16;
  if (autoIdx(c + vec2(-1.0, 0.0), N, t, spd) != k) edge = max(edge, 1.0 - smoothstep(0.0, w, f.x));
  if (autoIdx(c + vec2(1.0, 0.0), N, t, spd) != k) edge = max(edge, 1.0 - smoothstep(0.0, w, 1.0 - f.x));
  if (autoIdx(c + vec2(0.0, -1.0), N, t, spd) != k) edge = max(edge, 1.0 - smoothstep(0.0, w, f.y));
  if (autoIdx(c + vec2(0.0, 1.0), N, t, spd) != k) edge = max(edge, 1.0 - smoothstep(0.0, w, 1.0 - f.y));
  col = mix(col, mix(getMappedColor(0.93), vec3(1.0), 0.35), edge * 0.85);
  return col * (1.0 + uBass * 0.3);
}`;

// Branching growth: thin veins traced along the ridges of warped noise, mirrored left to right like an ink blot, and revealed from
// the centre outward by a front that breathes in and out.
const GROWTH = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec2 m = vec2(abs(q.x), q.y);
  float sc = 1.3 * uScale * uA;
  vec2 w = vec2(fbm(m * sc + vec2(t * 0.04, 3.1)), fbm(m * sc + vec2(7.3, -t * 0.035)));
  float n1 = fbm(m * sc * 1.7 + w * 2.2);
  float n2 = fbm(m * sc * 3.9 + w * 3.0 + 5.0);
  float px = 1.6 / uSize.y;
  float r1 = 1.0 - abs(2.0 * n1 - 1.0);
  float r2 = 1.0 - abs(2.0 * n2 - 1.0);
  float wd1 = fwidth(r1) * 1.5 + 0.004;
  float wd2 = fwidth(r2) * 1.2 + 0.003;
  float v1 = smoothstep(0.925 - wd1, 0.925 + wd1, r1);
  float v2 = smoothstep(0.945 - wd2, 0.945 + wd2, r2);
  float rad = length(m);
  float front = (0.7 + 1.0 * (0.5 + 0.5 * sin(t * 0.15 - 1.3))) * uB;
  float reveal = 1.0 - smoothstep(front - 0.25, front, rad);
  float tip = smoothstep(front - 0.45, front, rad);
  vec3 bg = getMappedColor(0.0) * 0.12;
  vec3 vein = getMappedColor(clamp(0.45 + 0.5 * (1.0 - tip), 0.0, 0.97));
  vec3 col = mix(bg, vein * 1.25, clamp(v1 + 0.8 * v2, 0.0, 1.0) * reveal);
  col += getMappedColor(0.8) * exp(-abs(rad - front) * 9.0) * 0.18;
  return col * (1.0 + uBass * 0.35);
}`;

// Growth drawn as ink on paper: the same mirrored branching veins, but dark on a pale ground, with a speckled edge where the
// front is still spreading.
const GROWTHINK = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec2 m = vec2(abs(q.x), q.y);
  float sc = 1.3 * uScale * uA;
  vec2 w = vec2(fbm(m * sc + vec2(t * 0.04, 3.1)), fbm(m * sc + vec2(7.3, -t * 0.035)));
  float n1 = fbm(m * sc * 1.7 + w * 2.2);
  float n2 = fbm(m * sc * 3.9 + w * 3.0 + 5.0);
  float r1 = 1.0 - abs(2.0 * n1 - 1.0);
  float r2 = 1.0 - abs(2.0 * n2 - 1.0);
  float wd1 = fwidth(r1) * 1.5 + 0.004;
  float wd2 = fwidth(r2) * 1.2 + 0.003;
  float v1 = smoothstep(0.925 - wd1, 0.925 + wd1, r1);
  float v2 = smoothstep(0.945 - wd2, 0.945 + wd2, r2);
  float rad = length(m);
  float front = (0.7 + 1.0 * (0.5 + 0.5 * sin(t * 0.15 - 1.3))) * uB;
  float reveal = 1.0 - smoothstep(front - 0.25, front, rad);
  float edgeZone = smoothstep(front - 0.5, front - 0.1, rad) * (1.0 - smoothstep(front - 0.05, front + 0.2, rad));
  float speck = step(0.82, hash21(floor(q * 260.0))) * edgeZone * (0.4 + 0.6 * vnoise(q * 14.0));
  vec3 paper = mix(vec3(0.96, 0.94, 0.9), getMappedColor(0.96), 0.12);
  vec3 ink = getMappedColor(clamp(0.12 + 0.4 * rad, 0.0, 0.6)) * 0.75;
  float cover = clamp(clamp(v1 + 0.8 * v2, 0.0, 1.0) * reveal + speck, 0.0, 1.0);
  vec3 col = mix(paper, ink, cover);
  return col * (1.0 - 0.06 * rad) * (1.0 + uBass * 0.1);
}`;

// A ring of translucent discs on pale paper that multiply where they cross, so the overlaps go deep and the cluster reads as a
// bloom. Every disc carries its own soft gradient and the whole ring turns slowly.
const DISCS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float n = clamp(floor(7.0 * uA + 0.5), 3.0, 12.0);
  float R = 1.0 / uScale;
  float rr = 0.72 * R * uB;
  vec3 col = mix(vec3(0.93, 0.91, 0.86), getMappedColor(0.95), 0.18);
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    if (fi >= n) break;
    float a = TAU * fi / n + t * 0.12;
    vec2 c = vec2(cos(a), sin(a)) * rr * (1.0 + 0.12 * sin(t * 0.4 + fi * 1.7));
    vec2 dd = q - c;
    float d = length(dd) / R;
    if (uC < 12.5) {
      float sides = max(floor(uC + 0.5), 3.0);
      float kk = TAU / sides;
      float aa = mod(atan(dd.y, dd.x) - a + kk * 0.5, kk) - kk * 0.5;
      d = length(dd) * cos(aa) / (R * cos(kk * 0.5));
    }
    float mask = 1.0 - smoothstep(0.96, 1.0, d);
    vec3 disc = getMappedColor(clamp(0.1 + 0.8 * fi / n, 0.0, 0.97));
    disc *= 0.6 + 0.5 * (1.0 - d * 0.7) + 0.2 * dot(normalize(q - c + 0.0001), vec2(cos(a), sin(a)));
    col *= mix(vec3(1.0), clamp(disc, 0.0, 1.0), 0.85 * mask);
  }
  return col * (1.0 + uBass * 0.12);
}`;

// A cratered, lit ball with two thin wireframe rings around it, tilted. The near half of each ring passes in front of the ball and
// the far half disappears behind it.
const PLANET = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.5 * uB;
  float th = -0.35 * uA + 0.08 * sin(t * 0.2);
  float cs = cos(th), sn = sin(th);
  vec2 rq = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
  float r = length(q) / R;
  vec3 col = getMappedColor(0.0) * (0.5 - 0.3 * min(length(q), 1.0));
  bool inside = r < 1.0;
  if (inside) {
    float z = sqrt(1.0 - r * r);
    vec3 nn = vec3(q / R, z);
    vec3 sp = vec3(rq / R, z);
    float lon = atan(sp.x, z) + t * 0.12;
    float lat = asin(clamp(sp.y, -1.0, 1.0));
    float h = fbm(vec2(lon * 2.2, lat * 3.0) * 1.4 * uScale);
    float crater = smoothstep(0.55, 0.62, fbm(vec2(lon * 4.0, lat * 6.0) * uScale + 3.0));
    float lit = max(dot(nn, normalize(vec3(-0.5, -0.45, 0.75))), 0.0);
    col = getMappedColor(clamp(0.25 + 0.55 * h - 0.12 * crater, 0.0, 0.97)) * (0.15 + 1.05 * lit);
    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.25;
  }
  return col * (1.0 + uBass * 0.2);
}`;

// Bright thin wires on black: lines running from the frame edges to the centre, crossed into an X, with rectangles that keep
// shrinking inward and pulses travelling along the wires.
const WIRES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float px = 2.0 / uSize.y;
  float r = max(length(q), 0.02);
  float a = atan(q.y, q.x);
  float n = max(floor(8.0 * uA + 0.5), 2.0) * 2.0;
  float fa = abs(fract(a / TAU * n + 0.5) - 0.5);
  float wireW = 1.5 * px / r * n / TAU;
  float wire = 1.0 - smoothstep(0.0, wireW, fa);
  float xl = abs(abs(q.x) - abs(q.y)) / 1.4142;
  float xw = 1.0 - smoothstep(0.0, 1.8 * px, xl);
  float m = max(abs(q.x), abs(q.y));
  float lv = log2(max(m, 0.01)) * (1.4 + uB) * uScale - t * 0.25;
  float rd = 0.5 - abs(fract(lv) - 0.5);
  float rect = 1.0 - smoothstep(0.0, 0.5 * fwidth(lv) + 0.004, rd);
  float pulse = 0.55 + 0.45 * sin(log2(r) * 5.0 * uScale - t * 2.5);
  float ink = clamp(wire * pulse * 0.9 + xw + rect * 0.85, 0.0, 1.0);
  vec3 fg = getMappedColor(clamp(0.45 + 0.45 * (1.0 - min(r, 1.0)), 0.0, 0.97));
  vec3 col = getMappedColor(0.0) * 0.1 + fg * ink * 1.15;
  col += getMappedColor(0.8) * exp(-r * 6.0) * 0.2;
  return col * (1.0 + uBass * 0.4);
}`;

// Tumbling blocks: a hexagon grid where every hexagon is split into three rhombi, lit light, middle and dark, so the grid reads as
// a field of cubes seen from a corner. Each block drifts through the palette on its own.
const ISOBLOCKS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(4.0 * uA * uScale + 0.5), 2.0);
  vec2 u = q * N;
  float W = 1.7320508;
  float rs = 1.5;
  vec2 g = vec2(W, 2.0 * rs);
  vec2 ia = floor(u / g);
  vec2 ib = floor(u / g - 0.5);
  float best = 1e20;
  vec2 pick = u;
  for (int dy = 0; dy <= 1; dy++) {
    for (int dx = 0; dx <= 1; dx++) {
      vec2 d = vec2(float(dx), float(dy));
      vec2 ca = (ia + d) * g;
      vec2 cb = (ib + d + 0.5) * g;
      float da = dot(u - ca, u - ca);
      float db = dot(u - cb, u - cb);
      if (da < best) { best = da; pick = ca; }
      if (db < best) { best = db; pick = cb; }
    }
  }
  vec2 d = u - pick;
  float ang = atan(d.y, d.x);
  float kf = clamp(floor(uC + 0.5), 3.0, 8.0);
  float face = floor(mod(ang + PI * 0.5 + 0.0001, TAU) / (TAU / kf));
  float h = hash21(pick + 7.0);
  float base = fract(h + t * 0.03 * uB);
  float fa = (face + 0.5) * (TAU / kf) - PI * 0.5;
  float tone = 0.32 + 0.68 * (0.5 + 0.5 * cos(fa - 2.356));
  vec3 col = getMappedColor(clamp(0.08 + 0.84 * base, 0.0, 0.97)) * (0.25 + 0.95 * tone);
  return col * (1.0 + uBass * 0.2);
}`;

// A few round colonies on a flat tinted ground. Each has a rough, spiky edge and a grainy body that thickens toward the rim, and
// they swell and shrink slowly as if growing in a dish.
const COLONY = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec3 ground = mix(getMappedColor(0.12), getMappedColor(0.3), 0.5) * 0.9;
  vec3 col = ground;
  float count = clamp(floor(3.0 * uA + 0.5), 1.0, 6.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi >= count) break;
    vec2 c = (vec2(hash21(vec2(fi, 3.7)), hash21(vec2(fi, 9.1))) - 0.5) * vec2(1.7, 1.0);
    vec2 d = q - c;
    float r = length(d);
    float a = atan(d.y, d.x);
    float grow = 0.5 + 0.5 * sin(t * 0.18 + fi * 2.1);
    float R = (0.18 + 0.38 * grow) * uB * (0.6 + 0.8 * hash21(vec2(fi, 1.3))) / max(uScale * 0.5, 0.4);
    float spikes = vnoise(vec2(a * 9.0, fi * 5.0 + t * 0.1)) + 0.5 * vnoise(vec2(a * 23.0, fi * 3.0));
    float edge = R * (0.82 + 0.3 * spikes);
    if (r < edge) {
      float u = r / edge;
      float grain = step(0.45, hash21(floor(d * 220.0 + fi * 31.0)));
      vec3 body = getMappedColor(clamp(0.45 + 0.35 * u, 0.0, 0.97));
      body *= 0.7 + 0.3 * grain + 0.25 * smoothstep(0.7, 1.0, u);
      col = mix(body, ground, smoothstep(0.93, 1.0, u) * 0.6);
    } else {
      col -= 0.04 * exp(-(r - edge) * 30.0);
    }
  }
  return clamp(col, 0.0, 1.0) * (1.0 + uBass * 0.15);
}`;

// Tiny pixel plants on a flat dark ground. Each cell may hold one; it grows a stem a step at a time, puts out leaves, opens a
// bright head, then wilts and starts again at its own point in the cycle. Stateless: age is just time plus the cell's own offset.
const SPROUTS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(4.5 * uA * uScale + 0.5), 4.0);
  vec2 g = q * N + vec2(0.0, 0.0);
  vec2 cell = floor(g);
  vec2 sub = floor(fract(g) * 8.0);
  float exists = step(0.5, hash21(cell + 3.3));
  float off = hash21(cell + 9.9);
  float age = fract(off + t * 0.07 * uB);
  vec3 col = getMappedColor(0.1) * 0.9;
  float speck = step(0.985, hash21(floor(g * 8.0) + 17.0));
  col += getMappedColor(0.5) * speck * 0.35;
  if (exists > 0.5) {
    float grow = clamp(age / 0.6, 0.0, 1.0);
    float wilt = smoothstep(0.85, 1.0, age);
    float top = floor(grow * 7.0);
    float x = sub.x, y = sub.y;
    float bright = 1.0 - wilt * 0.7;
    if (x == 3.0 && y <= top) col = getMappedColor(0.55) * bright;
    if ((x == 2.0 || x == 4.0) && (y == 2.0 || y == 4.0) && y < top && age > 0.2) col = getMappedColor(0.72) * bright;
    if (x == 3.0 && y == top && age > 0.3) col = mix(getMappedColor(0.97), vec3(1.0), 0.6) * (1.0 - wilt);
  }
  return col * (1.0 + uBass * 0.25);
}`;

// A disco ball: the ball is tiled in small flat mirrors, each lit by its own facing, with dark seams between and the odd tile
// flashing white as it catches the light.
const GLOBEMIRROR = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float lon = atan(n.x, z) + t * 0.25;
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float N = max(floor(9.0 * uA * uScale + 0.5), 5.0);
    vec2 g = vec2(lon / TAU * N * 2.0, lat / PI * N);
    vec2 cid = floor(g);
    vec2 f = fract(g);
    float h = hash21(cid + 5.0);
    float ln = (cid.x + 0.5) / (N * 2.0) * TAU - t * 0.25;
    float lt = ((cid.y + 0.5) / N - 0.5) * PI;
    vec3 tn = vec3(sin(ln) * cos(lt), sin(lt), cos(ln) * cos(lt));
    float lit = max(dot(tn, normalize(vec3(-0.5, -0.55, 0.7))), 0.0);
    col = getMappedColor(clamp(0.2 + 0.7 * h, 0.0, 0.97)) * (0.18 + 1.0 * lit);
    float spark = smoothstep(0.93, 1.0, 0.5 + 0.5 * sin(t * 1.6 + h * 40.0));
    col += vec3(1.0) * spark * 0.8 * z;
    float seam = smoothstep(0.0, 0.08, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    col *= mix(0.1, 1.0, seam);
    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.25;
  } else {
    float halo = exp(-(r - 1.0) * 5.0);
    col = getMappedColor(0.02) * (0.55 - 0.3 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.32;
  }
  return col * (1.0 + uBass * 0.2);
}`;

// Woven cloth: vertical and horizontal threads that pass over and under each other cell by cell, each thread with its own colour and
// a round profile, the whole weave rippling gently.
const MESHWEAVE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  q += 0.04 * (uB - 0.4) * vec2(sin(q.y * 3.0 + t * 0.4), sin(q.x * 3.0 + t * 0.3));
  float N = max(floor(3.0 * uA * uScale + 0.5), 3.0);
  vec2 g = q * N;
  vec2 id = floor(g);
  vec2 f = fract(g);
  float over = mod(id.x + id.y, 2.0);
  float pv = sin(f.x * PI);
  float ph = sin(f.y * PI);
  vec3 cv = getMappedColor(clamp(0.12 + 0.8 * hash21(vec2(id.x, 0.5)), 0.0, 0.97)) * (0.3 + 0.85 * pv);
  vec3 ch = getMappedColor(clamp(0.12 + 0.8 * hash21(vec2(0.5, id.y)), 0.0, 0.97)) * (0.3 + 0.85 * ph);
  vec3 col = over > 0.5 ? cv : ch;
  float edge = over > 0.5 ? min(f.x, 1.0 - f.x) : min(f.y, 1.0 - f.y);
  col *= 0.5 + 0.5 * smoothstep(0.0, 0.14, edge);
  return col * (1.0 + uBass * 0.2);
}`;

// Water drops on a window: round beads of different sizes that act as tiny lenses, each showing a flipped, brighter copy of the
// colours behind it with a bright glint, over a soft out-of-focus ground. The drops slide slowly downward.
const GLASSDROPS = `
vec3 dropLayer(vec2 q, float scale, float t, vec3 base, float size) {
  vec2 g = q * scale;
  g.y += t * 0.05 * scale * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g);
  vec3 col = base;
  vec2 h = hash22(id + 11.0);
  float exists = step(0.35, hash21(id + 3.0));
  vec2 c = 0.25 + 0.5 * h;
  float rad = (0.12 + 0.2 * hash21(id + 7.0)) * size;
  vec2 d = (f - c) / rad;
  float rr = length(d);
  if (exists > 0.5 && rr < 1.0) {
    float zz = sqrt(1.0 - rr * rr);
    vec3 n = vec3(d, zz);
    float refl = 0.5 + 0.5 * dot(n.xy, vec2(-0.6, 0.8));
    vec3 lens = getMappedColor(clamp(0.25 + 0.65 * (1.0 - refl) + 0.1 * n.y, 0.0, 0.97)) * (0.55 + 0.7 * zz);
    float glint = smoothstep(0.82, 1.0, dot(normalize(n), normalize(vec3(-0.45, 0.55, 0.7))));
    lens += vec3(1.0) * glint * 0.9;
    lens *= 0.85 + 0.15 * smoothstep(1.0, 0.85, rr);
    col = mix(lens, base * 0.6, smoothstep(0.88, 1.0, rr) * 0.7);
  }
  return col;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec3 base = getMappedColor(clamp(0.1 + 0.35 * fbm(q * 1.4 + vec2(t * 0.03, 0.0)), 0.0, 0.97)) * 0.55;
  float sc = max(1.3 * uA * uScale, 1.5);
  vec3 col = dropLayer(q, sc, t, base, uB);
  col = dropLayer(q + 3.7, sc * 1.7, t * 1.3, col, uB);
  return col * (1.0 + uBass * 0.15);
}`;

// Folded paper: the frame is cut into triangles, each lit as if tilted a different way, so the whole thing reads as a creased sheet.
// Each facet's tilt drifts slowly, so the creases shimmer.
const PRISMFOLD = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(2.2 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  vec2 id = floor(g);
  vec2 f = fract(g);
  if (mod(id.x + id.y, 2.0) > 0.5) f.x = 1.0 - f.x;
  float lower = step(f.x + f.y, 1.0);
  float h = hash21(id + lower * 17.3);
  float tilt = 0.5 + 0.5 * sin(t * 0.4 * uB + h * TAU);
  float tone = 0.3 + 0.95 * tilt;
  float pos = clamp(0.5 + 0.25 * (q.x + q.y) + 0.18 * (h - 0.5), 0.0, 1.0);
  vec3 col = getMappedColor(clamp(0.1 + 0.82 * pos, 0.0, 0.97)) * tone;
  float crease = min(abs(f.x + f.y - 1.0) * 0.7071, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
  col *= 0.7 + 0.3 * smoothstep(0.0, 0.05, crease);
  return col * (1.0 + uBass * 0.2);
}`;

// Pixel rain: columns of falling drops, each with its own speed and a fading tail, over a dark ground that is a little lighter at
// the foot. Quantised to a coarse grid so it reads as pixel art.
const CURTAINRAIN = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float N = max(floor(18.0 * uA * uScale + 0.5), 6.0);
  float M = N * uSize.y / uSize.x;
  vec2 pc = vec2(floor(uv.x * N), floor((1.0 - uv.y) * M));
  float col_h = hash21(vec2(pc.x, 7.7));
  float live = step(0.35, col_h);
  float speed = (0.12 + 0.3 * hash21(vec2(pc.x, 1.9))) * uB;
  float tail = 0.12 + 0.3 * hash21(vec2(pc.x, 4.4));
  float head = fract(hash21(vec2(pc.x, 2.2)) * 13.7 - t * speed);
  float yq = pc.y / M;
  float d = mod(yq - head + 1.0, 1.0);
  vec3 col = getMappedColor(0.03) * 0.7 + getMappedColor(0.2) * uv.y * 0.25;
  if (live > 0.5 && d < tail) {
    float k = 1.0 - d / tail;
    vec3 drop = getMappedColor(clamp(0.45 + 0.5 * k, 0.0, 0.97)) * (0.25 + 0.9 * k);
    if (d < 1.0 / M) drop = mix(getMappedColor(0.97), vec3(1.0), 0.6);
    col = drop;
  }
  if (yq < 1.5 / M) col += getMappedColor(0.55) * 0.15;
  return col * (1.0 + uBass * 0.3);
}`;

// Concentric, slightly squashed rings of dots. Each ring holds as many dots as fit around it, turns the opposite way to its
// neighbour, and a wave of swelling dot size runs outward across the rings, like an op-art lens.
const DOTRINGS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  q.x += 0.05 * sin(q.y * 2.0 + t * 0.3);
  float N = max(floor(5.0 * uA * uScale + 0.5), 5.0);
  float rr = length(q * vec2(1.0, 1.12));
  float ring = floor(rr * N);
  float rc = (ring + 0.5) / N;
  float na = max(floor(TAU * rc * N * 0.9), 6.0);
  float dir = mod(ring, 2.0) * 2.0 - 1.0;
  float a = atan(q.y, q.x) + dir * t * 0.08 + ring * 0.2;
  float k = fract(a / TAU * na);
  float dx = (k - 0.5) * (TAU * rc / na) * N;
  float dy = fract(rr * N) - 0.5;
  float dist = length(vec2(dx, dy));
  float pulse = 0.5 + 0.5 * sin(ring * 0.5 - t * 1.4);
  float rad = (0.16 + 0.3 * pulse) * uB;
  float dotm = 1.0 - smoothstep(rad - 0.07, rad + 0.07, dist);
  vec3 bg = getMappedColor(0.0) * 0.9;
  vec3 fg = getMappedColor(clamp(0.55 + 0.4 * pulse, 0.0, 0.97));
  vec3 col = mix(bg, fg, dotm);
  col += getMappedColor(0.7) * exp(-rr * 5.0) * 0.25 * (1.0 + uBass);
  return col;
}`;

// A glowing core with rings of tiny dots on orbits around it. Inner rings run faster than outer ones, alternate rings turn
// opposite ways, and the colour steps outward from ring to ring.
const ORBITS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float r = length(q);
  float a = atan(q.y, q.x);
  float rings = clamp(floor(10.0 * uA + 0.5), 4.0, 16.0);
  vec3 col = getMappedColor(0.0) * 0.8;
  col += mix(getMappedColor(0.85), vec3(1.0), 0.4) * exp(-r * 7.0) * (1.0 + uBass * 0.6);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    if (fi >= rings) break;
    float ri = (0.12 + fi * 0.07 * uB) * (1.0 + 0.02 * sin(t + fi));
    if (abs(r - ri) < 0.03) {
      float n = 8.0 + fi * 5.0;
      float om = (0.5 / (1.0 + fi * 0.35)) * (mod(fi, 2.0) * 2.0 - 1.0);
      float x = a / TAU * n + om * t * n * 0.15 + fi * 0.37;
      float ph = fract(x);
      float arc = (ph - 0.5) / n * TAU * ri;
      float d = length(vec2(arc, r - ri));
      float dotr = 0.009 + 0.005 * hash21(vec2(floor(x), fi));
      float m = 1.0 - smoothstep(dotr - 0.002, dotr + 0.003, d);
      col = mix(col, getMappedColor(clamp(0.1 + 0.85 * fi / rings, 0.0, 0.97)) * 1.3, m);
    }
  }
  return col;
}`;

// A starburst of thin spokes, each with its own length and a bead at the tip. The lengths pulse out of step with each other, and
// a warm core glows at the centre.
const URCHIN = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float px = 2.0 * max(uFit, 1.0) / uSize.y;
  float r = length(q);
  float a = atan(q.y, q.x);
  float n = max(floor(36.0 * uA + 0.5), 8.0);
  float k = floor(a / TAU * n + 0.5);
  float ac = k / n * TAU;
  float h = hash21(vec2(mod(k, n), 3.3));
  float L = (0.3 + 0.3 * h) * uB * (1.0 + 0.1 * sin(t * 1.6 + h * 6.0) + uBass * 0.15);
  vec2 dir = vec2(cos(ac), sin(ac));
  float along = dot(q, dir);
  float perp = length(q - dir * along);
  float line = (1.0 - smoothstep(px, px * 2.4, perp)) * step(0.03, along) * step(along, L);
  float bead = 1.0 - smoothstep(0.016, 0.02 + px, length(q - dir * L));
  vec3 col = getMappedColor(0.0) * 0.8;
  col = mix(col, getMappedColor(clamp(0.35 + 0.4 * along / max(L, 0.01), 0.0, 0.97)), line * 0.9);
  col = mix(col, getMappedColor(0.92), bead);
  col += mix(getMappedColor(0.75), vec3(1.0), 0.3) * exp(-r * 9.0) * (1.0 + uBass * 0.5);
  return col;
}`;

// A field of short hairline strokes, each leaning the way a slowly drifting noise field points at its spot, so the whole
// surface reads as combed or windswept. Colour follows the stroke direction.
const FLOWLINES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float S = max(floor(14.0 * uA * uScale + 0.5), 8.0);
  vec2 g = q * S;
  vec2 ci = floor(g);
  vec3 col = getMappedColor(0.0) * 0.6;
  float best = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = ci + vec2(float(i), float(j));
      vec2 hh = hash22(c + 4.1);
      vec2 cc = c + 0.5 + (hh - 0.5) * 0.7;
      float ang = (fbm3(cc / S * 1.3 * uB + vec2(t * 0.03, 0.0)) - 0.5) * TAU * 2.2;
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 pg = g - cc;
      float along = dot(pg, dir);
      float perp = abs(dot(pg, vec2(-dir.y, dir.x)));
      float hl = 1.15;
      float line = (1.0 - smoothstep(0.05, 0.11, perp)) * (1.0 - smoothstep(hl * 0.55, hl, abs(along)));
      if (line > best) {
        best = line;
        col = mix(getMappedColor(0.0) * 0.6, getMappedColor(clamp(0.15 + 0.8 * fract(ang / TAU + 0.5) , 0.0, 0.97)) * (0.7 + 0.5 * hh.x), line);
      }
    }
  }
  return col * (1.0 + uBass * 0.15);
}`;

// The moon: a ball covered in craters of three sizes, each with a bowl, a raised rim and a little ejecta, lit from the upper left so every
// bowl is dark on one side and its rim catches the light on the other. Large dark plains (maria) sit among brighter highlands, and the
// light fades to dark at the terminator. The surface turns slowly. The palette is read as brightness, so a grey palette gives the moon.
const GLOBECRATERS = `
float hs3(vec3 c) { return fract(sin(dot(c, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
// Height of the craters of one size at point p on the unit sphere: a bowl inside each rim, a raised ring at the rim, a soft apron outside.
float craterLayer(vec3 p, float sc, float seed) {
  vec3 x = p * sc;
  vec3 ci = floor(x);
  float h = 0.0;
  for (int k = 0; k < 27; k++) {
    vec3 c = ci + vec3(float(k % 3) - 1.0, float((k / 3) % 3) - 1.0, float(k / 9) - 1.0);
    float has = hs3(c + seed);
    if (has < 0.5) continue;
    vec3 cp = c + 0.5 + (vec3(hs3(c + 1.7), hs3(c + 3.1), hs3(c + 5.3)) - 0.5) * 0.7;
    float rad = 0.2 + 0.3 * hs3(c + 9.1);
    float d = length(x - cp) / rad;
    float bowl = d < 1.0 ? -(1.0 - d * d) * 0.5 : 0.0;
    float rim = 0.2 * exp(-pow((d - 1.02) * 5.0, 2.0));
    float apron = 0.05 * exp(-(d - 1.0) * 2.0) * step(1.0, d);
    h += (bowl + rim + apron) * rad;
  }
  return h;
}
float moonH(vec3 p, float k) {
  return craterLayer(p, 2.3 * k, 0.0) * 1.0 + craterLayer(p, 5.2 * k, 4.0) * 0.55 + craterLayer(p, 11.0 * k, 8.0) * 0.28 + fbm3(p.xy * 9.0 + p.z * 7.0) * 0.012;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float a = t * 0.05;
    vec3 pt = vec3(n.x * cos(a) + n.z * sin(a), n.y, -n.x * sin(a) + n.z * cos(a));
    float k = max(0.55, 0.45 + 0.55 * uA * uScale);
    float e = 0.012;
    vec3 T = normalize(cross(pt, vec3(0.0, 1.0, 0.001)));
    vec3 B = cross(pt, T);
    float h0 = moonH(pt, k), hT = moonH(normalize(pt + T * e), k), hB = moonH(normalize(pt + B * e), k);
    vec3 nb = normalize(n - (T * (hT - h0) + B * (hB - h0)) / e * 0.55);
    vec3 L = normalize(vec3(-0.55, -0.5, 0.62));
    float diff = clamp(dot(nb, L), 0.0, 1.0);
    float term = smoothstep(-0.08, 0.3, dot(n, L));
    float maria = smoothstep(0.5, 0.62, fbm3(pt.xy * 1.4 + pt.z * 0.9));
    float albedo = mix(0.82, 0.34, maria * 0.85) + h0 * 0.5;
    float lum = albedo * (0.03 + 1.05 * diff) * term;
    col = getMappedColor(clamp(0.04 + 0.9 * lum, 0.0, 0.97)) * (0.55 + 0.65 * lum);
    col *= 0.8 + 0.2 * z;
  } else {
    float halo = exp(-(r - 1.0) * 14.0);
    float star = step(0.9985, hash21(floor(q * 260.0)));
    col = getMappedColor(0.02) * (0.5 - 0.25 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.05 + vec3(1.0) * star * 0.6;
  }
  return col * (1.0 + uBass * 0.12);
}`;

// Contour lines on a ball: iso-lines of slowly drifting noise wrapped around the sphere, each band a different step through the
// palette, with dark between them.
const GLOBECONTOUR = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.74 * uB;
  float r = length(q) / R;
  vec3 col;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(q / R, z);
    float lon = atan(n.x, z) + t * 0.18;
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lit = max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0);
    float h = fbm3(vec2(lon * 1.1, lat * 2.2) * uA + vec2(t * 0.04, 0.0));
    float Nb = 9.0 * max(uScale * 0.5, 0.6);
    float f = fract(h * Nb);
    float line = smoothstep(0.3, 0.42, f) * smoothstep(0.7, 0.58, f);
    vec3 band = getMappedColor(clamp(fract(h * Nb * 0.17) * 0.95, 0.0, 0.97));
    col = mix(getMappedColor(0.0) * 0.5, band * 1.15, line) * (0.45 + 0.75 * lit);

    col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.22;
  } else {
    float halo = exp(-(r - 1.0) * 5.0);
    col = getMappedColor(0.02) * (0.55 - 0.3 * min(length(q), 1.0)) + getMappedColor(0.8) * halo * 0.3;
  }
  return col * (1.0 + uBass * 0.2);
}`;

// One large soft glass blob on a pale ground: a bean-shaped bevel that slowly changes shape, lit from the upper left, with a dark
// inner rim and a thin rainbow fringe where the surface tilts.
const PEARLBLOB = `
vec3 pearlShade(vec2 g, vec3 base, float fr) {
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 o = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = 1.0 + (float(c) - 1.0) * fr * 0.9;
    vec3 n = normalize(vec3(-g * k * 8.0, 1.0));
    o[c] = base[c] * (0.8 + 0.4 * dot(n, L));
  }
  return o;
}
vec3 pastel(vec3 c) { return mix(c, vec3(1.0), 0.38); }
vec3 paleGround() { return mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.12); }

float HF(vec2 q, float t, float morph, float size) {
  vec2 w = q + morph * vec2(0.11 * sin(q.y * 3.2 + t * 0.3) + 0.06 * sin(q.y * 6.1 - t * 0.5), 0.1 * sin(q.x * 2.7 - t * 0.4) + 0.05 * sin(q.x * 5.3 + t * 0.35));
  float R = 0.5 * size;
  float x = clamp(1.0 - dot(w, w) / (R * R), 0.0, 1.0);
  return (1.0 - (1.0 - x) * (1.0 - x)) * 0.4;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float size = uB / max(uScale * 0.5, 0.5);
  vec2 e = vec2(0.006, 0.0);
  float h = HF(q, t, uA, size);
  vec2 g = vec2(HF(q + e.xy, t, uA, size) - HF(q - e.xy, t, uA, size), HF(q + e.yx, t, uA, size) - HF(q - e.yx, t, uA, size)) / (2.0 * e.x);
  vec3 ground = paleGround();
  float sh = HF(q + vec2(0.05, -0.06), t, uA, size);
  vec3 col = ground * (1.0 - 0.16 * smoothstep(0.0, 0.25, sh * 2.0));
  if (h > 0.0) {
    float pos = 0.5 + 0.5 * sin(q.x * 2.2 + q.y * 1.6 + t * 0.2);
    vec3 base = pastel(getMappedColor(clamp(0.15 + 0.7 * pos, 0.0, 0.97)));
    vec3 body = pearlShade(g, base, 1.0);
    body = mix(base * 0.35, body, smoothstep(0.0, 0.05, h));
    col = mix(col, body, smoothstep(0.0, 0.01, h));
  }
  return col * (1.0 + uBass * 0.06);
}`;

// Nested rounded squares like stacked embossed plates: each ring is a raised, bevelled step in its own pastel, and the whole stack
// slowly breathes inward.
const SQUIRCLES = `
vec3 pearlShade(vec2 g, vec3 base, float fr) {
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 o = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = 1.0 + (float(c) - 1.0) * fr * 0.9;
    vec3 n = normalize(vec3(-g * k * 8.0, 1.0));
    o[c] = base[c] * (0.8 + 0.4 * dot(n, L));
  }
  return o;
}
vec3 pastel(vec3 c) { return mix(c, vec3(1.0), 0.38); }
vec3 paleGround() { return mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.12); }

float HF(vec2 q, float t, float N, float depth) {
  vec2 a = abs(q);
  float d = pow(pow(a.x, 4.0) + pow(a.y, 4.0), 0.25);
  float f = fract(d * N - t * 0.08);
  return smoothstep(0.0, 0.35, f) * (1.0 - smoothstep(0.65, 1.0, f)) * 0.12 * depth;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = clamp(floor(1.6 * uA * uScale + 0.5), 3.0, 16.0);
  vec2 e = vec2(0.004, 0.0);
  vec2 g = vec2(HF(q + e.xy, t, N, uB) - HF(q - e.xy, t, N, uB), HF(q + e.yx, t, N, uB) - HF(q - e.yx, t, N, uB)) / (2.0 * e.x);
  vec2 a = abs(q);
  float d = pow(pow(a.x, 4.0) + pow(a.y, 4.0), 0.25);
  float idx = floor(d * N - t * 0.08);
  vec3 base = pastel(getMappedColor(clamp(0.1 + 0.8 * fract(idx * 0.173), 0.0, 0.97)));
  return pearlShade(g, base, 1.0) * (1.0 + uBass * 0.06);
}`;

// A field of rounded organic cells on a pale ground, each its own pastel with a soft bevel, drifting a little so they nudge each
// other. Overlaps merge into the taller cell.
const SOFTCELLS = `
vec3 pearlShade(vec2 g, vec3 base, float fr) {
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 o = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = 1.0 + (float(c) - 1.0) * fr * 0.9;
    vec3 n = normalize(vec3(-g * k * 8.0, 1.0));
    o[c] = base[c] * (0.8 + 0.4 * dot(n, L));
  }
  return o;
}
vec3 pastel(vec3 c) { return mix(c, vec3(1.0), 0.38); }
vec3 paleGround() { return mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.12); }

float cellRad(vec2 c) { return 0.62 + 0.4 * hash21(c + 9.0); }
float dome(float x) { return 1.0 - (1.0 - x) * (1.0 - x); }
vec2 cellPos(vec2 c, float t) {
  vec2 hh = hash22(c + 3.0);
  return c + 0.5 + (hh - 0.5) * 0.7 + 0.22 * vec2(sin(t * 0.4 + hh.x * 6.0), cos(t * 0.35 + hh.y * 6.0));
}
float HF(vec2 q, float t, float N, float depth) {
  vec2 g = q * N;
  vec2 id = floor(g);
  float f = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(float(i), float(j));
      float d = length(g - cellPos(c, t));
      float rad = cellRad(c);
      f = max(f, dome(clamp(1.0 - d / rad, 0.0, 1.0)));
    }
  }
  return f * 0.25 * depth;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(0.9 * uA * uScale + 0.5), 2.0);
  vec2 e = vec2(0.004, 0.0);
  float h = HF(q, t, N, uB);
  vec2 g = vec2(HF(q + e.xy, t, N, uB) - HF(q - e.xy, t, N, uB), HF(q + e.yx, t, N, uB) - HF(q - e.yx, t, N, uB)) / (2.0 * e.x);
  vec2 gp = q * N;
  vec2 id = floor(gp);
  float best = 0.0;
  vec2 bc = id;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(float(i), float(j));
      float v = dome(clamp(1.0 - length(gp - cellPos(c, t)) / cellRad(c), 0.0, 1.0));
      if (v > best) { best = v; bc = c; }
    }
  }
  vec3 ground = paleGround();
  vec3 base = pastel(getMappedColor(clamp(0.1 + 0.8 * hash21(bc + 1.7), 0.0, 0.97)));
  vec3 body = pearlShade(g, base, 1.0);
  return mix(ground, body, smoothstep(0.0, 0.03, h)) * (1.0 + uBass * 0.06);
}`;

// Rounded capsules mirrored across a grid so they pair up and pinch like an hourglass, each a raised pastel bevel on a pale ground.
// The pinch of every row breathes at its own pace.
const LOZENGES = `
vec3 pearlShade(vec2 g, vec3 base, float fr) {
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 o = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = 1.0 + (float(c) - 1.0) * fr * 0.9;
    vec3 n = normalize(vec3(-g * k * 8.0, 1.0));
    o[c] = base[c] * (0.8 + 0.4 * dot(n, L));
  }
  return o;
}
vec3 pastel(vec3 c) { return mix(c, vec3(1.0), 0.38); }
vec3 paleGround() { return mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.12); }

float sdRB(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
float HF(vec2 q, float t, float N, float pinch) {
  vec2 g = q * N;
  vec2 id = floor(g);
  vec2 p = abs(fract(g) - 0.5);
  float wob = 0.62 + 0.38 * sin(t * 0.4 + id.y * 0.8) * pinch;
  float sd = sdRB(p, vec2(0.46 * wob, 0.47), 0.3);
  float x = clamp(-sd * 4.0, 0.0, 1.0);
  return (1.0 - (1.0 - x) * (1.0 - x)) * 0.2;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(1.1 * uA * uScale + 0.5), 2.0);
  vec2 e = vec2(0.004, 0.0);
  float h = HF(q, t, N, uB);
  vec2 g = vec2(HF(q + e.xy, t, N, uB) - HF(q - e.xy, t, N, uB), HF(q + e.yx, t, N, uB) - HF(q - e.yx, t, N, uB)) / (2.0 * e.x);
  vec2 id = floor(q * N);
  vec3 base = pastel(getMappedColor(clamp(0.12 + 0.76 * fract(id.x * 0.21 + id.y * 0.37 + 0.3 * hash21(id)), 0.0, 0.97)));
  vec3 body = pearlShade(g, base, 1.0);
  return mix(paleGround(), body, smoothstep(0.0, 0.01, h)) * (1.0 + uBass * 0.06);
}`;

// Overlapping pearly scales: rows of round domes, every other row shifted half a step, each row lapping over the one below.
// Every scale is its own pastel with a soft bevel and a thin rainbow fringe; the crisp overlaps read as the scale edges.
const SCALES = `
vec3 pearlShade(vec2 g, vec3 base, float fr) {
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 o = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = 1.0 + (float(c) - 1.0) * fr * 0.9;
    vec3 n = normalize(vec3(-g * k * 8.0, 1.0));
    o[c] = base[c] * (0.8 + 0.4 * dot(n, L));
  }
  return o;
}
vec3 pastel(vec3 c) { return mix(c, vec3(1.0), 0.38); }
vec3 paleGround() { return mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.12); }

float dome(float x) { return 1.0 - (1.0 - x) * (1.0 - x); }
vec3 topScale(vec2 g) {
  float jb = floor(g.y * 2.0);
  for (int dj = 2; dj >= -2; dj--) {
    float j = jb + float(dj);
    float off = 0.5 * mod(j, 2.0);
    float i = floor(g.x - off + 0.5);
    vec2 c = vec2(i + off, 0.5 * j);
    float d = length(g - c);
    if (d < 0.62) return vec3(dome(1.0 - d / 0.62), c);
  }
  return vec3(0.0);
}
float HF(vec2 g, float depth) { return topScale(g).x * 0.2 * depth; }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  q.y += t * 0.02;
  float N = max(floor(1.6 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  vec2 e = vec2(0.01, 0.0);
  vec2 gr = vec2(HF(g + e.xy, uB) - HF(g - e.xy, uB), HF(g + e.yx, uB) - HF(g - e.yx, uB)) / (2.0 * e.x * N);
  vec3 s = topScale(g);
  vec3 base = pastel(getMappedColor(clamp(0.1 + 0.8 * fract(s.z * 0.11 + 0.15 * hash21(s.yz) + 0.3 * sin(t * 0.1 + s.y * 0.3)), 0.0, 0.97)));
  return pearlShade(gr, base, 1.0) * (1.0 + uBass * 0.06);
}`;

// Fine radial lines in rainbow pastels on a pale ground. Two sets of rays turn slowly against each other so they beat into
// moire, and the lines bow gently as they run out from the centre.
const PAPERWIRES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float px = 2.0 * max(uFit, 1.0) / uSize.y;
  float r = max(length(q), 0.02);
  float a = atan(q.y, q.x) + 0.06 * uB * sin(r * 5.0 - t * 0.5);
  float n = max(floor(max(floor(70.0 * uA + 0.5), 20.0) * uFit + 0.5), 6.0);
  vec3 col = mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.1);
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float nn = n + fk * 3.0;
    float ak = a + fk * t * 0.02 * (fk * 2.0 - 1.0 + 0.0);
    float f = abs(fract(ak / TAU * nn) - 0.5);
    float w = 1.2 * px / r * nn / TAU;
    float line = 1.0 - smoothstep(0.0, w, 0.5 - f);
    vec3 lc = mix(getMappedColor(clamp(fract(ak / TAU + r * 0.4 + t * 0.03 + fk * 0.2) * 0.95, 0.0, 0.97)), vec3(0.45), 0.1);
    col = mix(col, lc, line * 0.75);
  }
  return col * (1.0 + uBass * 0.05);
}`;

// Soft pastel mazes and spots: three waves at sixty degrees to each other add up to a Turing-like pattern of stripes that break
// into blobs, warped by slow noise, with a soft bevel on every ridge.
const PASTELMAZE = `
vec3 pearlShade(vec2 g, vec3 base, float fr) {
  vec3 L = normalize(vec3(-0.5, 0.6, 0.7));
  vec3 o = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float k = 1.0 + (float(c) - 1.0) * fr * 0.9;
    vec3 n = normalize(vec3(-g * k * 8.0, 1.0));
    o[c] = base[c] * (0.8 + 0.4 * dot(n, L));
  }
  return o;
}
vec3 pastel(vec3 c) { return mix(c, vec3(1.0), 0.38); }
vec3 paleGround() { return mix(vec3(0.97, 0.96, 0.99), getMappedColor(0.0), 0.12); }

float dome(float x) { return 1.0 - (1.0 - x) * (1.0 - x); }
float Pat(vec2 q, float t, float k) {
  vec2 w = q + 0.12 * vec2(fbm3(q * 1.3 + vec2(t * 0.03, 0.0)) - 0.5, fbm3(q * 1.3 + vec2(7.1, -t * 0.03)) - 0.5) * 3.0;
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float an = float(i) * 1.0471976 + 0.3;
    s += cos(k * dot(w, vec2(cos(an), sin(an))) + t * 0.15 * (float(i) - 1.0));
  }
  return s;
}
float HF(vec2 q, float t, float k, float depth) {
  return dome(smoothstep(-1.0, 0.1, Pat(q, t, k))) * 0.2 * depth;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float k = max(5.0 * uA * uScale, 6.0);
  vec2 e = vec2(0.005, 0.0);
  float h = HF(q, t, k, uB);
  vec2 g = vec2(HF(q + e.xy, t, k, uB) - HF(q - e.xy, t, k, uB), HF(q + e.yx, t, k, uB) - HF(q - e.yx, t, k, uB)) / (2.0 * e.x);
  float s = Pat(q, t, k);
  vec3 base = pastel(getMappedColor(clamp(0.5 + 0.3 * q.x - 0.25 * q.y + 0.04 * s, 0.05, 0.95)));
  vec3 body = pearlShade(g * 0.4, base, 1.0);
  vec3 ground = paleGround();
  return mix(ground, body, smoothstep(0.1, 0.5, h / (0.2 * max(uB, 0.1)))) * (1.0 + uBass * 0.06);
}`;

// Blobs that divide: pairs of metaballs pull apart and rejoin, with a stretching neck between them as they separate, glowing
// against a dark ground.
const METASPLIT = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float f = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 base = vec2(cos(fi * 2.1 + t * 0.1), sin(fi * 2.7 + t * 0.13)) * 0.5;
    float sep = (0.1 + 0.22 * (0.5 + 0.5 * sin(t * 0.5 + fi * 2.0))) * uA;
    vec2 dir = vec2(cos(t * 0.2 + fi), sin(t * 0.2 + fi));
    float r = 0.13 * uB;
    vec2 d1 = q - (base + dir * sep);
    vec2 d2 = q - (base - dir * sep);
    f += r * r / max(dot(d1, d1), 1e-4) + r * r / max(dot(d2, d2), 1e-4);
  }
  vec3 col = getMappedColor(0.0) * 0.8 + getMappedColor(0.55) * smoothstep(0.2, 1.0, f) * 0.35;
  float body = smoothstep(0.9, 1.1, f);
  vec3 inner = getMappedColor(clamp(0.3 + 0.6 * min((f - 1.0) * 0.4, 1.0), 0.0, 0.97));
  col = mix(col, inner, body);
  col += getMappedColor(0.9) * exp(-abs(f - 1.0) * 6.0) * 0.35;
  return col * (1.0 + uBass * 0.2);
}`;

// Layered paper-cut landscape: bands of colour stacked from far to near, each with its own wavy edge that casts a soft shadow on
// the layer behind it.
const STRATA = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float L = max(floor(clamp(floor(5.0 * uA + 0.5), 3.0, 9.0) * uFit + 0.5), 2.0); // thinner layers, so more of them fill the frame
  vec3 col = getMappedColor(0.96) * 0.95;
  for (int k = 0; k < 27; k++) {
    float fk = float(k), fw = fk / uFit;
    if (fk >= L) break;
    float yk = -0.6 + fk * (1.5 / L) + 0.1 / uFit * uB * sin(q.x * uFit * (1.6 + fw * 0.5) + fk * 1.7 + t * 0.15 * (1.0 + fw * 0.2));
    float sh = (1.0 - smoothstep(0.0, 0.07 / uFit, yk - q.y)) * step(q.y, yk);
    col *= 1.0 - 0.38 * sh;
    if (q.y >= yk) col = getMappedColor(clamp(0.1 + 0.8 * fk / L, 0.0, 0.97)) * (0.9 + 0.15 * fk / L);
  }
  return col * (1.0 + uBass * 0.08);
}`;

// Water ripples from two sources that interfere: expanding rings that fade with distance, lit from one side so each crest
// catches a highlight, over a dark pool.
const RIPPLES = `
float hf(vec2 q, float t, float k) {
  float h = 0.0;
  for (int i = 0; i < 2; i++) {
    vec2 c = vec2((float(i) * 2.0 - 1.0) * 0.35, 0.05 * sin(t * 0.2 + float(i)));
    float r = length(q - c);
    h += sin(k * r - t * 2.0) * exp(-r * 1.4);
  }
  return h * 0.05;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float k = 10.0 + 14.0 * uA;
  vec2 e = vec2(0.005, 0.0);
  float h = hf(q, t, k);
  vec2 g = vec2(hf(q + e.xy, t, k) - hf(q - e.xy, t, k), hf(q + e.yx, t, k) - hf(q - e.yx, t, k)) / (2.0 * e.x);
  vec3 n = normalize(vec3(-g * uB * 1.2, 1.0));
  vec3 L = normalize(vec3(-0.5, -0.6, 0.65));
  float lit = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
  vec3 base = getMappedColor(clamp(0.3 + 4.0 * h, 0.05, 0.9));
  vec3 col = base * (0.3 + 0.9 * lit) + getMappedColor(0.97) * spec * 0.7;
  return col * (1.0 + uBass * 0.2);
}`;

// Broken glass: the frame split into irregular flat shards, each lit to its own tone with a sweep of palette colour across the
// whole, and thin bright cracks where they meet. The shards drift slightly so the cracks shimmer.
const SHARDS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(1.6 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  vec2 id = floor(g);
  float d1 = 1e9, d2 = 1e9;
  vec2 c1 = id;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(float(i), float(j));
      vec2 hh = hash22(c + 6.0);
      vec2 pt = c + 0.5 + 0.42 * sin(t * 0.25 + hh * 6.2831 + vec2(0.0, 1.5));
      float d = length(g - pt);
      if (d < d1) { d2 = d1; d1 = d; c1 = c; }
      else if (d < d2) { d2 = d; }
    }
  }
  float hsh = hash21(c1 + 2.0);
  float tone = 0.45 + 0.65 * hsh;
  vec3 col = getMappedColor(clamp(0.1 + 0.8 * (0.5 * hsh + 0.5 * (0.5 + 0.3 * q.x + 0.2 * q.y)), 0.0, 0.97)) * tone;
  float crack = 1.0 - smoothstep(0.0, 0.07 * uB, d2 - d1);
  col = mix(col, vec3(1.0), crack * 0.75);
  return col * (1.0 + uBass * 0.15);
}`;

// A fly-eye array: a grid of round lenses, each magnifying and flipping the colour field behind it, with a dark rim and a bright
// glint, over a dimmed copy of the same field.
const LENSES = `
vec3 baseField(vec2 qq, float t) {
  return getMappedColor(clamp(0.5 + 0.4 * sin(qq.x * 3.0 + t * 0.3) * cos(qq.y * 2.4 - t * 0.2) + 0.12 * sin(qq.x * 7.0 + qq.y * 5.0), 0.03, 0.97));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(1.4 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float r = length(f);
  vec3 col = baseField(q, t) * 0.5;
  if (r < 0.46) {
    float rr = r / 0.46;
    vec2 qs = (id + 0.5) / N - f * uB * 1.4 / N;
    col = baseField(qs, t) * (0.85 + 0.35 * (1.0 - rr));
    col *= 1.0 - 0.55 * smoothstep(0.82, 1.0, rr);
    col += vec3(1.0) * smoothstep(0.12, 0.0, length(f - vec2(-0.14, -0.14))) * 0.8;
  }
  return col * (1.0 + uBass * 0.1);
}`;

// Rows of glossy spheres on black whose sizes swell and shrink in waves that roll across the grid, so the field looks like a
// bubble fountain. The palette runs across each ball like a rainbow.
const BUBBLES = `
// A glossy ball seen from the front: the palette runs across its surface like a rainbow, lit from the upper left with a glint.
vec3 glossBall(vec2 d, float r, float ang, float shift) {
  vec2 u = d / r;
  float z = sqrt(max(1.0 - dot(u, u), 0.0));
  vec3 n = vec3(u, z);
  float v = 0.5 + 0.5 * dot(u, vec2(cos(ang), sin(ang)));
  vec3 base = getMappedColor(clamp(0.06 + 0.88 * fract(v * 0.9 + shift), 0.0, 0.97));
  float lit = max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  vec3 col = base * (0.35 + 0.85 * lit);
  col += vec3(1.0) * pow(max(dot(n, normalize(vec3(-0.45, 0.55, 0.7) + vec3(0.0, 0.0, 1.0))), 0.0), 60.0) * 0.8;
  col += getMappedColor(0.9) * pow(1.0 - z, 3.0) * 0.25;
  return col;
}

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(2.0 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  vec2 id = floor(g);
  vec3 col = getMappedColor(0.0) * 0.25;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = id + vec2(float(i), float(j));
      float w = 0.5 + 0.5 * sin(c.y * 0.7 + c.x * 0.35 - t * 0.9 * uB);
      float r = 0.08 + 0.42 * w;
      vec2 d = g - (c + 0.5);
      if (length(d) < r) col = glossBall(d, r, 1.2 + c.x * 0.2, hash21(c) * 0.3 + 0.1 * w);
    }
  }
  return col * (1.0 + uBass * 0.15);
}`;

// A neat grid of mirror balls on black, each its own colour: small flat facets, each lit by which way it faces, with the odd one
// flashing white as it catches the light.
const DISCOBALLS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(1.4 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  vec2 id = floor(g);
  vec2 d = fract(g) - 0.5;
  float R = 0.42 * uB;
  float h = hash21(id + 4.0);
  vec3 col = getMappedColor(0.0) * 0.25;
  float r = length(d) / R;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(d / R, z);
    float lon = atan(n.x, z) + t * 0.3 * (0.5 + h);
    float lat = asin(clamp(n.y, -1.0, 1.0));
    vec2 fg = vec2(lon / 6.2831 * 14.0, lat / 3.14159 * 7.0);
    vec2 fi = floor(fg);
    float fh = hash21(fi + id * 7.0);
    vec3 base = getMappedColor(clamp(0.1 + 0.8 * fract(h + 0.25 * fh), 0.0, 0.97));
    float lit = max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
    col = base * (0.25 + 0.95 * lit * (0.6 + 0.4 * fh));
    col += vec3(1.0) * smoothstep(0.94, 1.0, 0.5 + 0.5 * sin(t * 1.7 + fh * 40.0 + h * 9.0)) * 0.8 * z;
    vec2 ff = fract(fg);
    col *= mix(0.2, 1.0, smoothstep(0.0, 0.1, min(min(ff.x, 1.0 - ff.x), min(ff.y, 1.0 - ff.y))));
  }
  return col * (1.0 + uBass * 0.15);
}`;

// Loud interlocked rings on white: a grid of tilted loops, each a tube shaded round and filled with a rainbow that runs around it,
// with neighbouring loops hooked through each other.
const CHAINS = `
vec4 loop(vec2 d, float rad, float tube, float ang, float flip) {
  float r = length(d);
  float k = abs(r - rad) / tube;
  if (k >= 1.0) return vec4(0.0);
  float z = sqrt(1.0 - k * k);
  float a = atan(d.y, d.x);
  vec3 n = vec3(normalize(d) * (r - rad) / tube, z);
  vec3 base = getMappedColor(clamp(0.06 + 0.88 * fract(a / 6.2831 * 1.0 + ang + flip * 0.5), 0.0, 0.97));
  float lit = max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  vec3 col = base * (0.35 + 0.85 * lit) + vec3(1.0) * pow(max(dot(n, normalize(vec3(-0.45, 0.55, 1.7))), 0.0), 40.0) * 0.6;
  return vec4(col, 1.0);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(1.1 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N;
  g.y += t * 0.04;
  vec3 col = vec3(0.97, 0.97, 0.98);
  vec2 id = floor(g);
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    vec2 off = fl * vec2(0.5, 0.5);
    vec2 gg = g - off;
    vec2 cid = floor(gg);
    vec2 d = gg - (cid + 0.5);
    float rad = 0.34 * uB;
    float ang = hash21(cid + fl * 5.0) * 0.5 + t * 0.05;
    vec4 L = loop(d * vec2(1.0, 1.25 - 0.5 * fl), rad, 0.13, ang, fl);
    if (L.a > 0.0) col = mix(col, L.rgb, 1.0);
  }
  return col * (1.0 + uBass * 0.05);
}`;

// Hundreds of fine horizontal bands, each its own step on the palette, slowly drifting up and down. Wide soft gradients show through
// where neighbouring bands agree, and bright hairlines where they don't.
const GRADSTRIPES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float N = max(floor(40.0 * uA * uScale + 0.5), 12.0);
  float row = floor(uv.y * N);
  float h = hash21(vec2(row, 3.0));
  float slow = fbm3(vec2(uv.y * 2.2 + t * 0.03 * uB, 1.7));
  float v = fract(slow * 1.6 + 0.12 * h + 0.5 * uv.x * 0.0);
  float wave = 0.5 + 0.5 * sin(uv.x * 3.0 + row * 0.4 + t * 0.3 * uB);
  vec3 col = getMappedColor(clamp(0.08 + 0.84 * mix(v, fract(v + 0.35), step(0.8, h)), 0.0, 0.97));
  col *= 0.55 + 0.55 * mix(1.0, wave, 0.35 + 0.3 * h);
  float edge = smoothstep(0.0, 0.12, fract(uv.y * N));
  col *= 0.8 + 0.2 * edge;
  return col * (1.0 + uBass * 0.15);
}`;

// The sound as bars: low notes on the left to high on the right, each bar a step on the palette with a glowing round top and a
// faint reflection. Draws the live sound when there is some, and a moving stand-in when there is not.
const SPECBARS = `
// The live sound, or a moving stand-in when none is arriving, so these look alive on their own.
float specAt(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 31.0;
  int i0 = int(floor(i));
  float live = mix(uSpec[i0], uSpec[min(i0 + 1, 31)], fract(i));
  float demo = (0.5 + 0.5 * sin(x * 9.0 + t * 1.1)) * (0.55 + 0.45 * sin(x * 23.0 - t * 1.7)) * (1.0 - 0.55 * x) * 0.9 + 0.08;
  return mix(demo, live, uSpecOn);
}
float waveAt(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 63.0;
  int i0 = int(floor(i));
  float live = mix(uWave[i0], uWave[min(i0 + 1, 63)], fract(i));
  float demo = 0.5 * sin(x * 18.0 + t * 2.0) * sin(x * 3.0 - t * 0.6) + 0.25 * sin(x * 41.0 - t * 3.1);
  return mix(demo, live, uSpecOn);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  float n = max(floor(clamp(floor(24.0 * uA + 0.5), 6.0, 32.0) * uFit + 0.5), 4.0); // the whole sound always fits, in wider or narrower bars
  float idx = floor(uv.x * n);
  float fx = fract(uv.x * n);
  float v = 0.0;
  for (int k = 0; k < 4; k++) v += specAt((idx + (float(k) + 0.5) / 4.0) / n, t) * 0.25;
  float h = clamp(v * 0.8 * uB, 0.02, 0.95);
  float y = 1.0 - uv.y;
  vec3 col = getMappedColor(0.0) * 0.35;
  float gap = smoothstep(0.0, 0.1, fx) * smoothstep(0.0, 0.1, 1.0 - fx);
  vec3 bc = getMappedColor(clamp(0.1 + 0.85 * (idx / n), 0.0, 0.97));
  float yb = 0.12;
  if (y > yb && y < yb + h) {
    float k = (y - yb) / h;
    col = mix(col, bc * (0.45 + 0.7 * k), gap);
    col += bc * smoothstep(0.9, 1.0, k) * 0.5 * gap;
  } else if (y < yb && y > yb - h * 0.45) {
    float k = (yb - y) / (h * 0.45);
    col = mix(col, bc * 0.3 * (1.0 - k), gap * (1.0 - k));
  }
  col += bc * exp(-abs(y - (yb + h)) * 30.0) * 0.35 * gap * step(yb, y);
  return col * (1.0 + uBass * 0.1);
}`;

// An oscilloscope: the waveform drawn as a glowing line across the frame, with fainter echoes above and below. Draws the live
// sound, or a moving stand-in when there is none.
const SPECSCOPE = `
// The live sound, or a moving stand-in when none is arriving, so these look alive on their own.
float specAt(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 31.0;
  int i0 = int(floor(i));
  float live = mix(uSpec[i0], uSpec[min(i0 + 1, 31)], fract(i));
  float demo = (0.5 + 0.5 * sin(x * 9.0 + t * 1.1)) * (0.55 + 0.45 * sin(x * 23.0 - t * 1.7)) * (1.0 - 0.55 * x) * 0.9 + 0.08;
  return mix(demo, live, uSpecOn);
}
float waveAt(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 63.0;
  int i0 = int(floor(i));
  float live = mix(uWave[i0], uWave[min(i0 + 1, 63)], fract(i));
  float demo = 0.5 * sin(x * 18.0 + t * 2.0) * sin(x * 3.0 - t * 0.6) + 0.25 * sin(x * 41.0 - t * 3.1);
  return mix(demo, live, uSpecOn);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  uv = vec2((uv.x - 0.5) * min(uFit, 1.0) + 0.5, fit(uv).y); // there is no more sound past its ends, so made smaller it stays as wide
  float lines = clamp(floor(2.0 * uA + 0.5), 1.0, 5.0);
  vec3 col = getMappedColor(0.0) * 0.3;
  float grid = (1.0 - smoothstep(0.0, 0.004, abs(fract(uv.y * 8.0) - 0.5) - 0.495)) * 0.0;
  float gx = 1.0 - smoothstep(0.0, 0.0025, abs(uv.y - 0.5));
  col += getMappedColor(0.35) * gx * 0.25;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    if (fk >= lines) break;
    float off = (fk - (lines - 1.0) * 0.5) * 0.12;
    float sh = fk * 0.045;
    float yy = 0.5 + off + waveAt(uv.x - sh, t) * 0.32 * uB;
    float dy = waveAt(uv.x - sh + 0.01, t) - waveAt(uv.x - sh - 0.01, t);
    float d = abs(uv.y - yy) / sqrt(1.0 + pow(dy * 0.32 * uB * 25.0, 2.0));
    float a = 1.0 - fk / (lines + 1.0);
    vec3 lc = getMappedColor(clamp(0.2 + 0.7 * (fk / max(lines - 1.0, 1.0)) * 0.6 + 0.3 * uv.x, 0.0, 0.97));
    col += lc * (exp(-d * 260.0) * 1.1 + exp(-d * 45.0) * 0.28) * a;
  }
  return col * (1.0 + uBass * 0.1);
}`;

// The sound as a ring: low notes at the top, mirrored down both sides, each spoke as long as its band is loud, around a core that
// swells with the overall level. Draws the live sound, or a moving stand-in when there is none.
const SPECRING = `
// The live sound, or a moving stand-in when none is arriving, so these look alive on their own.
float specAt(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 31.0;
  int i0 = int(floor(i));
  float live = mix(uSpec[i0], uSpec[min(i0 + 1, 31)], fract(i));
  float demo = (0.5 + 0.5 * sin(x * 9.0 + t * 1.1)) * (0.55 + 0.45 * sin(x * 23.0 - t * 1.7)) * (1.0 - 0.55 * x) * 0.9 + 0.08;
  return mix(demo, live, uSpecOn);
}
float waveAt(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 63.0;
  int i0 = int(floor(i));
  float live = mix(uWave[i0], uWave[min(i0 + 1, 63)], fract(i));
  float demo = 0.5 * sin(x * 18.0 + t * 2.0) * sin(x * 3.0 - t * 0.6) + 0.25 * sin(x * 41.0 - t * 3.1);
  return mix(demo, live, uSpecOn);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  q /= max(uScale, 0.2);
  float r = length(q);
  float a = atan(q.x, q.y);
  float m = abs(a) / 3.14159265;
  float n = clamp(floor(48.0 * uA + 0.5), 12.0, 96.0);
  float cell = floor(m * n);
  float v = specAt((cell + 0.5) / n, t);
  float fa = fract(m * n);
  float R0 = 0.28 * uB;
  float len = v * 0.42 * uB;
  float inBar = smoothstep(0.0, 0.18, fa) * smoothstep(0.0, 0.18, 1.0 - fa);
  vec3 col = getMappedColor(0.0) * 0.3;
  vec3 bc = getMappedColor(clamp(0.1 + 0.85 * ((cell + 0.5) / n), 0.0, 0.97));
  float edge = R0 + len;
  if (r > R0 && r < edge) col = mix(col, bc * (0.5 + 0.7 * (r - R0) / max(len, 0.01)), inBar);
  col += bc * exp(-abs(r - edge) * 26.0) * 0.4 * inBar * step(R0, r);
  float lvl = 0.0; for (int i = 0; i < 32; i += 4) lvl += specAt((float(i) + 0.5) / 32.0, t) * 0.125;
  col += getMappedColor(0.85) * exp(-max(r - R0 * 0.9, 0.0) * 12.0) * (0.25 + 0.5 * lvl) * step(r, R0);
  return col * (1.0 + uBass * 0.1);
}`;

// Rose curves (r = cos(k*theta)): three glowing petal outlines stacked on a dark ground, their petal count drifting slowly so the
// flower keeps opening and re-folding, with a bright bead travelling along each outline.
const ROSECURVES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float r = length(q);
  float a = atan(q.y, q.x);
  float k0 = 1.0 + floor(3.0 * uA + 0.5);
  float w = 14.0 + 70.0 * (1.0 - uB);
  vec3 col = getMappedColor(0.0) * 0.25;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float kf = k0 + fi;
    float morph = smoothstep(-0.6, 0.6, sin(t * 0.22 + fi * 2.1));
    float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
    float spin = t * (0.18 + 0.07 * fi) * dir;
    float R = (0.8 - 0.16 * fi) * (1.0 + uBass * 0.06);
    float c1 = abs(cos(kf * (a + spin)));
    float c2 = abs(cos((kf + 1.0) * (a + spin)));
    float s1 = kf * abs(sin(kf * (a + spin)));
    float s2 = (kf + 1.0) * abs(sin((kf + 1.0) * (a + spin)));
    float rc = mix(c1, c2, morph) * R;
    float drc = mix(s1, s2, morph) * R;
    float slope = min(drc * drc / max(r * r, 0.04), 9.0);
    float d = abs(r - rc) / sqrt(1.0 + slope);
    float line = exp(-d * w);
    float halo = exp(-d * w * 0.22) * 0.12;
    float bead = pow(0.5 + 0.5 * cos(a * 2.0 - t * (1.2 + 0.3 * fi)), 20.0);
    vec3 c = getMappedColor(clamp(0.2 + 0.3 * fi + 0.35 * rc / R, 0.0, 0.97));
    col += c * (line * (0.55 + 0.9 * bead) + halo) * smoothstep(0.02, 0.16, r);
  }
  return col;
}`;

// A mandala built from rings of round beads: each ring holds more beads than the one inside it, neighbouring rings turn in
// opposite directions, and the beads swell and shrink in a wave moving outward from the centre.
const DOTMANDALA = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float s = 0.055 + 0.11 * (1.0 - uA);
  float r = length(q);
  float a = atan(q.y, q.x);
  float ring = floor(r / s + 0.5);
  vec3 col = getMappedColor(0.0) * 0.35;
  if (ring < 14.0) {
    float n = ring < 0.5 ? 1.0 : 6.0 * ring;
    float dir = mod(ring, 2.0) < 0.5 ? 1.0 : -1.0;
    float spin = t * (0.22 + 0.01 * ring) * dir;
    float step_ = 6.2831853 / n;
    float ac = (floor((a + spin) / step_ + 0.5)) * step_ - spin;
    vec2 c = ring < 0.5 ? vec2(0.0) : ring * s * vec2(cos(ac), sin(ac));
    float wave = 0.5 + 0.5 * sin(ring * 0.7 - t * 1.3 + uBass * 3.0);
    float br = s * (0.2 + 0.2 * uB) * (0.75 + 0.45 * wave);
    float d = length(q - c);
    float bead = smoothstep(br, br - 0.012, d);
    float lit = 1.0 - clamp(d / max(br, 0.001), 0.0, 1.0) * 0.5;
    vec3 bc = getMappedColor(clamp(0.18 + 0.78 * ring / 14.0 + 0.1 * wave, 0.0, 0.97));
    col = mix(col, bc * (0.6 + 0.7 * lit), bead);
    col += bc * exp(-max(d - br, 0.0) * 40.0) * 0.12;
  }
  return col;
}`;

// A bright disc cut by straight lines into shards. The shards slide apart along the cuts and glide back together, the cut lines
// turning slowly, on a near-black ground. Each point is moved back by its own shard's offset and kept only if it lands in that shard.
const SLICE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cuts = 2.0 + floor(uA * 2.0 + 0.5);
  float gap = (0.03 + 0.2 * uB) * (0.55 + 0.45 * sin(t * 0.7)) * (1.0 + uBass * 0.3);
  vec3 col = getMappedColor(0.0) * 0.18;
  float R = 0.62;
  vec2 d = vec2(0.0);
  float id = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float th = t * (0.09 + 0.03 * fi) + fi * 1.7;
    vec2 nrm = vec2(cos(th), sin(th));
    float off = 0.18 * sin(t * 0.31 + fi * 2.3);
    float on = step(fi, cuts - 0.5);
    float sd = dot(q, nrm) - off;
    float sg = sd > 0.0 ? 1.0 : -1.0;
    d += on * sg * nrm * gap * (0.6 + 0.4 * sin(t * 0.5 + fi * 1.3));
    id += on * (sd > 0.0 ? exp2(fi) : 0.0);
  }
  vec2 pp = q - d;
  float id2 = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float th = t * (0.09 + 0.03 * fi) + fi * 1.7;
    vec2 nrm = vec2(cos(th), sin(th));
    float off = 0.18 * sin(t * 0.31 + fi * 2.3);
    float on = step(fi, cuts - 0.5);
    id2 += on * (dot(pp, nrm) - off > 0.0 ? exp2(fi) : 0.0);
  }
  float inside = step(abs(id - id2), 0.5) * smoothstep(R, R - 0.01, length(pp));
  vec3 sc = getMappedColor(clamp(0.72 + 0.04 * mod(id, 5.0) + 0.2 * (1.0 - length(pp) / R), 0.0, 0.97));
  col = mix(col, sc, inside);
  return col;
}`;

// Points of light drifting on black, each throwing a soft cone across the frame that slowly turns; one of them is a thin flat beam.
// The light fades with distance from its source, and every source has a small bright core.
const BEAMS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float n = clamp(floor(1.5 + 2.0 * uA), 2.0, 6.0);
  float spread = 0.07 + 0.22 * uB;
  vec3 col = getMappedColor(0.0) * 0.2;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    if (fi >= n) break;
    vec2 src = vec2(cos(t * (0.17 + 0.05 * fi) + fi * 2.4) * (0.55 + 0.2 * sin(fi * 3.1)), sin(t * (0.13 + 0.04 * fi) + fi * 1.3) * 0.5);
    float aim = t * (0.21 + 0.06 * fi) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0) + fi * 1.9;
    vec2 v = q - src;
    float r = length(v);
    float ang = atan(v.y, v.x);
    float da = atan(sin(ang - aim), cos(ang - aim));
    float w = spread * (fi == 1.0 ? 0.18 : 1.0);
    float cone = exp(-(da * da) / (w * w));
    float I = cone * exp(-r * 1.1);
    vec3 c = getMappedColor(clamp(0.25 + 0.6 * fract(fi * 0.37 + 0.2 * r), 0.0, 0.97));
    col += c * I * (0.9 + uBass * 0.6);
    col += c * exp(-r * r * 40.0) * 0.25;
    col += getMappedColor(0.97) * exp(-r * r * 1600.0) * 1.2;
  }
  return col;
}`;

// A glowing ring with fine dust streaking outward from it: three layers of streaks, each slot around the ring sending out its own
// particle that travels away and fades, plus a scatter of grains thickest near the ring.
const PARTICLERING = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float r = length(q);
  float a = atan(q.y, q.x);
  float R0 = 0.28 + 0.16 * uB;
  float dens = clamp(0.35 + 0.35 * uA, 0.2, 1.0);
  vec3 col = getMappedColor(0.0) * 0.12;
  float d = r - R0;
  col += getMappedColor(0.75) * exp(-abs(d) * 90.0) * 1.1;
  col += getMappedColor(0.55) * exp(-abs(d) * 14.0) * (d > 0.0 ? 0.35 : 0.12) * (1.0 + uBass * 0.5);
  for (int L = 0; L < 3; L++) {
    float fl = float(L);
    float n = 90.0 + 60.0 * fl;
    float u = a / TAU * n;
    float slot = floor(u);
    float across = abs(fract(u) - 0.5) * 2.0;
    float h = hash21(vec2(slot, fl + 3.0));
    float h2 = hash21(vec2(slot + 11.0, fl));
    if (h < dens) {
      float life = fract(h2 + t * (0.12 + 0.1 * h) * (0.6 + 0.3 * fl));
      float rp = R0 + 0.02 + life * (0.75 - 0.1 * fl);
      float len = (0.02 + 0.10 * h) * (0.4 + life);
      float along = (r - rp) / len;
      float trail = smoothstep(-1.0, 0.0, along) * step(along, 0.0);
      float head = smoothstep(0.35, 0.0, abs(along)) ;
      float side = smoothstep(0.55, 0.0, across);
      col += getMappedColor(clamp(0.45 + 0.5 * h2, 0.0, 0.97)) * (trail * 0.7 + head * 0.6) * side * (1.0 - life * 0.8);
    }
  }
  float grain = step(0.985, hash21(floor(q / uFit * 220.0 + floor(t * 2.0))));
  col += getMappedColor(0.9) * grain * exp(-abs(d) * 3.0) * 0.6;
  return col;
}`;

// Ink released into water, seen from the side: black filaments and clouds rising from the bottom of a pale page. The flow is warped
// noise that drifts upward; a ridged copy of the noise draws the fine threads inside the cloud.
const INKPLUME = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec3 paper = getMappedColor(0.0);
  vec3 ink = getMappedColor(0.97);
  float sc = (1.0 + 1.4 * uA) * uFit;
  vec2 w = vec2(fbm(q * sc + vec2(0.0, -t * 0.12)), fbm(q * sc + vec2(5.2, 1.3 - t * 0.1)));
  vec2 z = q * sc + (w - 0.5) * (1.6 + 1.2 * uB);
  float n = fbm(z + vec2(0.0, -t * 0.08));
  float ridge = 1.0 - abs(2.0 * fbm(z * 2.1 + 3.1) - 1.0);
  float mass = smoothstep(-0.9, 0.9, q.y) * (1.0 - 0.45 * abs(q.x));
  float d = smoothstep(0.32, 0.78, n + 0.55 * mass - 0.2) * (0.5 + 0.9 * pow(ridge, 3.0));
  float haze = smoothstep(0.3, 0.9, n + 0.4 * mass) * 0.14;
  return mix(paper, ink, clamp(d + haze, 0.0, 1.0));
}`;

// Thick blots of ink on a pale page, each with a ragged, hairy edge and a spray of tiny specks around it. The blots slowly swell,
// split and merge as the noise they are cut from drifts.
const INKBLOTS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec3 paper = getMappedColor(0.0);
  vec3 ink = getMappedColor(0.97);
  float sc = 0.8 + 1.0 * uA;
  float f = fbm(q * sc + vec2(t * 0.05, -t * 0.04));
  float edge = fbm(q * (8.0 + 8.0 * uB) + t * 0.1);
  float f2 = f + (edge - 0.5) * (0.12 + 0.12 * uB);
  float th = 0.56;
  float blot = smoothstep(th, th + 0.03, f2);
  float speck = step(0.94, hash21(floor(q / uFit * 170.0))) * smoothstep(th - 0.14, th - 0.02, f) * (1.0 - blot);
  float fringe = smoothstep(th - 0.06, th, f2) * 0.25 * (1.0 - blot);
  return mix(paper, ink, clamp(blot + speck * 0.9 + fringe, 0.0, 1.0));
}`;

// Liquid satin: warped noise is read as a folded surface; its slope gives a highlight and a rainbow sheen that slides over the folds
// (thin-film colour from the angle to the surface), the look of oil on silk.
const SATIN = `
// Thin-film colour: a rainbow that depends on one number (the angle to the surface, or the film's thickness).
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c); }

float hS(vec2 q, float t) {
  vec2 w = vec2(fbm3(q + vec2(0.0, t * 0.06)), fbm3(q + vec2(4.1, 2.3 - t * 0.05)));
  return fbm3(q + (w - 0.5) * (1.6 + 0.8 * uB) + vec2(t * 0.03, 0.0));
}

vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec2 z = q * (0.6 + 0.7 * uA);
  float e = 0.012;
  float h = hS(z, t), hx = hS(z + vec2(e, 0.0), t), hy = hS(z + vec2(0.0, e), t);
  vec3 n = normalize(vec3(-(hx - h) / e * 0.5, -(hy - h) / e * 0.5, 1.0));
  float ndv = n.z;
  vec3 L = normalize(vec3(-0.4, 0.6, 0.7));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 40.0);
  vec3 base = getMappedColor(clamp(0.08 + 0.85 * diff, 0.0, 0.97)) * (0.4 + 0.75 * diff);
  vec3 film = filmCol(ndv * 1.5 + h * 1.2 + t * 0.04);
  float k = clamp((0.25 + 0.3 * uB) * (0.4 + 1.6 * (1.0 - ndv)), 0.0, 0.92);
  vec3 col = mix(base, film * (0.55 + 0.7 * diff), k) + vec3(1.0) * spec * 0.7;
  return col * (1.0 + uBass * 0.12);
}`;

// Glossy cloth: sharp creases (the noise folded over on itself) read as a heavy silk, lit from one side with a broad sheen, a hard highlight
// along each crease and a lighter rim where a fold turns away.
const CLOTH = `
float hC(vec2 q, float t) {
  vec2 w = vec2(fbm3(q + vec2(0.0, t * 0.05)), fbm3(q + vec2(3.3, 1.7 - t * 0.04)));
  float f = fbm3(q + (w - 0.5) * 2.2 + vec2(t * 0.025, 0.0));
  return 1.0 - abs(2.0 * f - 1.0);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec2 z = q * (0.9 + 0.9 * uA);
  float e = 0.012;
  float h = hC(z, t), hx = hC(z + vec2(e, 0.0), t), hy = hC(z + vec2(0.0, e), t);
  vec3 n = normalize(vec3(-(hx - h) / e * 0.55, -(hy - h) / e * 0.55, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.55, 0.65));
  float diff = clamp(dot(n, L) * 0.5 + 0.5, 0.0, 1.0);
  float s1 = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 14.0);
  float s2 = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 90.0);
  float rim = pow(1.0 - n.z, 2.0);
  vec3 col = getMappedColor(clamp(0.05 + 0.8 * pow(diff, 1.4), 0.0, 0.97)) * (0.35 + 0.8 * diff);
  float gloss = 0.4 + 0.5 * uB;
  col += getMappedColor(0.85) * (s1 * 0.5 + s2 * 1.1) * gloss + getMappedColor(0.7) * rim * 0.35 * gloss;
  return col * (1.0 + uBass * 0.1);
}`;

// A wobbling glass blob in a small photo studio: a lumpy sphere found by ray marching, shown by bending the studio through it with a little
// less bend for red than blue (so edges fringe), mirror reflections at glancing angles and a thin rainbow film at the rim.
const GLASSBLOB = `
// Thin-film colour: a rainbow that depends on one number (the angle to the surface, or the film's thickness).
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c); }

// A small photo studio to reflect and refract: a dark room that brightens upward, two soft light boxes and a dark floor.
vec3 studioEnv(vec3 d) {
  float up = d.y * 0.5 + 0.5;
  vec3 col = mix(getMappedColor(0.08) * 0.9, getMappedColor(0.5) * 1.15, pow(up, 1.3));
  float b1 = smoothstep(0.55, 0.85, dot(d, normalize(vec3(-0.6, 0.5, -0.6))));
  float b2 = smoothstep(0.7, 0.95, dot(d, normalize(vec3(0.7, 0.2, 0.5))));
  col += vec3(1.0) * b1 * 2.4 + getMappedColor(0.9) * b2 * 1.8;
  return col * mix(0.35, 1.0, smoothstep(-0.25, 0.1, d.y));
}

float mapB(vec3 p, float t) {
  p = rotY(t * 0.2) * rotX(0.3) * p;
  vec3 q = p * (1.2 + 0.5 * uA);
  float d = sin(q.x * 2.1 + t * 0.7) * sin(q.y * 2.3 - t * 0.6) * sin(q.z * 2.0 + t * 0.5) + 0.5 * sin(q.x * 3.7 - t) * sin(q.y * 3.1 + t * 0.8) * sin(q.z * 3.3);
  return length(p) - 0.66 - uB * 0.17 * (1.0 + uBass * 0.5) * d;
}
vec3 nrmB(vec3 p, float t) {
  vec2 e = vec2(0.003, 0.0);
  return normalize(vec3(mapB(p + e.xyy, t) - mapB(p - e.xyy, t), mapB(p + e.yxy, t) - mapB(p - e.yxy, t), mapB(p + e.yyx, t) - mapB(p - e.yyx, t)));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0; q.y = -q.y;
  vec3 ro = vec3(0.0, 0.0, -3.0), rd = normalize(vec3(q, 2.4));
  vec3 bg = mix(getMappedColor(0.0) * 0.55, getMappedColor(0.25) * 0.45, clamp(1.0 - length(q) * 0.55, 0.0, 1.0));
  float tt = 0.0; bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = mapB(ro + rd * tt, t);
    if (d < 0.002) { hit = true; break; }
    tt += d * 0.9;
    if (tt > 6.0) break;
  }
  if (!hit) return bg;
  vec3 pos = ro + rd * tt, n = nrmB(pos, t);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  vec3 tr = vec3(studioEnv(refract(rd, n, 1.0 / 1.42)).r, studioEnv(refract(rd, n, 1.0 / 1.45)).g, studioEnv(refract(rd, n, 1.0 / 1.48)).b);
  vec3 rf = studioEnv(reflect(rd, n));
  float fres = pow(1.0 - ndv, 3.0) * 0.9 + 0.04;
  vec3 film = filmCol(ndv * 1.8 + 0.3 * sin(pos.x * 3.0 + t * 0.3) + uB * 0.2);
  float spec = pow(clamp(dot(reflect(rd, n), normalize(vec3(-0.5, 0.6, -0.6))), 0.0, 1.0), 60.0);
  vec3 col = mix(tr * 1.15, rf, fres) + film * pow(1.0 - ndv, 2.0) * 0.6 + vec3(1.0) * spec * 1.4;
  return col;
}`;

// A soap-film ring: a torus that bends and tumbles, almost clear, with mirror reflections of a small studio at glancing angles and a rainbow
// film that changes with the angle, in front of a dark room.
const BUBBLERING = `
// Thin-film colour: a rainbow that depends on one number (the angle to the surface, or the film's thickness).
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c); }

// A small photo studio to reflect and refract: a dark room that brightens upward, two soft light boxes and a dark floor.
vec3 studioEnv(vec3 d) {
  float up = d.y * 0.5 + 0.5;
  vec3 col = mix(getMappedColor(0.08) * 0.9, getMappedColor(0.5) * 1.15, pow(up, 1.3));
  float b1 = smoothstep(0.55, 0.85, dot(d, normalize(vec3(-0.6, 0.5, -0.6))));
  float b2 = smoothstep(0.7, 0.95, dot(d, normalize(vec3(0.7, 0.2, 0.5))));
  col += vec3(1.0) * b1 * 2.4 + getMappedColor(0.9) * b2 * 1.8;
  return col * mix(0.35, 1.0, smoothstep(-0.25, 0.1, d.y));
}

float mapR(vec3 p, float t) {
  p = rotX(0.9 + 0.2 * sin(t * 0.3)) * rotY(t * 0.25) * p;
  float ang = atan(p.z, p.x);
  p.y += 0.12 * sin(ang * 3.0 + t * 0.8);
  vec2 q2 = vec2(length(p.xz) - (0.5 + 0.2 * uB), p.y);
  return length(q2) - (0.16 + 0.1 * uA);
}
vec3 nrmR(vec3 p, float t) {
  vec2 e = vec2(0.003, 0.0);
  return normalize(vec3(mapR(p + e.xyy, t) - mapR(p - e.xyy, t), mapR(p + e.yxy, t) - mapR(p - e.yxy, t), mapR(p + e.yyx, t) - mapR(p - e.yyx, t)));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0; q.y = -q.y;
  vec3 ro = vec3(0.0, 0.0, -3.0), rd = normalize(vec3(q * uFit, 2.4));
  vec3 bg = mix(getMappedColor(0.0) * 0.5, getMappedColor(0.2) * 0.4, clamp(1.0 - length(q) * 0.5, 0.0, 1.0));
  float tt = 0.0; bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = mapR(ro + rd * tt, t);
    if (d < 0.002) { hit = true; break; }
    tt += d * 0.9;
    if (tt > 6.0) break;
  }
  if (!hit) return bg;
  vec3 pos = ro + rd * tt, n = nrmR(pos, t);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  vec3 rf = studioEnv(reflect(rd, n));
  float fres = pow(1.0 - ndv, 2.5) * 0.9 + 0.05;
  vec3 film = filmCol(ndv * 2.2 + 0.4 * sin(pos.y * 4.0 + t * 0.4));
  vec3 inside = bg * 0.8 + studioEnv(refract(rd, n, 1.0 / 1.33)) * 0.12;
  return inside + rf * fres * 1.1 + film * pow(1.0 - ndv, 1.5) * 0.85;
}`;

// A crumpled glass-and-foil lump: a soft cube-sphere with creased noise pressed into it, shown by bending a small studio through it
// (a little less for red than blue), mirror reflections at the edges and tiny bright glints on the creases.
const CRUMPLE = `
// Thin-film colour: a rainbow that depends on one number (the angle to the surface, or the film's thickness).
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c); }

float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

// A small photo studio to reflect and refract: a dark room that brightens upward, two soft light boxes and a dark floor.
vec3 studioEnv(vec3 d) {
  float up = d.y * 0.5 + 0.5;
  vec3 col = mix(getMappedColor(0.08) * 0.9, getMappedColor(0.5) * 1.15, pow(up, 1.3));
  float b1 = smoothstep(0.55, 0.85, dot(d, normalize(vec3(-0.6, 0.5, -0.6))));
  float b2 = smoothstep(0.7, 0.95, dot(d, normalize(vec3(0.7, 0.2, 0.5))));
  col += vec3(1.0) * b1 * 2.4 + getMappedColor(0.9) * b2 * 1.8;
  return col * mix(0.35, 1.0, smoothstep(-0.25, 0.1, d.y));
}

float sdBox(vec3 p, vec3 b) { vec3 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0); }
float mapC(vec3 p, float t) {
  p = rotY(t * 0.15) * rotX(0.4) * p;
  float base = mix(length(p) - 0.62, sdBox(p, vec3(0.46)) - 0.05, 0.6);
  float ridge = 0.0, a = 0.5;
  vec3 q = p * (2.2 + 1.4 * uA);
  for (int i = 0; i < 3; i++) { ridge += a * (1.0 - abs(2.0 * vn3(q + float(i) * 7.0 + t * 0.05) - 1.0)); q *= 2.1; a *= 0.5; }
  return base - ridge * (0.05 + 0.07 * uB);
}
vec3 nrmC(vec3 p, float t) {
  vec2 e = vec2(0.004, 0.0);
  return normalize(vec3(mapC(p + e.xyy, t) - mapC(p - e.xyy, t), mapC(p + e.yxy, t) - mapC(p - e.yxy, t), mapC(p + e.yyx, t) - mapC(p - e.yyx, t)));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0; q.y = -q.y;
  vec3 ro = vec3(0.0, 0.0, -3.0), rd = normalize(vec3(q * uFit, 2.4));
  vec3 bg = mix(getMappedColor(0.0) * 0.55, getMappedColor(0.25) * 0.45, clamp(1.0 - length(q) * 0.55, 0.0, 1.0));
  float tt = 0.0; bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = mapC(ro + rd * tt, t);
    if (d < 0.002) { hit = true; break; }
    tt += d * 0.85;
    if (tt > 6.0) break;
  }
  if (!hit) return bg;
  vec3 pos = ro + rd * tt, n = nrmC(pos, t);
  float ndv = clamp(dot(n, -rd), 0.0, 1.0);
  vec3 tr = vec3(studioEnv(refract(rd, n, 1.0 / 1.35)).r, studioEnv(refract(rd, n, 1.0 / 1.4)).g, studioEnv(refract(rd, n, 1.0 / 1.45)).b);
  vec3 rf = studioEnv(reflect(rd, n));
  float fres = pow(1.0 - ndv, 2.5) * 0.8 + 0.08;
  vec3 film = filmCol(ndv * 2.0 + pos.y * 1.5 + t * 0.05);
  float glint = smoothstep(0.8, 1.0, vn3(pos * 22.0 + t * 0.1)) * 1.3;
  vec3 col = mix(tr * 0.85, rf, fres) + film * pow(1.0 - ndv, 1.5) * 0.45 + vec3(1.0) * glint * (0.4 + 0.6 * uB);
  return col;
}`;

// A corridor of glossy beads: a floor and a ceiling of beads on a grid receding to the horizon, mirrored, lit from the upper left and
// fading with distance. The grid slides toward you and the bass swells the beads.
const BEADCORRIDOR = `
// A glossy bead (a small lit sphere) seen straight on: local position l inside radius r, with a highlight and a darker rim.
// a is the coverage (1 inside, 0 outside, soft at the edge). Light comes from the upper left.
vec3 beadShade(vec2 l, float r, vec3 base, out float a) {
  float d = length(l) / max(r, 1e-4);
  a = smoothstep(1.0, 0.9, d);
  vec3 n = vec3(l / max(r, 1e-4), sqrt(max(0.0, 1.0 - d * d)));
  vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 26.0);
  float rim = pow(1.0 - n.z, 2.5);
  return base * (0.25 + 0.85 * diff) + vec3(1.0) * spec * 0.8 + base * rim * 0.35;
}

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0; q.y = -q.y;
  float ay = abs(q.y);
  vec3 col = getMappedColor(0.0) * 0.15;
  if (ay > 0.004) {
    float z = 0.35 / ay;
    float xw = q.x * z * (0.6 + 0.5 * uB);
    float cell = 0.34 / (0.5 + uA * 0.8) / uFit;
    vec2 g = vec2(xw, z + t * 0.9) / cell;
    vec2 id = floor(g);
    vec2 l = (fract(g) - 0.5) * cell;
    float r = cell * (0.36 + 0.06 * sin(id.x * 0.7 + id.y * 0.4 + t) + uBass * 0.06);
    float a;
    vec3 base = getMappedColor(clamp(0.2 + 0.7 * fract(id.x * 0.043 + (q.y > 0.0 ? 0.0 : 0.5)), 0.0, 0.97));
    vec3 b = beadShade(l, r, base, a);
    float fog = exp(-z * 0.11);
    col = mix(col, b * (0.35 + 0.65 * fog), a * smoothstep(0.0, 0.03, ay));
    col += getMappedColor(0.6) * exp(-ay * 14.0) * 0.18;
  }
  return col;
}`;

// A skyline of columns: each column rises and falls on its own beat (higher with the bass), stepped into soft blocks that run from one end
// of the palette at the foot to the other at the top, on a dark ground.
const SKYLINE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float n = floor(10.0 + 18.0 * uA);
  float x = (uv.x - 0.5) * n * uFit + 0.5 * n; // the columns get narrower and their steps shorter, still standing on the bottom edge
  float c = floor(x), fx = fract(x);
  float h = 0.3 + 0.5 * (0.5 + 0.5 * sin(t * 0.9 + c * 0.85) * cos(t * 0.37 + c * 0.31)) + uBass * 0.1;
  float y = 1.0 - uv.y;
  vec3 col = getMappedColor(0.0) * 0.2;
  if (y < h && fx > 0.06 && fx < 0.94) {
    float steps = max(floor(floor(6.0 + 10.0 * uB) * uFit + 0.5), 2.0);
    float k = y / h * steps + (mod(c, 2.0) < 0.5 ? 0.0 : 0.5);
    float yq = floor(k) / steps;
    float fy = fract(k);
    vec3 base = getMappedColor(clamp(0.08 + 0.88 * yq, 0.0, 0.97));
    col = base * (0.7 + 0.3 * (1.0 - fy)) * smoothstep(0.0, 0.07, fy);
  }
  return col;
}`;

// Window blinds: the frame is cut into horizontal slats with a dark gap and a lit upper edge, each slat showing a different slice of a
// drifting field, with the occasional slat glitching to a bright block and a glint running across them.
const BLINDS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  float n = 16.0 + 24.0 * uA;
  float y = uv.y * n;
  float i = floor(y), f = fract(y);
  float gap = smoothstep(0.0, 0.12, f) * smoothstep(1.0, 0.8, f);
  float lit = 0.55 + 0.45 * (1.0 - f);
  float sh = hash21(vec2(i, floor(t * 1.5))) - 0.5;
  float x = uv.x + sin(t * 0.4 + i * 0.5) * 0.05 * uB + (hash21(vec2(i, 3.0)) > 0.85 ? sh * uB * 0.4 : 0.0);
  float v = fbm(vec2(x * 3.0, i * 0.37) + t * 0.05);
  vec3 base = getMappedColor(clamp(v * 1.25, 0.0, 0.97));
  float gb = step(0.93, hash21(vec2(floor(x * 8.0), i + floor(t * 2.0))));
  base = mix(base, getMappedColor(0.95), gb * 0.45 * uB);
  float glint = pow(0.5 + 0.5 * sin(uv.x * 6.0 - t * 1.6 + i * 0.35), 18.0);
  return (base * (0.35 + 0.65 * lit) + vec3(1.0) * glint * 0.3) * gap + getMappedColor(0.0) * 0.05;
}`;

// Stepped waves: a wavy field is cut into bands, each band is cut into soft brick-like blocks that take slightly different shades, and
// the bands run through the palette like terraces on a hillside.
const TERRACE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float w = q.y + 0.25 * sin(q.x * 2.2 + t * 0.4) + 0.12 * sin(q.x * 4.7 - t * 0.3) + 0.06 * sin(q.x * 9.0 + t * 0.7);
  float bands = 6.0 + 8.0 * uA;
  float band = w * bands;
  float row = floor(band), within = fract(band);
  float cols = 5.0 + 5.0 * uB;
  float blk = floor((q.x + row * 0.37) * cols);
  float shade_ = hash21(vec2(blk, row));
  vec3 c = getMappedColor(clamp(fract(row * 0.09 + shade_ * 0.12) * 0.9 + 0.05, 0.0, 0.97));
  vec3 col = mix(c, c * 0.55, within * 0.8);
  float seam = smoothstep(0.0, 0.05, within) * smoothstep(1.0, 0.95, within);
  float bseam = smoothstep(0.0, 0.03, abs(fract((q.x + row * 0.37) * cols) - 0.5) - 0.46 + 0.03);
  return col * seam * (0.85 + 0.15 * bseam) * (1.0 + uBass * 0.08);
}`;

// A frosted pane: coloured blobs seen blurred and grainy through frosted glass, with streaks wiped clear where the shapes behind show sharp,
// and a scatter of clear droplets, under a soft light from the upper left.
const FROST = `
// A soft field of coloured blobs to look through the glass at: smooth noise read through the palette, brighter blobs lit more.
vec3 behind(vec2 z, float t, float sharp) {
  float f = fbm3(z + vec2(t * 0.03, -t * 0.02));
  float m = mix(smoothstep(0.25, 0.8, f), smoothstep(0.47, 0.53, f), sharp);
  return getMappedColor(clamp(0.1 + 0.85 * f, 0.0, 0.97)) * (0.35 + 0.8 * m);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float sc = 1.1;
  float grain = hash21(floor(q * 420.0));
  vec2 jit = (vec2(grain, hash21(floor(q * 420.0) + 7.0)) - 0.5) * 0.06 * uA;
  vec3 frosted = behind((q + jit) * sc, t, 0.0) * (0.92 + 0.12 * grain);
  vec3 clear = behind(q * sc, t, 1.0);
  float band = abs(fract((q.x * 0.8 + q.y * 0.35) * (1.0 + 1.6 * uB) + t * 0.02) - 0.5);
  float wipe = smoothstep(0.1, 0.04, band - 0.28 + 0.06 * sin(q.y * 3.0 + t * 0.2));
  vec2 gcell = floor(q * 7.0);
  vec2 gl = fract(q * 7.0) - 0.5;
  vec2 gp = (hash22(gcell) - 0.5) * 0.45;
  float drop = step(0.78, hash21(gcell + 3.0)) * smoothstep(0.17, 0.12, length(gl - gp));
  float k = clamp(max(wipe, drop), 0.0, 1.0);
  vec3 col = mix(frosted, clear, k);
  col += vec3(1.0) * pow(clamp(1.0 - length(q - vec2(-0.6, 0.6)) * 0.7, 0.0, 1.0), 2.0) * 0.12;
  col += vec3(1.0) * smoothstep(0.06, 0.0, abs(length(gl - gp) - 0.14)) * step(0.78, hash21(gcell + 3.0)) * 0.25;
  return col * (1.0 + uBass * 0.08);
}`;

// A wall of glass blocks: each block is bevelled, with a bright upper left edge and a dark lower right one, and shows its own small turned-over
// copy of the coloured scene behind the wall, bent more or less by the lens setting.
const GLASSBRICKS = `
// A soft field of coloured blobs to look through the glass at: smooth noise read through the palette, brighter blobs lit more.
vec3 behind(vec2 z, float t, float sharp) {
  float f = fbm3(z + vec2(t * 0.03, -t * 0.02));
  float m = mix(smoothstep(0.25, 0.8, f), smoothstep(0.47, 0.53, f), sharp);
  return getMappedColor(clamp(0.1 + 0.85 * f, 0.0, 0.97)) * (0.35 + 0.8 * m);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float size = 0.28 / (0.5 + 0.6 * uA);
  vec2 g = q / size;
  vec2 id = floor(g);
  vec2 l = fract(g) - 0.5;
  float h = hash21(id);
  float bend = 0.35 + 0.9 * uB;
  vec2 center = (id + 0.5) * size;
  vec2 z = center - l * size * bend * (0.7 + 0.5 * h);
  vec3 inside = behind(z * 1.1, t, 0.0) * (0.85 + 0.3 * h);
  float d = 0.5 - max(abs(l.x), abs(l.y));
  float bevel = smoothstep(0.0, 0.1, d);
  float edgeLight = clamp(dot(normalize(l + 1e-4), normalize(vec2(-0.7, -0.7))), -1.0, 1.0);
  float rimMask = 1.0 - smoothstep(0.0, 0.14, d);
  vec3 col = inside * (0.55 + 0.45 * bevel);
  col += vec3(1.0) * max(edgeLight, 0.0) * rimMask * 0.55;
  col *= 1.0 - max(-edgeLight, 0.0) * rimMask * 0.5;
  float spark = pow(clamp(1.0 - length(l - vec2(-0.25, -0.25)) * 2.2, 0.0, 1.0), 4.0);
  col += vec3(1.0) * spark * 0.35;
  col *= smoothstep(0.0, 0.03, d + 0.015);
  return col * (1.0 + uBass * 0.1);
}`;

// A gyroscope: three great-circle rings on a sphere, each turning about its own axis, seen through the ball so the far halves show dimmer,
// each ring glowing in its own colour with a bright core; the bass pushes them wider.
const GYRO = `
mat3 gRX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c); }
mat3 gRY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c); }
mat3 gRZ(float a) { float c = cos(a), s = sin(a); return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0); }
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0; q.y = -q.y;
  float R = 0.64 * (0.8 + 0.25 * uB);
  vec3 col = getMappedColor(0.0) * 0.1;
  float rr = length(q);
  if (rr < R * 1.04) {
    float z0 = sqrt(max(0.0, R * R - rr * rr));
    float w = (0.03 + 0.03 * uA) * (1.0 + uBass * 0.5);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      mat3 rot = gRZ(t * (0.35 + 0.12 * fi) + fi * 2.1) * gRY(t * (0.5 - 0.1 * fi) + fi * 1.3) * gRX(t * (0.3 + 0.2 * fi) + fi);
      vec3 tint = getMappedColor(clamp(0.25 + 0.3 * fi, 0.0, 0.97));
      for (int side = 0; side < 2; side++) {
        vec3 pnt = vec3(q, side == 0 ? z0 : -z0);
        float d = abs(dot(rot * pnt, vec3(0.0, 1.0, 0.0))) / R;
        float core = smoothstep(w, w * 0.25, d);
        float glow = exp(-d * 28.0);
        float k = side == 0 ? 1.0 : 0.4;
        col += (vec3(1.0) * core * 0.3 + tint * (core * 0.95 + glow * 0.5)) * k;
      }
    }
  }
  return col;
}`;

// A hexagonal tunnel: hexagonal rings receding to a vanishing point, each ring a glowing edge, the six walls shaded in turn and the rings
// streaming toward you; the bass makes them flash.
const HEXTUNNEL = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0; q.y = -q.y;
  float hx = max(abs(q.y), abs(q.x) * 0.866 + abs(q.y) * 0.5) + 1e-4;
  float depth = 0.4 / hx;
  float k = (2.0 + 3.0 * uA) * uFit; // rings nearer together, as a tunnel zoomed out only gets emptier
  float f = fract(depth * k - t * 0.7);
  float edge = smoothstep(0.1, 0.0, abs(f - 0.5) - 0.38 * (1.0 - uB * 0.2));
  float sector = floor((atan(q.y, q.x) + 3.14159265) / 1.0471976);
  float fog = exp(-depth * 0.18);
  vec3 wall = getMappedColor(clamp(0.1 + 0.75 * fract(sector * 0.17 + depth * 0.05), 0.0, 0.97)) * (0.1 + 0.16 * f) * fog;
  vec3 line = getMappedColor(clamp(0.5 + 0.45 * fract(sector * 0.13), 0.0, 0.97));
  vec3 col = wall + line * edge * (0.5 + 0.9 * fog) * (1.0 + uBass * 0.5) + vec3(1.0) * edge * 0.25 * fog;
  col += getMappedColor(0.9) * exp(-hx * 4.0) * 0.3;
  return col;
}`;

// Out-of-focus lights seen through a six-bladed lens: the discs are hexagons with bright edges, in three layers drifting at different speeds.
const BOKEHHEX = `
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }

// Distance from the centre of a hexagonal aperture, 1.0 at its edge.
float bokehD(vec2 d, float rad, float s) { d = abs(d); return max(d.y, d.x * 0.866 + d.y * 0.5) / rad; }

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  vec3 acc = getMappedColor(0.0) * 0.10;
  for (int L = 0; L < 3; L++) {
    float fl = float(L);
    float sz = (0.85 + 0.75 * fl) / uB;
    vec2 q = c / sz + vec2(t * 0.022 * (1.0 + fl), t * 0.016) + fl * 7.3;
    vec2 id = floor(q);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cell = id + vec2(float(i), float(j));
        vec2 rnd = hash22(cell + fl * 13.0);
        vec2 cc = cell + 0.2 + 0.6 * rnd + 0.15 * vec2(sin(t * 0.2 + rnd.x * 6.28), cos(t * 0.17 + rnd.y * 6.28));
        float rad = (0.17 + 0.21 * hash21(cell * 1.7 + fl)) * uA;
        float nd = bokehD(q - cc, rad, hash21(cell * 2.9));
        float disc = smoothstep(1.0, 0.8, nd);
        float rim = smoothstep(0.68, 1.0, nd) * smoothstep(1.025, 1.0, nd);
        float a = (0.42 + 0.50 * hash21(cell * 3.1)) * (1.0 - 0.20 * fl) * (1.0 + uBass * 0.5);
        vec3 dc = getMappedColor(fract(hash21(cell * 5.3) * 0.9 + 0.05 * fl));
        acc += dc * 1.25 * (disc * 0.55 + rim * 0.65) * a;
      }
    }
  }
  return acc;
}`;

// Out-of-focus lights drawn as hollow soap-bubble rings: thin rims with a rainbow film that changes from ring to ring, over a dark ground.
const BOKEHRING = `
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }

// Plain round, used for hollow soap-bubble rings.
float bokehD(vec2 d, float rad, float s) { return length(d) / rad; }

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  vec3 acc = getMappedColor(0.0) * 0.10;
  for (int L = 0; L < 3; L++) {
    float fl = float(L);
    float sz = (0.85 + 0.75 * fl) / uB;
    vec2 q = c / sz + vec2(t * 0.022 * (1.0 + fl), t * 0.016) + fl * 7.3;
    vec2 id = floor(q);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cell = id + vec2(float(i), float(j));
        vec2 rnd = hash22(cell + fl * 13.0);
        vec2 cc = cell + 0.2 + 0.6 * rnd + 0.15 * vec2(sin(t * 0.2 + rnd.x * 6.28), cos(t * 0.17 + rnd.y * 6.28));
        float rad = (0.17 + 0.21 * hash21(cell * 1.7 + fl)) * uA;
        float nd = bokehD(q - cc, rad, hash21(cell * 2.9));
        float disc = 0.0;
        float rim = smoothstep(0.62, 0.96, nd) * smoothstep(1.03, 0.97, nd);
        float a = (0.42 + 0.50 * hash21(cell * 3.1)) * (1.0 - 0.20 * fl) * (1.0 + uBass * 0.5);
        vec3 dc = getMappedColor(fract(hash21(cell * 5.3) * 0.9 + 0.05 * fl));
        acc += mix(dc, filmCol(nd * 1.6 + hash21(cell * 7.7)), 0.7) * 1.5 * (rim * 0.9 + smoothstep(1.0, 0.0, nd) * 0.06) * a;
      }
    }
  }
  return acc;
}`;

// Out-of-focus lights as in a photograph: plain translucent circles with soft edges and a barely brighter rim, overlapping and adding up in
// three layers that drift at different speeds.
const BOKEHCLEAR = `
vec3 filmCol(float x) { return 0.5 + 0.5 * cos(TAU * (x + vec3(0.0, 0.33, 0.67))); }

// Plain round, used for hollow soap-bubble rings.
float bokehD(vec2 d, float rad, float s) { return length(d) / rad; }

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  vec3 acc = getMappedColor(0.0) * 0.10;
  for (int L = 0; L < 3; L++) {
    float fl = float(L);
    float sz = (0.85 + 0.75 * fl) / uB;
    vec2 q = c / sz + vec2(t * 0.022 * (1.0 + fl), t * 0.016) + fl * 7.3;
    vec2 id = floor(q);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cell = id + vec2(float(i), float(j));
        vec2 rnd = hash22(cell + fl * 13.0);
        vec2 cc = cell + 0.2 + 0.6 * rnd + 0.15 * vec2(sin(t * 0.2 + rnd.x * 6.28), cos(t * 0.17 + rnd.y * 6.28));
        float rad = (0.17 + 0.21 * hash21(cell * 1.7 + fl)) * uA;
        float nd = bokehD(q - cc, rad, hash21(cell * 2.9));
        float disc = smoothstep(1.0, 0.86, nd);
        float rim = smoothstep(0.84, 1.0, nd) * smoothstep(1.06, 1.0, nd) * 0.5;
        float a = (0.42 + 0.50 * hash21(cell * 3.1)) * (1.0 - 0.20 * fl) * (1.0 + uBass * 0.5);
        vec3 dc = getMappedColor(fract(hash21(cell * 5.3) * 0.9 + 0.05 * fl));
        acc += dc * 1.1 * (disc * 0.42 + rim * 0.55) * a;
      }
    }
  }
  return acc;
}`;

// A sphere made of points on a latitude and longitude lattice, with faint grid lines, the far side showing through and a bloom around it.
const PTSPHERE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.62 * uB;
  float r = length(q) / R;
  vec3 col = getMappedColor(0.0) * 0.4;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    float N = max(floor(40.0 * uA * uScale + 0.5), 12.0);
    for (int s = 0; s < 2; s++) {
      float sg = s == 0 ? 1.0 : -1.0;
      vec3 n = vec3(q / R, sg * z);
      float lon = atan(n.x, n.z) + t * 0.3;
      float lat = asin(clamp(n.y, -1.0, 1.0));
      vec2 g = vec2(lon / TAU * N, lat / PI * N * 0.5);
      vec2 f = fract(g) - 0.5;
      float d = length(vec2(f.x * max(cos(lat), 0.2) * 2.0, f.y * 2.0)) * 0.5;
      float m = 1.0 - smoothstep(0.16, 0.24, d);
      vec2 gl = abs(fract(g / 6.0) - 0.5);
      float lines = smoothstep(0.47, 0.5, max(gl.x, gl.y)) * 0.25;
      float lit = sg > 0.0 ? 0.35 + 0.9 * max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0) : 0.28;
      col += getMappedColor(clamp(0.45 + 0.5 * (lat / PI + 0.5), 0.0, 0.97)) * (m + lines * 0.5) * lit * 1.3;
    }
    col += getMappedColor(0.9) * pow(1.0 - z, 2.0) * 0.3;
  }
  col += getMappedColor(0.85) * exp(-max(r - 1.0, 0.0) * 6.0) * 0.35;
  return col * (1.0 + uBass * 0.25);
}`;

// A ring-shaped torus made of points, tipped toward you, with a bright crescent that rides around it.
const PTTORUS = `
vec3 rotX(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec3 ro = rotX(vec3(0.0, 0.0, -2.4), 1.0);
  vec3 rd = rotX(normalize(vec3(q * 0.62, 1.0)), 1.0);
  float Rm = 0.62;
  float rm = 0.24 * uB;
  float tt = 0.0;
  float minD = 1e9;
  bool hit = false;
  vec3 pos = ro;
  for (int i = 0; i < 56; i++) {
    pos = ro + rd * tt;
    float d = length(vec2(length(pos.xz) - Rm, pos.y)) - rm;
    minD = min(minD, d);
    if (d < 0.002) { hit = true; break; }
    tt += d;
    if (tt > 6.0) break;
  }
  vec3 col = getMappedColor(0.0) * 0.4;
  if (hit) {
    float u = atan(pos.z, pos.x) + t * 0.25;
    vec2 dir = normalize(pos.xz);
    float v = atan(pos.y, length(pos.xz) - Rm);
    vec3 nrm = normalize(pos - vec3(dir.x * Rm, 0.0, dir.y * Rm));
    float lit = max(dot(nrm, rotX(normalize(vec3(-0.5, -0.6, -0.7)), 1.0)), 0.0);
    float Nu = max(floor(70.0 * uA * uScale + 0.5), 16.0);
    vec2 g = vec2(u / TAU * Nu, v / TAU * Nu * rm / Rm);
    vec2 f = fract(g) - 0.5;
    float m = 1.0 - smoothstep(0.14, 0.26, length(f));
    float cr = pow(0.5 + 0.5 * cos(u - 1.0 - t * 0.5), 8.0);
    col += getMappedColor(clamp(0.35 + 0.5 * cr + 0.2 * lit, 0.0, 0.97)) * m * (0.35 + 0.9 * lit + 1.4 * cr);
  }
  col += getMappedColor(0.85) * exp(-max(minD, 0.0) * 9.0) * 0.3;
  return col * (1.0 + uBass * 0.25);
}`;

// A grid of small dots, each circling the middle of its own cell on a faint ring, the phase rolling across the grid.
const ORBITGRID = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(9.0 * uA * uScale + 0.5), 3.0);
  vec2 g = q * N * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float ph = (id.x + id.y) * 0.55 + hash21(id) * 0.8;
  float ro = 0.27 * uB;
  float ang = t * 1.1 * (mod(id.x + id.y, 2.0) * 0.6 + 0.7) + ph;
  vec2 dp = ro * vec2(cos(ang), sin(ang));
  float aa = N / uSize.y;
  float dm = 1.0 - smoothstep(0.12 - aa, 0.12 + aa, length(f - dp));
  float rm = (1.0 - smoothstep(0.0, aa * 1.5 + 0.006, abs(length(f) - ro))) * 0.25;
  float cm = 1.0 - smoothstep(0.03 - aa, 0.03 + aa, length(f));
  vec3 col = getMappedColor(0.0) * 0.9;
  col += getMappedColor(0.55) * rm * 0.7;
  col = mix(col, getMappedColor(clamp(0.25 + 0.7 * fract(ph * 0.15), 0.0, 0.97)) * 1.2, dm);
  col = mix(col, getMappedColor(0.85), cm * 0.6);
  return col * (1.0 + uBass * 0.2);
}`;

// A grid of cells, each holding three concentric open rings that turn at their own speeds, alternating direction.
const ARCCELLS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(5.0 * uA * uScale + 0.5), 2.0);
  vec2 g = q * N * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float r = length(f);
  float a = atan(f.y, f.x);
  float h = hash21(id);
  float aa = N / uSize.y;
  vec3 col = getMappedColor(0.0) * 0.9;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float rk = 0.11 + 0.115 * fk;
    float w = 0.03 * uB;
    float dir = mod(fk, 2.0) * 2.0 - 1.0;
    float turn = fract(a / TAU + dir * t * (0.12 + 0.05 * fk) + h + fk * 0.31);
    float arc = smoothstep(0.0, 0.015, turn) * (1.0 - smoothstep(0.68, 0.7, turn));
    float m = (1.0 - smoothstep(w - aa, w + aa, abs(r - rk))) * arc;
    col = mix(col, getMappedColor(clamp(0.2 + 0.25 * fk + 0.4 * h, 0.0, 0.97)) * 1.15, m);
  }
  return col * (1.0 + uBass * 0.2);
}`;

// A grid of small flat glyphs that morph from circle to square to cross to diamond, the change rolling across the grid as a wave.
const GLYPHFIELD = `
float sdGlyph(vec2 f, float k, float r) {
  vec2 a = abs(f);
  if (k < 0.5) return length(f) - r;
  if (k < 1.5) return max(a.x, a.y) - r * 0.9;
  if (k < 2.5) return min(max(a.x - r, a.y - r * 0.3), max(a.x - r * 0.3, a.y - r));
  return (a.x + a.y) * 0.7071 - r * 0.95;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(14.0 * uA * uScale + 0.5), 4.0);
  vec2 g = q * N * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float s = fract(0.12 * (id.x + id.y * 0.7) + t * 0.12) * 4.0;
  float k0 = floor(s);
  float k1 = mod(k0 + 1.0, 4.0);
  float mk = smoothstep(0.55, 1.0, fract(s));
  float r = 0.3 * uB * (0.85 + 0.15 * sin(t * 1.3 + id.x * 0.7 + id.y * 0.5));
  float d = mix(sdGlyph(f, k0, r), sdGlyph(f, k1, r), mk);
  float aa = N / uSize.y;
  float m = 1.0 - smoothstep(-aa, aa, d);
  vec3 bg = getMappedColor(0.0) * 0.9;
  vec3 fg = getMappedColor(clamp(0.15 + 0.8 * fract(hash21(id) * 0.7 + 0.3 * s / 4.0), 0.0, 0.97)) * 1.15;
  return mix(bg, fg, m) * (1.0 + uBass * 0.2);
}`;

// A grid of flat tiles, each carrying its own glyph (quarter-disc, plus, diamond, bar, half-disc, pair of dots) turned a quarter at a time, re-rolling tile by tile.
const GLYPHTILES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(6.0 * uA * uScale + 0.5), 3.0);
  vec2 g = q * N * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float roll = floor(t * 0.35 * uB + hash21(id) * 5.0);
  float h = hash21(id + roll * 3.17);
  float h2 = hash21(id * 1.7 + roll * 5.3 + 2.0);
  float rot = floor(h2 * 4.0);
  vec2 e = f;
  for (int i = 0; i < 3; i++) { if (float(i) < rot) e = vec2(-e.y, e.x); }
  vec2 a = abs(e);
  float kind = floor(h * 6.0);
  float d;
  if (kind < 0.5) d = length(e + 0.5) - 0.8;
  else if (kind < 1.5) d = min(max(a.x - 0.36, a.y - 0.1), max(a.x - 0.1, a.y - 0.36));
  else if (kind < 2.5) d = a.x + a.y - 0.38;
  else if (kind < 3.5) { vec2 pp = vec2(max(a.x - 0.26, 0.0), a.y); d = length(pp) - 0.12; }
  else if (kind < 4.5) d = max(length(e) - 0.38, e.y);
  else d = min(length(e - vec2(-0.2, 0.0)) - 0.13, length(e - vec2(0.2, 0.0)) - 0.13);
  float aa = N / uSize.y;
  float edge = max(abs(f.x), abs(f.y));
  float pm = 1.0 - smoothstep(0.47 - aa, 0.47 + aa, edge);
  vec3 panel = getMappedColor(clamp(0.05 + 0.4 * hash21(id + 9.0 + roll), 0.0, 0.97));
  vec3 glyph = getMappedColor(clamp(0.55 + 0.4 * h, 0.0, 0.97)) * 1.1;
  vec3 col = mix(getMappedColor(0.0) * 0.5, panel, pm);
  col = mix(col, glyph, (1.0 - smoothstep(-aa, aa, d)) * pm);
  return col * (1.0 + uBass * 0.2);
}`;

// A vase of glowing points turning on its axis: its outline bulges with the live sound, one band of the spectrum per height.
const PTVASE = `
float vaseSpec(float x, float t) {
  float i = clamp(x, 0.0, 1.0) * 31.0;
  int i0 = int(floor(i));
  float live = mix(uSpec[i0], uSpec[min(i0 + 1, 31)], fract(i));
  float demo = (0.5 + 0.5 * sin(x * 7.0 + t * 0.9)) * (0.6 + 0.4 * sin(x * 17.0 - t * 1.3)) * 0.8 + 0.1;
  return mix(demo, live, uSpecOn);
}
float vaseDots(float phi, float y, float nz, float N) {
  vec2 g = vec2(phi / TAU * N, y * N * 0.55);
  vec2 f = fract(g) - 0.5;
  float d = length(vec2(f.x * max(nz, 0.3), f.y));
  return 1.0 - smoothstep(0.2, 0.3, d);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float y = q.y;
  float yn = clamp(y / 0.88 * 0.5 + 0.5, 0.0, 1.0);
  float band = vaseSpec(yn, t);
  float cap = pow(max(1.0 - pow(abs(y) / 0.88, 4.0), 0.0), 0.5);
  float w = max((0.2 + 0.13 * sin(y * 3.4 + t * 0.5) + 0.22 * band) * uB * cap, 0.001);
  vec3 col = getMappedColor(0.0) * 0.5;
  float N = max(floor(34.0 * uA * uScale + 0.5), 12.0);
  if (abs(y) < 0.88 && abs(q.x) < w) {
    float u = q.x / w;
    float nz = sqrt(max(1.0 - u * u, 0.0));
    float ph = asin(clamp(u, -1.0, 1.0)) + t * 0.35;
    float front = vaseDots(ph, y, nz, N);
    float back = vaseDots(PI - ph, y, nz, N) * 0.3;
    vec3 c = getMappedColor(clamp(0.3 + 0.6 * band + 0.15 * nz, 0.0, 0.97));
    col += c * (front * (0.4 + 0.9 * nz) + back) * 1.3;
  }
  float dist = max(abs(q.x) - w, 0.0) + max(abs(y) - 0.88, 0.0);
  col += getMappedColor(0.8) * exp(-dist * 9.0) * (0.12 + 0.3 * band) * (1.0 + uBass * 0.4);
  return col;
}`;

// A tidy matrix of dots that breaks up behind a sweeping front: the dots shrink, wander and drop out, then the front returns.
const DOTDISSOLVE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = max(floor(26.0 * uA * uScale + 0.5), 8.0);
  vec2 g = q * N * 0.5;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float front = 1.6 * sin(t * 0.35);
  float cx = (id.x + 0.5) * 2.0 / N;
  float disp = clamp(smoothstep(front - 0.3, front + 0.3, cx + 0.35 * (vnoise(id * 0.15 + t * 0.1) - 0.5)) * uB, 0.0, 1.0);
  vec2 hh = hash22(id + 3.1);
  vec2 off = (hh - 0.5) * 0.5 * disp;
  float rad = 0.28 * (1.0 - 0.6 * disp * hh.x);
  float keep = step(disp * 0.75, hash21(id + 7.7));
  float aa = N / uSize.y;
  float m = (1.0 - smoothstep(-aa, aa, length(f - off) - rad)) * keep;
  vec3 col = getMappedColor(0.0) * 0.9;
  col = mix(col, getMappedColor(clamp(0.2 + 0.7 * (0.6 * hh.y + 0.4 * (1.0 - disp)), 0.0, 0.97)) * 1.15, m);
  return col * (1.0 + uBass * 0.2);
}`;

// A sphere of points laid out on a golden-angle spiral, so they sit evenly with no poles, turning slowly with the far side showing through.
const FIBSPHERE = `
vec4 fibNearest(vec3 p, float n) {
  const float PHI = 1.61803398875;
  float m = 1.0 - 1.0 / n;
  float phi = min(atan(p.y, p.x), PI);
  float cosT = p.z;
  float k = max(2.0, floor(log(n * PI * 2.2360679 * (1.0 - cosT * cosT)) / log(PHI + 1.0)));
  float Fk = pow(PHI, k) / 2.2360679;
  vec2 F = vec2(floor(Fk + 0.5), floor(Fk * PHI + 0.5));
  vec2 ka = -2.0 * F / n;
  vec2 kb = 2.0 * PI * (fract((F + 1.0) * PHI) - (PHI - 1.0));
  mat2 iB = mat2(ka.y, -ka.x, -kb.y, kb.x) / (ka.y * kb.x - ka.x * kb.y);
  vec2 c = floor(iB * vec2(phi, cosT - m));
  float best = 8.0;
  vec3 bp = vec3(0.0, 0.0, 1.0);
  for (int s = 0; s < 4; s++) {
    vec2 o = vec2(float(s - (s / 2) * 2), float(s / 2));
    float ct = clamp(dot(ka, o + c) + m, -1.0, 1.0);
    float i = floor(n * 0.5 - ct * n * 0.5);
    float ph = TAU * fract(i * PHI);
    float st = sqrt(max(1.0 - ct * ct, 0.0));
    vec3 qq = vec3(cos(ph) * st, sin(ph) * st, ct);
    float sq = dot(qq - p, qq - p);
    if (sq < best) { best = sq; bp = qq; }
  }
  return vec4(bp, sqrt(best));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.62 * uB;
  float r = length(q) / R;
  vec3 col = getMappedColor(0.0) * 0.4;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    float N = max(floor(600.0 * uA * uScale + 0.5), 80.0);
    float ca = cos(t * 0.35), sa = sin(t * 0.35);
    float tc = cos(0.5), ts = sin(0.5);
    float sp = sqrt(4.0 * PI / N);
    for (int s = 0; s < 2; s++) {
      float sg = s == 0 ? 1.0 : -1.0;
      vec3 n = vec3(q / R, sg * z);
      vec3 w = vec3(ca * n.x + sa * n.z, n.y, -sa * n.x + ca * n.z);
      w = vec3(w.x, tc * w.y - ts * w.z, ts * w.y + tc * w.z);
      vec4 f = fibNearest(vec3(w.x, w.z, w.y), N);
      float d = f.w;
      float m = 1.0 - smoothstep(sp * 0.2, sp * 0.34, d);
      float lit = sg > 0.0 ? 0.35 + 0.9 * max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0) : 0.26;
      col += getMappedColor(clamp(0.4 + 0.55 * fract(f.z * 0.5 + 0.5), 0.0, 0.97)) * m * lit * 1.4;
    }
    col += getMappedColor(0.9) * pow(1.0 - z, 2.0) * 0.3;
  }
  col += getMappedColor(0.85) * exp(-max(r - 1.0, 0.0) * 6.0) * 0.35;
  return col * (1.0 + uBass * 0.25);
}`;

// A sphere drawn as a few tilted great-circle rings that drift and cross, like an old astronomer's armillary, with the far rings dimmer behind.
const ARMILLARY = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float R = 0.62 * uB;
  float r = length(q) / R;
  vec3 col = getMappedColor(0.0) * 0.4;
  float K = clamp(floor(2.0 + 4.0 * uA * uScale + 0.5), 3.0, 9.0);
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    for (int s = 0; s < 2; s++) {
      float sg = s == 0 ? 1.0 : -1.0;
      vec3 n = vec3(q / R, sg * z);
      float lit = sg > 0.0 ? 0.45 + 0.8 * max(dot(n, normalize(vec3(-0.5, -0.55, 0.7))), 0.0) : 0.3;
      for (int i = 0; i < 9; i++) {
        if (float(i) >= K) break;
        float a = float(i) / K * PI + t * (0.18 + 0.05 * float(i));
        float b = 0.9 + 0.55 * sin(t * 0.21 + float(i) * 1.7);
        vec3 ax = normalize(vec3(cos(a) * sin(b), cos(b), sin(a) * sin(b)));
        float d = abs(dot(n, ax));
        float w = 0.022 / (0.6 + 0.4 * sqrt(max(1.0 - d * d, 0.0)));
        float m = 1.0 - smoothstep(w, w * 1.7, d);
        col += getMappedColor(clamp(0.3 + 0.65 * float(i) / K, 0.0, 0.97)) * m * lit * 1.5;
      }
    }
    col += getMappedColor(0.9) * pow(1.0 - z, 2.0) * 0.25;
  }
  col += getMappedColor(0.85) * exp(-max(r - 1.0, 0.0) * 6.0) * 0.3;
  return col * (1.0 + uBass * 0.25);
}`;

// Large flat washes of colour, one palette colour per band, soft where they meet, sliding across the screen and swelling with the bass.
const WASHES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float K = clamp(floor(3.0 + 3.0 * uA * uScale + 0.5), 3.0, 10.0);
  float soft = 0.02 + 0.22 * clamp(uB - 0.4, 0.0, 1.6) / 1.6;
  float a = 0.5 + t * 0.03;
  vec2 dir = vec2(cos(a), sin(a));
  vec2 nrm = vec2(-dir.y, dir.x);
  float s = dot(q, dir) * 0.5 + 0.5;
  s += 0.07 * sin(dot(q, nrm) * 2.4 + t * 0.5) * (1.0 + uBass * 1.2);
  float x = s * K + t * 0.12;
  float id = floor(x);
  float f = fract(x);
  float h0 = hash21(vec2(mod(id, 64.0), uSeed));
  float h1 = hash21(vec2(mod(id + 1.0, 64.0), uSeed));
  vec3 c0 = getMappedColor(0.12 + 0.82 * h0);
  vec3 c1 = getMappedColor(0.12 + 0.82 * h1);
  vec3 col = mix(c0, c1, smoothstep(1.0 - soft, 1.0, f));
  return col * (1.0 + uBass * 0.2);
}`;

// Flat colour blocks cut by ruled lines, in the manner of 1960s geometric painting; the cuts drift slowly.
const COLORBLOCKS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  // Made smaller, the arrangement is mirrored past its own edges to fill the frame.
  vec2 u = uFit > 1.0 ? 1.0 - abs(mod(fit(uv), 2.0) - 1.0) : fit(uv);
  int L = int(clamp(floor(2.0 + 3.0 * uA * uScale / uFit + 0.5), 2.0, 6.0));
  vec2 lo = vec2(0.0), hi = vec2(1.0);
  for (int i = 0; i < 6; i++) {
    if (i >= L) break;
    float h = hash21(floor(lo * 97.0) + floor(hi * 53.0) + float(i) * 7.3 + uSeed);
    float w = (i - (i / 2) * 2) == 0 ? hi.x - lo.x : hi.y - lo.y;
    float k = 0.3 + 0.4 * h + 0.07 * sin(t * 0.35 + h * 6.28);
    if ((i - (i / 2) * 2) == 0) {
      float sp = lo.x + w * k;
      if (u.x < sp) hi.x = sp; else lo.x = sp;
    } else {
      float sp = lo.y + w * k;
      if (u.y < sp) hi.y = sp; else lo.y = sp;
    }
  }
  float hc = hash21(floor(lo * 131.0) + floor(hi * 71.0) + uSeed);
  float pick = floor(hc * 5.0) / 4.0;
  vec3 col = getMappedColor(0.12 + 0.82 * pick) * (0.9 + 0.35 * uBass * hc);
  vec2 asp = vec2(uSize.x / uSize.y, 1.0);
  float d = min(min(u.x - lo.x, hi.x - u.x) * asp.x, min(u.y - lo.y, hi.y - u.y));
  float lw = 0.006 + 0.02 * clamp(uB - 0.4, 0.0, 1.6) / 1.6;
  col = mix(getMappedColor(0.0) * 0.25, col, smoothstep(lw * 0.7, lw, d));
  return col;
}`;

// Four layers of twinkling stars drifting past at different speeds, flaring on every kick.
const STARFIELD = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  vec3 col = getMappedColor(0.0) * 0.3;
  float dens = clamp(uA * uScale, 0.3, 3.0);
  float spd = uB;
  float ang = 0.3 + t * 0.012;
  vec2 dir = vec2(cos(ang), sin(ang));
  for (int Ly = 0; Ly < 4; Ly++) {
    float fl = float(Ly);
    float sc = (5.0 + fl * 4.5) * (0.6 + 0.5 * dens);
    vec2 pos = q * sc + dir * t * spd * (0.25 + 0.3 * fl);
    vec2 id = floor(pos);
    vec2 f = fract(pos) - 0.5;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j));
        vec2 cid = id + o;
        float h = hash21(cid + fl * 17.3 + uSeed);
        if (h < 0.5) continue;
        vec2 sp = o + (hash22(cid + fl * 3.1) - 0.5) * 0.8;
        float d = length(f - sp);
        float rad = (0.025 + 0.07 * hash21(cid + 9.1)) * (1.0 + 0.5 * uBass);
        float tw = 0.65 + 0.35 * sin(t * (1.5 + 4.0 * h) + h * 40.0);
        float core = exp(-d * d / (rad * rad));
        float halo = 0.012 / (d + 0.04);
        col += getMappedColor(0.5 + 0.45 * hash21(cid + 4.4)) * (core * 1.7 + halo * 0.25) * tw;
      }
    }
  }
  col *= 1.0 + uBass * 0.45;
  col += getMappedColor(0.9) * uBass * uBass * 0.08;
  return col;
}`;

// Drifting stars joined to their near neighbours by thin lines, the links reaching further on every kick.
const CONSTELLATION = `
float segd(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float sc = 2.6 * (0.6 + 0.5 * clamp(uA * uScale, 0.3, 3.0));
  float spd = clamp(uB, 0.4, 2.0);
  vec2 pos = q * sc + vec2(t * 0.05, t * 0.03);
  vec2 id = floor(pos);
  vec2 f = fract(pos);
  vec2 P[9];
  for (int k = 0; k < 9; k++) {
    vec2 o = vec2(float(k - (k / 3) * 3 - 1), float(k / 3 - 1));
    vec2 hh = hash22(id + o + uSeed);
    P[k] = o + 0.5 + 0.38 * sin(t * 0.5 * spd + 6.2831 * hh + vec2(0.0, 1.6));
  }
  vec3 col = getMappedColor(0.0) * 0.3;
  float reach = 1.25 + 0.5 * uBass;
  for (int i = 0; i < 9; i++) {
    float d = length(f - P[i]);
    float tw = 0.7 + 0.3 * sin(t * 2.0 + float(i) * 2.3 + id.x * 3.1);
    col += getMappedColor(0.8) * (exp(-d * d / 0.0016) * 1.6 + 0.01 / (d + 0.03) * 0.25) * tw;
    for (int j = i + 1; j < 9; j++) {
      float len = length(P[i] - P[j]);
      if (len < reach) {
        float w = (1.0 - len / reach);
        col += getMappedColor(0.45 + 0.3 * w) * smoothstep(0.016, 0.0, segd(f, P[i], P[j])) * w * 0.9;
      }
    }
  }
  return col * (1.0 + uBass * 0.3);
}`;

// A grid of rounded cells whose rows and columns grow toward the middle and shrink toward the edges, so big capsules sit in the centre and little ones round the border; the warp breathes slowly and pulls in on every kick.
const WARPGRID = `
float wgAxis(float x, float n, float r, out float lo, out float hi) {
  float c = (n - 1.0) * 0.5;
  float tot = 0.0;
  for (int i = 0; i < 15; i++) {
    if (float(i) >= n) break;
    tot += pow(r, abs(float(i) - c));
  }
  float acc = 0.0;
  lo = 0.0; hi = 1.0;
  for (int i = 0; i < 15; i++) {
    if (float(i) >= n) break;
    float w = pow(r, abs(float(i) - c)) / tot;
    if (x < acc + w || float(i) == n - 1.0) { lo = acc; hi = acc + w; return float(i); }
    acc += w;
  }
  return 0.0;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  float k = clamp(1.0 + 2.2 * uA * uScale, 1.0, 7.0);
  float n = 2.0 * floor(k) + 1.0;
  float w = clamp((uB - 0.2) / 1.2, 0.0, 1.0);
  float r = clamp(mix(0.95, 0.3, w) + 0.1 * sin(t * 0.45) - 0.12 * uBass, 0.25, 1.0);
  float lx, hx, ly, hy;
  float ix = wgAxis(uv.x, n, r, lx, hx);
  float iy = wgAxis(uv.y, n, r, ly, hy);
  vec2 asp = vec2(uSize.x / uSize.y, 1.0);
  vec2 ctr = vec2(lx + hx, ly + hy) * 0.5;
  vec2 h = vec2(hx - lx, hy - ly) * 0.5 * 0.86 * asp;
  vec2 d = (uv - ctr) * asp;
  float rad = min(h.x, h.y);
  vec2 qd = abs(d) - h + rad;
  float sd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - rad;
  float aa = 1.5 / uSize.y;
  float cov = smoothstep(aa, -aa, sd);
  float c0 = (n - 1.0) * 0.5;
  float dist = length(vec2(ix - c0, iy - c0)) / (c0 * 1.4142 + 0.001);
  float x = dist * 0.9 + t * 0.04 + 0.08 * hash21(vec2(ix, iy) + uSeed);
  float ci = 0.14 + 0.82 * abs(fract(x) * 2.0 - 1.0);
  vec3 ink = getMappedColor(ci);
  vec3 ground = getMappedColor(0.0) * 0.45;
  return mix(ground, ink * (1.0 + uBass * 0.3), cov);
}`;

// Leaf-shaped petals mirrored in both directions across a tiled grid, every other tile turned a quarter, with a little bud where four petals meet. The tiles drift slowly and the petals swell on every kick.
const PETALTILES = `
float ptSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
float ptLens(vec2 p, vec2 c, vec2 ax, float len, float wd) {
  float R = (len * len + wd * wd) / (2.0 * wd);
  vec2 pr = vec2(-ax.y, ax.x);
  vec2 q = p - c;
  float x = dot(q, ax), y = dot(q, pr);
  float e = R - wd;
  return max(length(vec2(x, y - e)) - R, length(vec2(x, y + e)) - R);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = clamp(floor(2.0 + 2.0 * uA * uScale + 0.5), 2.0, 9.0);
  float wd = 0.05 + 0.12 * clamp((uB - 0.2) / 1.6, 0.0, 1.0) + 0.02 * uBass;
  vec2 g = q * N * 0.5 + vec2(t * 0.04, t * 0.025);
  vec2 id = floor(g);
  vec2 m = abs(fract(g) - 0.5);
  float par = mod(id.x + id.y, 2.0);
  if (par > 0.5) m = m.yx;
  vec2 ax = vec2(0.7071);
  float sd = ptLens(m, vec2(0.25), ax, 0.29, wd);
  float aa = 1.2 / (uSize.y * 0.5) * N * 0.5;
  float cov = smoothstep(aa, -aa, sd);
  float dc = length(m);
  float cov2 = smoothstep(aa, -aa, dc - 0.05 - 0.03 * uBass);
  float h = hash21(id + uSeed);
  vec3 ground = getMappedColor(0.0) * 0.5;
  vec3 petal = getMappedColor(0.2 + 0.35 * par + 0.3 * h);
  vec3 bud = getMappedColor(0.88);
  vec3 col = mix(ground, petal, cov);
  col = mix(col, bud, cov2);
  return col * (1.0 + uBass * 0.25);
}`;

// A sheer net curtain hung in soft pleats in front of a slowly drifting colour wash: a fine diamond mesh that bunches and thins across each fold, with pale highlights on the crests. The folds sway and the net billows on every kick.
const TULLECURTAIN = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float asp = uSize.x / uSize.y;
  float nf = clamp(floor(2.0 + 3.0 * uA * uScale + 0.5), 2.0, 12.0);
  float sw = 0.55 + 0.35 * uBass;
  float ph = (uv.x + 0.035 * sin(uv.y * 2.4 + t * 0.35) + 0.02 * sin(uv.y * 5.1 - t * 0.5)) * nf * 3.14159;
  float fold = sin(ph);
  float depth = fold * 0.5 + 0.5;
  float comp = 1.0 + 0.35 * cos(ph) * sw;
  float yb = uv.y + 0.03 * sin(uv.x * 4.0 + t * 0.3);
  float xb = uv.y * 0.6 + 0.3 * sin(uv.x * 3.0 + t * 0.2) + t * 0.025;
  float ci = 0.1 + 0.82 * abs(fract(xb) * 2.0 - 1.0);
  vec3 base = getMappedColor(ci);
  float mn = 38.0;
  vec2 mq = vec2((uv.x + 0.5 * sin(ph) / (nf * 3.14159) * 0.35) * asp * comp, yb) * mn;
  float a = mq.x + mq.y, b = mq.x - mq.y;
  float dth = min(abs(fract(a) - 0.5), abs(fract(b) - 0.5));
  float aa = 0.9 * mn / uSize.y;
  float tw = 0.07 + 0.08 * clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float thread = smoothstep(tw + aa, tw - aa, dth);
  float hole = smoothstep(0.5 - tw * 1.5, 0.5, max(abs(fract(a) - 0.5), abs(fract(b) - 0.5)));
  float veilA = 0.14 + 0.22 * pow(depth, 2.0) + 0.1 * clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  vec3 veil = mix(getMappedColor(0.92), vec3(1.0), 0.45);
  vec3 col = base * (1.0 - 0.28 * (1.0 - depth) * sw);
  col = mix(col, veil, veilA);
  float tl = thread * (0.28 + 0.5 * depth);
  col = mix(col, veil, tl);
  col += veil * 0.12 * pow(depth, 6.0);
  col *= 1.0 + uBass * 0.15;
  return col;
}`;

// A canvas of tiny crossed stitches whose thread colours follow a slow banded pattern over woven cloth, with the weave holes showing between them. The pattern drifts sideways and the stitches puff on every kick.
const CROSSSTITCH = `
float csSeg(vec2 p, vec2 a, vec2 b, out float along) {
  vec2 pa = p - a, ba = b - a;
  along = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * along);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  float cn = clamp(floor(5.0 + 7.0 * uA * uScale), 4.0, 30.0);
  vec2 asp = vec2(uSize.x / uSize.y, 1.0);
  vec2 g = uv * asp * cn + vec2(t * 0.15, 0.0);
  vec2 id = floor(g);
  vec2 f = fract(g);
  float fv = 0.5 + 0.28 * sin(id.x * 0.33 + t * 0.14) + 0.22 * sin(id.y * 0.41 - t * 0.11 + id.x * 0.17);
  fv += 0.08 * (hash21(id + uSeed) - 0.5);
  float lv = floor(clamp(fv, 0.0, 0.999) * 5.0);
  vec3 ground = getMappedColor(0.0) * 0.5;
  float weave = 0.5 + 0.5 * sin(f.x * 6.2832 * 2.0) * sin(f.y * 6.2832 * 2.0);
  ground *= 0.85 + 0.25 * weave;
  float hole = 1.0 - smoothstep(0.06, 0.12, length(f) );
  hole = max(hole, 1.0 - smoothstep(0.06, 0.12, length(f - vec2(1.0, 0.0))));
  hole = max(hole, 1.0 - smoothstep(0.06, 0.12, length(f - vec2(0.0, 1.0))));
  hole = max(hole, 1.0 - smoothstep(0.06, 0.12, length(f - vec2(1.0, 1.0))));
  vec3 col = ground * (1.0 - 0.45 * hole);
  if (lv > 0.5) {
    float th = 0.08 + 0.07 * clamp((uB - 0.2) / 1.6, 0.0, 1.0) + 0.015 * uBass;
    float aa = 1.3 * cn / uSize.y;
    float al1, al2;
    float d1 = csSeg(f, vec2(0.14), vec2(0.86), al1);
    float d2 = csSeg(f, vec2(0.14, 0.86), vec2(0.86, 0.14), al2);
    float ci = 0.12 + 0.8 * (lv - 1.0) / 3.0;
    vec3 ink = getMappedColor(ci);
    float c1 = smoothstep(th + aa, th - aa, d1);
    float c2 = smoothstep(th + aa, th - aa, d2);
    float tex1 = 0.9 + 0.1 * sin(al1 * 40.0);
    float tex2 = 0.95 + 0.14 * sin(al2 * 40.0) + 0.1 * (1.0 - d2 / th);
    col = mix(col, ink * 0.72 * tex1, c1);
    col = mix(col, ink * tex2 * (1.0 + 0.25 * uBass), c2);
  }
  return col;
}`;

// Flat concentric rings, each cut across by one straight line into two colours, with every ring turning at its own speed and alternate rings turning the other way, so the halves line up and break apart. The rings swell a little on every kick.
const SPLITRINGS = `
vec3 srPick(float k) {
  float m = mod(k, 4.0);
  return getMappedColor(0.08 + 0.28 * m);
}
vec3 srRing(float i, vec2 q, float t, float spread) {
  float dir = mod(i, 2.0) < 0.5 ? 1.0 : -1.0;
  float rot = t * 0.22 * dir * (0.6 + 0.28 * i * spread) + i * 1.37 + uSeed;
  float a = atan(q.y, q.x) + rot;
  float sd = length(q) * sin(a);
  float aa = 2.0 / uSize.y;
  float h = smoothstep(-aa, aa, sd);
  return mix(srPick(i + 2.0), srPick(i), h);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float nR = clamp(floor(3.0 + 3.0 * uA * uScale + 0.5), 3.0, 10.0);
  float spread = clamp(uB, 0.4, 2.0);
  float r = length(q) * (1.0 + 0.04 * uBass * sin(length(q) * 9.0));
  float R = r * nR * 0.5;
  float i = floor(R);
  float f = fract(R);
  float ed = min(f, 1.0 - f) / (nR * 0.5);
  float nb = f < 0.5 ? max(i - 1.0, 0.0) : i + 1.0;
  float aa = 2.0 / uSize.y;
  vec3 c = srRing(i, q, t, spread);
  vec3 cn = srRing(nb, q, t, spread);
  c = mix(c, cn, 0.5 * (1.0 - smoothstep(0.0, aa * 1.5, ed)));
  return c * (1.0 + uBass * 0.2);
}`;

// A field of flat discs, each split by a straight line into two colours, the line sliding across like a moon changing phase while the disc swells and shrinks. Discs puff out on every kick.
const HALFMOONS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float nr = clamp(floor(2.0 + 2.0 * uA * uScale + 0.5), 2.0, 8.0);
  float cs = 2.0 / nr;
  vec2 id = floor(q / cs + 0.5);
  vec2 lc = q - id * cs;
  float h = hash21(id + uSeed);
  float h2 = hash21(id * 1.7 + uSeed + 3.1);
  float spd = 0.45 + 0.5 * clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float pulse = 0.5 + 0.5 * sin(t * 0.55 + h * 6.2832 + id.x * 0.9);
  float rad = cs * 0.46 * (0.22 + 0.78 * pulse) * (1.0 + 0.18 * uBass);
  float th = h2 * 6.2832 + t * 0.3 * (h - 0.5);
  vec2 nrm = vec2(cos(th), sin(th));
  float off = 0.7 * sin(t * spd + h * 6.2832) * rad;
  float sd = dot(lc, nrm) - off;
  float aa = 2.0 / uSize.y;
  float disc = smoothstep(aa, -aa, length(lc) - rad);
  float half_ = smoothstep(-aa, aa, sd);
  vec3 bg = getMappedColor(0.04) * 0.9;
  float ia = floor(h * 3.0);
  vec3 ca = getMappedColor(0.3 + 0.08 * ia);
  vec3 cb = getMappedColor(0.9 - 0.08 * ia);
  vec3 col = mix(ca, cb, half_);
  return mix(bg, col * (1.0 + uBass * 0.18), disc);
}`;

// Rings of big flat discs stacked from the outside in, each ring turning against the one before it, so the overlaps build a camellia-like rosette around a small square at the centre. The discs swell a little on every kick.
const OVERLAPROSETTE = `
vec3 orPick(float k) { return getMappedColor(0.08 + 0.28 * mod(k, 4.0)); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float M = clamp(floor(4.0 + 2.0 * uA * uScale + 0.5), 4.0, 12.0);
  float tw = clamp(uB, 0.4, 2.0);
  float sector = 6.2832 / M;
  float ang = atan(q.y, q.x);
  float aa = 2.0 / uSize.y;
  vec3 col = getMappedColor(0.04) * 0.9;
  for (int j = 0; j < 7; j++) {
    float fj = float(j);
    float rho = 1.05 * pow(0.62, fj);
    float s = rho * (0.66 + 0.05 * uBass);
    float dir = mod(fj, 2.0) < 0.5 ? 1.0 : -1.0;
    float rot = t * 0.14 * dir * (0.5 + 0.5 * tw) + fj * 0.45 * tw + uSeed;
    float base = floor((ang - rot) / sector + 0.5);
    for (int k = -1; k <= 1; k++) {
      float idx = base + float(k);
      float ca = idx * sector + rot;
      vec2 c = rho * vec2(cos(ca), sin(ca));
      float cov = smoothstep(aa, -aa, length(q - c) - s);
      vec3 pc = orPick(fj + 2.0 * mod(idx, 2.0) + 1.0);
      col = mix(col, pc, cov);
    }
  }
  float rs = 0.12 * 0.62 * 0.62 * 0.62;
  float sr = t * 0.2 + uSeed;
  vec2 rq = vec2(cos(sr) * q.x + sin(sr) * q.y, -sin(sr) * q.x + cos(sr) * q.y);
  float sq = smoothstep(aa, -aa, max(abs(rq.x), abs(rq.y)) - 0.045);
  col = mix(col, orPick(0.0) * 0.8 + getMappedColor(0.04) * 0.2, sq);
  return col * (1.0 + uBass * 0.18);
}`;

// Flat colour blades spiralling into the centre, each edge cut into saw teeth that march along the spiral as it slowly turns. The teeth bite deeper on every kick.
const SAWSWIRL = `
vec3 swPick(float k) { return getMappedColor(0.08 + 0.28 * mod(k, 4.0)); }
float swW(vec2 q, float N, float zamp, float zf, float t) {
  float r = length(q);
  float lr = log(r + 0.03);
  float a = atan(q.y, q.x);
  float zig = fract(lr * zf - t * 0.12) * zamp;
  return (a + 1.3 * lr + t * 0.18) * N / 6.2832 + zig;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = 4.0 * clamp(floor(1.0 + uA * uScale + 0.5), 1.0, 4.0);
  float zamp = 0.3 + 0.6 * clamp((uB - 0.2) / 1.6, 0.0, 1.0) + 0.1 * uBass;
  float zf = 4.2;
  float r = length(q);
  float w = swW(q, N, zamp, zf, t);
  float i = floor(w);
  float fr = fract(w);
  float de = min(fr, 1.0 - fr);
  float gw = (N / 6.2832 * 1.5 + 2.0 * zamp * zf) / max(r, 0.04) * 2.0 / uSize.y * 1.5;
  vec3 c = swPick(i);
  float nb = fr < 0.5 ? i - 1.0 : i + 1.0;
  vec3 cn = swPick(nb);
  c = mix(c, cn, 0.5 * (1.0 - smoothstep(0.0, gw, de)));
  return c * (1.0 + uBass * 0.18);
}`;

// One rim-lit disc on a flat colour ground: a hot rim fading through a mid tone to a dark core. It swells and shrinks, the dark core opening and closing like an iris, and at its smallest it can vanish and return. It swells on every kick.
const BREATHINGORB = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float depth = clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float Rmax = clamp(0.35 + 0.3 * uA * uScale, 0.3, 0.95);
  float b = 0.5 + 0.5 * sin(t * 0.45);
  b = clamp(b + 0.25 * uBass, 0.0, 1.0);
  float amt = mix(0.75, 0.0, depth);
  float sz = amt + (1.0 - amt) * smoothstep(0.0, 1.0, b);
  float R = Rmax * sz;
  float hole = 0.62 * smoothstep(0.25, 0.9, b) * mix(0.5, 1.0, depth);
  vec3 bg = getMappedColor(0.04);
  vec3 core = getMappedColor(0.3);
  vec3 mid = getMappedColor(0.62);
  vec3 rim = getMappedColor(0.95);
  float r = length(q);
  float d = r / max(R, 0.001);
  float rp = smoothstep(hole, 1.0, d);
  vec3 ramp = rp < 0.6 ? mix(core, mid, smoothstep(0.0, 0.6, rp)) : mix(mid, rim, smoothstep(0.6, 1.0, rp));
  float aa = 2.5 / uSize.y;
  float cov = smoothstep(aa, -aa, r - R) * step(0.004, R);
  float glow = exp(-max(r - R, 0.0) * 9.0) * 0.35 * step(0.004, R);
  vec3 col = mix(bg, rim, glow * (1.0 - cov));
  col = mix(col, ramp, cov);
  return col * (1.0 + uBass * 0.12);
}`;

// A grid of rim-lit orbs, each breathing in and out a little after its neighbour so the field ripples across. Orbs swell on every kick.
const ORBFIELD = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float nr = clamp(floor(2.0 + 2.0 * uA * uScale + 0.5), 2.0, 8.0);
  float cs = 2.0 / nr;
  vec2 id = floor(q / cs + 0.5);
  vec2 lc = q - id * cs;
  float h = hash21(id + uSeed);
  float sp = 0.25 + 0.9 * clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float ph = t * 0.55 + (id.x + id.y * 0.7) * sp + h * 0.6;
  float b = 0.5 + 0.5 * sin(ph);
  b = clamp(b + 0.2 * uBass, 0.0, 1.0);
  float R = cs * 0.47 * smoothstep(0.0, 0.9, b);
  float hole = 0.62 * smoothstep(0.25, 0.9, b);
  vec3 bg = getMappedColor(0.04);
  vec3 core = getMappedColor(0.3);
  vec3 mid = getMappedColor(0.62);
  vec3 rim = getMappedColor(0.95);
  float r = length(lc);
  float d = r / max(R, 0.001);
  float rp = smoothstep(hole, 1.0, d);
  vec3 ramp = rp < 0.6 ? mix(core, mid, smoothstep(0.0, 0.6, rp)) : mix(mid, rim, smoothstep(0.6, 1.0, rp));
  float aa = 2.5 / uSize.y;
  float cov = smoothstep(aa, -aa, r - R) * step(0.004, R);
  float glow = exp(-max(r - R, 0.0) * 9.0 / (cs * 0.5)) * 0.3 * step(0.004, R) * (1.0 - smoothstep(R, cs * 0.5, r));
  vec3 col = mix(bg, rim, glow * (1.0 - cov));
  col = mix(col, ramp, cov);
  return col * (1.0 + uBass * 0.1);
}`;

// Nested rounded-pill outlines, each a slice of the palette ramp with a thin dark gap, travelling outward from a twisting centre like a tunnel. The twist swings slowly and the rings surge on every kick.
const ECHOSTACK = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float depth = clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float dens = clamp(0.8 + 1.1 * uA * uScale, 0.8, 8.0);
  float tw = (0.15 + 1.2 * depth) * sin(t * 0.17) * 0.5 + 0.35 * depth;
  float r = length(q);
  float ang = tw * r;
  vec2 rq = vec2(cos(ang) * q.x - sin(ang) * q.y, sin(ang) * q.x + cos(ang) * q.y);
  vec2 h = vec2(0.28, 0.62);
  float rad = h.x;
  vec2 qd = abs(rq) - h + rad;
  float d = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - rad;
  float s = d * dens - t * (0.32 + 0.3 * uBass);
  float band = fract(s);
  vec3 bg = getMappedColor(0.0) * 0.8;
  vec3 ink = getMappedColor(0.1 + 0.85 * band);
  float aa = 2.5 * dens / uSize.y;
  float line = smoothstep(0.0, 0.05 + aa, band) * smoothstep(1.0, 0.95 - aa, band);
  return mix(bg, ink, line) * (1.0 + uBass * 0.15);
}`;

// A grid of dots printed in three inks that have slipped out of register, so where they overlap the colours mix like overprinted paper. The inks drift apart and together, and slip further on every kick.
const OVERLAPDOTS = `
float odLum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float n = clamp(floor(2.0 + 2.0 * uA * uScale + 0.5), 2.0, 10.0);
  float cs = 2.0 / n;
  vec2 id = floor(q / cs + 0.5);
  vec2 lc = q - id * cs;
  float depth = clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float amp = cs * (0.05 + 0.15 * depth) * (1.0 + 0.3 * uBass);
  float rad = cs * 0.27;
  float aa = 2.0 / uSize.y;
  vec3 paper = getMappedColor(0.04);
  bool light = odLum(paper) > 0.5;
  vec3 col = paper;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float ph = t * 0.4 + fk * 2.094 + uSeed;
    vec2 off = amp * vec2(cos(ph), sin(ph * 1.3));
    float cov = smoothstep(aa, -aa, length(lc - off) - rad);
    vec3 ink = getMappedColor(0.36 + 0.28 * fk);
    if (light) col = col * mix(vec3(1.0), ink, cov);
    else col = 1.0 - (1.0 - col) * (1.0 - ink * cov);
  }
  return col * (1.0 + uBass * 0.1);
}`;

// Flat colour blocks split by straight cuts that hinge about the middle, so the blocks lean one way and then the other, with a two-colour half-disc sitting on the junction. The cuts swing a little further on every kick.
const SHEARQUAD = `
vec3 sqPick(float k) { return getMappedColor(0.08 + 0.28 * mod(k, 4.0)); }
vec3 sqBlock(float ix, float iy) { return sqPick(ix + 2.0 * iy + mod(ix * iy, 2.0)); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float depth = clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float c = clamp(floor(0.5 + 0.25 * uA * uScale), 1.0, 5.0);
  float sh = (0.12 + 0.5 * depth) * sin(t * 0.4) + 0.12 * uBass;
  float u = (q.x + sh * q.y) * c * 0.8;
  float v = (q.y - sh * q.x) * c * 0.8;
  float ix = floor(u), iy = floor(v);
  float fu = fract(u), fv = fract(v);
  float k = 1.0 / (c * 0.8 * sqrt(1.0 + sh * sh));
  float eu = min(fu, 1.0 - fu) * k, ev = min(fv, 1.0 - fv) * k;
  float aa = 2.0 / uSize.y;
  vec3 col = sqBlock(ix, iy);
  if (eu < ev) {
    float nix = fu < 0.5 ? ix - 1.0 : ix + 1.0;
    col = mix(col, sqBlock(nix, iy), 0.5 * (1.0 - smoothstep(0.0, aa * 1.5, eu)));
  } else {
    float niy = fv < 0.5 ? iy - 1.0 : iy + 1.0;
    col = mix(col, sqBlock(ix, niy), 0.5 * (1.0 - smoothstep(0.0, aa * 1.5, ev)));
  }
  float r = length(q);
  float R = 0.2 / sqrt(c) * (1.0 + 0.15 * uBass);
  float disc = smoothstep(aa, -aa, r - R);
  float half_ = smoothstep(-aa, aa, u);
  vec3 dc = mix(sqPick(2.0), sqPick(3.0), half_);
  col = mix(col, dc, disc);
  return col * (1.0 + uBass * 0.12);
}`;

// A paper fan fixed at the bottom and opening and closing, each blade a slice of the palette ramp with a crisp light and dark fold. The fan opens a little wider on every kick.
const FANFOLD = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float depth = clamp((uB - 0.2) / 1.6, 0.0, 1.0);
  float N = clamp(floor(5.0 + 2.0 * uA * uScale), 5.0, 28.0);
  float open = 0.5 + 0.5 * sin(t * 0.45);
  open = clamp(open + 0.25 * uBass, 0.0, 1.0);
  float spread = mix(0.5, 0.9 + 0.9 * depth, open) * 1.5;
  vec2 pv = vec2(0.0, 1.05);
  vec2 d = q - pv;
  float a = atan(d.x, -d.y);
  float r = length(d);
  float s = a / spread + 0.5;
  vec3 bg = getMappedColor(0.0) * 0.8;
  if (s < 0.0 || s > 1.0 || r > 2.6) return bg;
  float bi = floor(s * N);
  float f = fract(s * N);
  float ci = 0.08 + 0.84 * bi / max(N - 1.0, 1.0);
  ci = clamp(ci + 0.18 * (r / 2.6 - 0.4) * (mod(bi, 2.0) < 0.5 ? 1.0 : -1.0), 0.04, 0.96);
  vec3 base = getMappedColor(ci);
  float facet = mix(0.74, 1.12, smoothstep(0.46, 0.54, f));
  float edge = smoothstep(0.0, 0.03, f) * smoothstep(1.0, 0.97, f);
  vec3 col = base * facet * (0.85 + 0.15 * smoothstep(0.0, 1.2, r));
  col = mix(bg, col, mix(0.55, 1.0, edge));
  return col * (1.0 + uBass * 0.1);
}`;

// Soft, round-tipped petals flaring from the middle in two layers that turn against each other, each in its own palette colour so the overlaps mix like wet paint. Few petals read as a flower; many read as a dense starburst. Petals reach out on every kick, and bright sounds thin them and sharpen their edges.
const BRUSHBLOOM = `
vec3 bbPick(float h) { return getMappedColor(0.14 + 0.84 * h); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = clamp(floor(6.0 + 8.0 * uA * uScale + 0.5), 6.0, 36.0);
  float soft = clamp(uB, 0.3, 2.0);
  float sector = 6.2832 / N;
  float ang = atan(q.y, q.x);
  vec3 col = getMappedColor(0.04);
  for (int l = 0; l < 2; l++) {
    float fl = float(l);
    float dir = l == 0 ? 1.0 : -1.0;
    float rot = t * 0.07 * dir + uSeed + fl * 0.9;
    float base = floor((ang - rot) / sector + 0.5);
    for (int k = -2; k <= 2; k++) {
      float idx = base + float(k);
      float a = idx * sector + rot;
      float hi = mod(idx, N);
      vec2 d = vec2(cos(a), sin(a));
      float h1 = hash21(vec2(hi, fl + uSeed));
      float h2 = hash21(vec2(hi + 17.0, fl * 3.0 + uSeed));
      float h3 = hash21(vec2(hi + 41.0, fl * 5.0 + uSeed));
      float len = 0.5 + 0.55 * h1 + 0.1 * sin(t * 0.45 + hi * 1.7) + 0.16 * uBass;
      float hw = clamp(2.0 / N, 0.03, 0.2) * (0.6 + 0.7 * h2) * (1.0 - 0.45 * clamp(uTreble, 0.0, 1.0));
      float along = dot(q, d);
      float perp = dot(q, vec2(-d.y, d.x));
      vec2 sg = vec2(along - clamp(along, 0.05, len - hw), perp);
      float sd = length(sg) - hw * (0.45 + 0.55 * smoothstep(0.0, len, along));
      float blur = (0.012 + 0.05 * soft) * (1.0 - 0.6 * clamp(uTreble, 0.0, 1.0));
      float cov = smoothstep(blur, -blur, sd) * 0.9;
      col = mix(col, bbPick(h3), cov);
    }
  }
  return col * (1.0 + uBass * 0.12);
}`;

// Hundreds of hair-thin spokes radiating from the middle, each ending in a round bead, in two layers drifting in opposite directions. Spokes lengthen on every kick, and bright sounds make them and their beads bolder.
const BEADSPOKES = `
vec3 bsPick(float h) { return getMappedColor(0.14 + 0.84 * h); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = clamp(floor(24.0 + 24.0 * uA * uScale + 0.5), 24.0, 120.0);
  float br = 0.012 + 0.03 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float sector = 6.2832 / N;
  float ang = atan(q.y, q.x);
  float aa = 2.0 / uSize.y;
  vec3 col = getMappedColor(0.04);
  for (int l = 0; l < 2; l++) {
    float fl = float(l);
    float dir = l == 0 ? 1.0 : -1.0;
    float rot = t * 0.05 * dir + uSeed + fl * 0.37;
    float base = floor((ang - rot) / sector + 0.5);
    for (int k = -2; k <= 2; k++) {
      float idx = base + float(k);
      float a = idx * sector + rot;
      float hi = mod(idx, N);
      vec2 d = vec2(cos(a), sin(a));
      float h1 = hash21(vec2(hi, fl + uSeed));
      float h3 = hash21(vec2(hi + 41.0, fl * 5.0 + uSeed));
      float len = 0.35 + 1.0 * h1 + 0.12 * sin(t * 0.5 + hi * 2.1) + 0.18 * uBass;
      float along = dot(q, d);
      float perp = dot(q, vec2(-d.y, d.x));
      float rw = 0.0035 * (1.0 + 0.8 * clamp(uTreble, 0.0, 1.0));
      float ray = smoothstep(rw + aa, rw - aa, abs(perp)) * step(0.0, along) * step(along, len);
      float bead = smoothstep(aa, -aa, length(vec2(along - len, perp)) - br * (0.6 + 0.8 * h1) * (1.0 + 0.35 * clamp(uTreble, 0.0, 1.0)));
      vec3 pc = bsPick(h3);
      col = mix(col, pc, ray * 0.8);
      col = mix(col, pc, bead);
    }
  }
  return col * (1.0 + uBass * 0.12);
}`;

// A grid of diagonal strokes, each cell leaning one way or the other, that join into winding mazes. Cells flip slowly now and then, and the strokes thicken a little on every kick.
const LINEMAZE = `
vec3 lmPick(float h) { return getMappedColor(0.2 + 0.75 * h); }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cells = clamp(floor(6.0 + 6.0 * uA * uScale + 0.5), 6.0, 30.0);
  float wt = 0.05 + 0.14 * clamp((uB - 0.2) / 1.8, 0.0, 1.0) + 0.03 * uBass;
  vec2 g = (q + 0.001 * uSeed) * cells * 0.5 + 0.37 * uSeed;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash21(id + 3.1);
  float s = fract(h * 7.3 + t * 0.03) < 0.5 ? 1.0 : -1.0;
  float d = abs(f.y - s * f.x) * 0.7071;
  float aa = cells * 1.5 / uSize.y;
  vec3 col = getMappedColor(0.04);
  float cov = smoothstep(wt + aa, wt - aa, d);
  vec3 lc = lmPick(hash21(id + 9.7));
  col = mix(col, lc, cov);
  float inner = smoothstep(wt * 0.35 + aa, wt * 0.35 - aa, d);
  col = mix(col, getMappedColor(0.04) * 0.6 + lc * 0.4, inner * cov * 0.8);
  return col * (1.0 + uBass * 0.12);
}`;

// A floor of isometric cubes, each lit from above with a light top and two darker sides, slowly changing colour cube by cube. The cubes glow a little brighter on every kick.
const ISOGRID = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cells = clamp(floor(4.0 + 3.0 * uA * uScale + 0.5), 4.0, 16.0);
  float spread = 0.55 + 0.4 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  vec2 pp = q * cells * 0.5 + 0.31 * uSeed;
  const vec2 s = vec2(1.7320508, 1.0);
  vec4 hC = floor(vec4(pp, pp - vec2(1.0, 0.5)) / s.xyxy) + 0.5;
  vec4 h = vec4(pp - hC.xy * s, pp - (hC.zw + 0.5) * s);
  vec4 hx = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hC.xy) : vec4(h.zw, hC.zw + 0.5);
  float ang = atan(hx.y, hx.x) + 3.14159;
  float sec = 2.0943951;
  float face = floor(ang / sec);
  float within = ang - face * sec;
  float edge = min(within, sec - within) * length(hx.xy);
  float hh = hash21(hx.zw + 5.3);
  float shift = fract(hh + t * 0.02 * (0.4 + hh));
  vec3 base = getMappedColor(0.15 + 0.8 * shift);
  float shadeF = face < 0.5 ? 1.08 : (face < 1.5 ? spread : spread * spread);
  vec3 col = base * shadeF;
  float aa = cells * 1.5 / uSize.y;
  col = mix(col, getMappedColor(0.04), smoothstep(0.03 + aa, 0.03, edge) * 0.7);
  return col * (1.0 + uBass * 0.12);
}`;

// A soft chequerboard of palette colour bulging outward like a barrel-distorted lens, drifting slowly. The bulge swells a little on every kick.
const SOFTBARREL = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float n = clamp(floor(3.0 + 3.0 * uA * uScale + 0.5), 3.0, 14.0);
  float k = 0.15 + 0.7 * clamp((uB - 0.2) / 1.8, 0.0, 1.0) + 0.1 * uBass;
  vec2 b = q * (1.0 + k * dot(q, q));
  float v = sin(b.x * n * 1.5708 + t * 0.2) * sin(b.y * n * 1.5708 - t * 0.15 + uSeed);
  float s = 0.5 + 0.5 * v;
  float vig = 1.0 - 0.18 * smoothstep(0.4, 1.8, length(q));
  return getMappedColor(0.08 + 0.88 * s) * vig * (1.0 + uBass * 0.1);
}`;

// Two rings of curling teardrop brush strokes in the manner of Gzhel blue-and-white china, dark at the root and fading to a pale tip, turning slowly against each other. The strokes lengthen a little on every kick.
const GZHEL = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = clamp(floor(6.0 + 3.0 * uA * uScale + 0.5), 6.0, 20.0);
  float curl = 0.1 + 0.9 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float sector = 6.2832 / N;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float aa = 2.0 / uSize.y;
  vec3 col = getMappedColor(0.96);
  for (int l = 0; l < 2; l++) {
    float fl = float(l);
    float r0 = l == 0 ? 0.12 : 0.34;
    float len = l == 0 ? 0.3 : 0.62 + 0.08 * uBass;
    float along = r - r0;
    if (along > 0.0 && along < len) {
      float a2 = ang - curl * along * (l == 0 ? 1.0 : -1.0) - t * 0.05 * (1.0 - 2.0 * fl);
      float base = floor(a2 / sector + 0.5);
      float fr = a2 / sector - base;
      float x = along / len;
      float hw = (0.36 + 0.08 * (l == 0 ? 0.0 : 1.0)) * pow(1.0 - x, 0.9) * sqrt(clamp(x / 0.12, 0.0, 1.0));
      float perp = abs(fr) - hw;
      float cov = smoothstep(aa * 12.0 / (r * N + 0.5), -aa * 12.0 / (r * N + 0.5), perp);
      float tone = 0.1 + 0.8 * x + 0.1 * hash21(vec2(base, fl + uSeed));
      float vein = 1.0 - 0.25 * smoothstep(0.0, 0.1, abs(fr));
      col = mix(col, getMappedColor(clamp(1.0 - tone, 0.04, 0.9)) * vein, cov);
    }
  }
  return col * (1.0 + uBass * 0.08);
}`;

// Rows of glossy rounded capsules packed in a diamond grid and seen from above at an angle, each with a bright cap, a lit side and a ribbed body. The capsules lengthen a little on every kick.
const CAPSULESTACK = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cols = clamp(floor(4.0 + 2.0 * uA * uScale + 0.5), 4.0, 12.0);
  float hn = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float dx = 2.6 / cols;
  float dy = dx * 0.7;
  float rx = dx * 0.49;
  float ry = rx * 0.36;
  vec2 pq = q + vec2(0.13 * uSeed, 0.0);
  vec3 col = getMappedColor(0.03);
  float jb = floor(pq.y / dy);
  for (int k = 0; k < 8; k++) {
    float j = jb + 7.0 - float(k);
    float cy = j * dy;
    float off = mod(j, 2.0) * 0.5 * dx;
    float i = floor((pq.x - off) / dx + 0.5);
    float cx = i * dx + off;
    float hh = hash21(vec2(i, j) + 1.7);
    float H = dy * (1.0 + 3.0 * hn) * (0.8 + 0.4 * hh) * (1.0 + 0.12 * uBass + 0.08 * sin(t * 0.7 + hh * 6.28));
    float lx = (pq.x - cx) / rx;
    float dyc = pq.y - cy;
    if (abs(lx) > 1.0) continue;
    bool inBody = dyc < 0.0 && dyc > -H;
    float botY = -H;
    float cap = (lx * lx) + (dyc / ry) * (dyc / ry);
    float bot = (lx * lx) + ((dyc - botY) / ry) * ((dyc - botY) / ry);
    bool inBottom = bot < 1.0 && dyc < botY + 0.0001 && dyc <= 0.0;
    bool inTop = cap < 1.0;
    if (!(inBody || inTop || inBottom)) continue;
    float nz = sqrt(max(0.0, 1.0 - lx * lx));
    float hf = clamp(-dyc / max(H, 0.0001), 0.0, 1.0);
    if (inTop) {
      float rr = sqrt(cap);
      float spec = pow(max(0.0, 1.0 - length(vec2(lx + 0.25, dyc / ry - 0.3)) * 1.4), 3.0);
      vec3 c = getMappedColor(0.25 + 0.2 * rr + 0.2 * hh) * (0.55 + 0.45 * (1.0 - rr * 0.8)) + vec3(1.0, 0.85, 0.6) * spec * 0.6;
      col = mix(c * 0.55, c, 0.6 + 0.4 * (1.0 - rr));
    } else {
      float diff = 0.3 + 0.7 * max(0.0, dot(vec2(lx, nz), normalize(vec2(-0.5, 0.85))));
      float band = 0.5 + 0.5 * sin(dyc / dy * 26.0);
      vec3 c = getMappedColor(0.18 + 0.75 * (1.0 - hf * 0.85)) * diff * (0.9 + 0.1 * band);
      float rim = smoothstep(0.88, 1.0, abs(lx));
      col = mix(c, getMappedColor(0.03), rim * 0.3);
    }
  }
  return col * (1.0 + uBass * 0.1);
}`;

// A diamond grid of glossy round ports, most dark, a few at a time lit up as bright rings around a glowing centre, the lit ones moving from port to port. Kicks light extra ports.
const LITCAPS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cols = clamp(floor(5.0 + 3.0 * uA * uScale + 0.5), 5.0, 16.0);
  float glow = 0.04 + 0.2 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float dx = 2.6 / cols;
  float dy = dx * 0.866;
  float R = dx * 0.44;
  vec2 pq = q + vec2(0.17 * uSeed, 0.0);
  float jb = floor(pq.y / dy + 0.5);
  float best = 9.0;
  vec2 bc = vec2(0.0);
  vec2 bid = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    float jj = jb + float(j);
    float off = mod(jj, 2.0) * 0.5 * dx;
    float ii = floor((pq.x - off) / dx + 0.5) + float(i);
    vec2 c = vec2(ii * dx + off, jj * dy);
    float d = length(pq - c);
    if (d < best) { best = d; bc = c; bid = vec2(ii, jj); }
  }
  float r = best / R;
  vec3 ground = getMappedColor(0.03);
  if (r > 1.0) return ground;
  float hh = hash21(bid + 3.3);
  float ph = fract(hh + t * 0.07);
  float lit = smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(glow + 0.04, glow + 0.14, ph));
  lit = clamp(lit + 0.5 * uBass * step(0.7, hh), 0.0, 1.0);
  vec2 lc = (pq - bc) / R;
  float spec = pow(max(0.0, 1.0 - length(lc - vec2(-0.3, 0.35)) * 1.3), 3.0);
  vec3 dome = getMappedColor(0.18) * (0.35 + 0.5 * (1.0 - r)) + vec3(1.0, 0.9, 0.7) * spec * 0.4;
  float ring = smoothstep(0.55, 0.72, r) * (1.0 - smoothstep(0.86, 0.96, r));
  vec3 lc1 = getMappedColor(0.95) * ring * 1.4 + getMappedColor(0.55) * (1.0 - r) * (1.0 - r) * 1.6;
  vec3 col = mix(dome, lc1 + dome * 0.3, lit);
  float edge = smoothstep(1.0, 0.92, r);
  return mix(ground, col, edge) * (1.0 + uBass * 0.08);
}`;

// A point carried round a wheel on a wheel on a wheel, leaving a fading trail of beads that draws looping rosettes, while the wheels themselves show as faint rings. The beads swell a little on every kick.
const EPICYCLE = `
vec2 epiPos(float tau, float n) {
  return 0.52 * vec2(cos(tau), sin(tau)) + 0.28 * vec2(cos(n * tau), sin(n * tau)) + 0.12 * vec2(cos(-(n + 2.0) * tau), sin(-(n + 2.0) * tau));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  uv = fit(uv);
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float n = clamp(floor(1.5 + uA * uScale / uFit * 1.5 + 0.5), 2.0, 5.0);
  float trail = 0.028 + 0.01 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float aa = 2.0 * uFit / uSize.y;
  vec3 col = getMappedColor(0.04);
  float T = t * 0.35 + uSeed;
  for (int o = 0; o < 2; o++) {
    float ph = float(o) * 3.14159;
    for (int i = 0; i < 72; i++) {
      float fi = float(i) / 71.0;
      vec2 c = epiPos(T + ph - float(i) * trail, n);
      float r = (0.036 + 0.012 * uBass) * (1.0 - 0.8 * fi);
      float cov = smoothstep(aa, -aa, length(q - c) - r);
      col = mix(col, getMappedColor(0.15 + 0.8 * fi), cov * (1.0 - 0.45 * fi));
    }
    vec2 c1 = 0.52 * vec2(cos(T + ph), sin(T + ph));
    float ring1 = smoothstep(aa * 1.5, 0.0, abs(length(q) - 0.52));
    float ring2 = smoothstep(aa * 1.5, 0.0, abs(length(q - c1) - 0.28));
    col = mix(col, getMappedColor(0.9), (ring1 + ring2) * 0.22);
  }
  return col * (1.0 + uBass * 0.1);
}`;

// Dots placed one after another at the golden angle, which packs them into the spiralling seed-head of a sunflower, the whole head slowly turning. The dots swell a little on every kick.
const PHYLLO = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float c = 0.13 / clamp(0.55 + 0.5 * uA * uScale, 0.6, 1.5);
  float swell = 0.38 + 0.12 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float rad = c * swell * (1.0 + 0.2 * uBass);
  float rr = length(q);
  float lo = max(rr / c - swell * 1.3, 0.0);
  float n0 = floor(lo * lo);
  float spin = t * 0.04 + uSeed;
  float best = 1e9;
  float bn = 0.0;
  for (int j = 0; j < 56; j++) {
    float n = n0 + float(j);
    float an = fract(n * 0.381966011) * 6.2831853 + spin;
    vec2 pos = c * sqrt(n) * vec2(cos(an), sin(an));
    float d = length(q - pos) - rad;
    if (d < best) { best = d; bn = n; }
  }
  float aa = 1.5 / uSize.y;
  float cov = smoothstep(aa, -aa, best);
  vec3 ground = getMappedColor(0.04);
  float tone = fract(bn * 0.0071 + 0.1);
  vec3 dot_ = getMappedColor(0.15 + 0.8 * tone) * (0.85 + 0.3 * clamp(-best / rad, 0.0, 1.0));
  return mix(ground, dot_, cov) * (1.0 + uBass * 0.1);
}`;

// A triangulated wireframe whose triangles fill in with solid colour in a rolling wave and then empty back to outline. The fills catch up a little faster on every kick.
const WIREREVEAL = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cells = clamp(floor(4.0 + 3.0 * uA * uScale + 0.5), 4.0, 18.0);
  float lw = 0.012 + 0.03 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  vec2 pp = q * cells * 0.5 + 0.23 * uSeed;
  vec2 g = vec2(pp.x + pp.y * 0.57735, pp.y * 1.1547);
  vec2 id = floor(g);
  vec2 f = fract(g);
  float tri = f.x + f.y > 1.0 ? 1.0 : 0.0;
  float d = tri < 0.5 ? min(min(f.x, f.y), 1.0 - f.x - f.y) : min(min(1.0 - f.x, 1.0 - f.y), f.x + f.y - 1.0);
  float key = hash21(id + tri * 7.3 + 1.7);
  float wave = 0.5 + 0.5 * sin(t * 0.45 + key * 6.2832 + length(q) * 2.2);
  float fill = smoothstep(0.42 + 0.0, 0.58, wave + 0.12 * uBass);
  vec3 ground = getMappedColor(0.04);
  vec3 solid = getMappedColor(0.2 + 0.75 * key) * (0.85 + 0.15 * tri);
  vec3 col = mix(ground, solid, fill);
  float aa = cells * 1.5 / uSize.y;
  float ln = smoothstep(lw + aa, lw, d);
  col = mix(col, getMappedColor(0.97), ln * (0.9 - 0.5 * fill));
  return col * (1.0 + uBass * 0.1);
}`;

// Flat-shaded crystal facets whose corners wander slowly, so the cut-glass pattern keeps reshaping itself. The facets brighten a little on every kick.
const FACETDRIFT = `
vec2 fdPt(vec2 id, float t, float drift) {
  float a = hash21(id + 2.3) * 6.2832;
  float b = hash21(id + 8.1);
  return 0.5 + 0.38 * vec2(sin(t * 0.2 * drift + a), cos(t * 0.17 * drift + a * 1.7 + b * 6.2832));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float cells = clamp(floor(5.0 + 4.0 * uA * uScale + 0.5), 5.0, 20.0);
  float drift = 0.3 + 1.4 * clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  vec2 g = q * cells * 0.5 + 0.41 * uSeed;
  vec2 ig = floor(g);
  vec2 fg = fract(g);
  float d1 = 9.0, d2 = 9.0;
  vec2 best = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 pt = o + fdPt(ig + o, t, drift);
    float d = length(pt - fg);
    if (d < d1) { d2 = d1; d1 = d; best = ig + o; } else if (d < d2) { d2 = d; }
  }
  float key = hash21(best + 4.4);
  float slope = 0.5 + 0.5 * dot(normalize(vec2(0.6, 0.8)), (fdPt(best, t, drift) + best - g) / cells * 6.0);
  vec3 col = getMappedColor(0.12 + 0.82 * fract(key * 0.6 + 0.25 * (best.x + best.y) / cells)) * (0.82 + 0.3 * key + 0.1 * slope);
  float aa = cells * 1.5 / uSize.y;
  col = mix(getMappedColor(0.04), col, smoothstep(0.0, 0.03 + aa, d2 - d1));
  return col * (1.0 + uBass * 0.1);
}`;

// Tapered rails of rainbow light running out from a vanishing point, with black petal shapes between them, the colour sliding out along each rail. The petals pulse on every kick.
const LIGHTRAILS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = 2.0 * floor(5.0 + 2.0 * uA * uScale);
  N = clamp(N, 8.0, 24.0);
  float hn = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float r = length(q);
  float a = atan(q.y, q.x) * N / 6.2831853 + t * 0.03 + uSeed * 0.1;
  float s = fract(a);
  float idx = mod(floor(a), N);
  float d = min(s, 1.0 - s);
  float aa = (1.5 / uSize.y) / max(r, 0.03) * N / 6.2831853;
  float railW = 0.045 + 0.02 * uBass;
  float rail = smoothstep(railW + aa, railW - aa, d) * smoothstep(0.0, 0.1, r);
  float v = fract(r * (0.5 + 0.3 * hn) - t * 0.05 + hash21(vec2(idx, 3.1)) * 0.3);
  float pe = abs(s - 0.5) * 2.0;
  float half_ = (0.82 - 0.18 * uBass) * pow(max(sin(3.14159 * v), 0.0), 0.7);
  float leaf = smoothstep(half_ + aa * 2.0, half_ - aa * 2.0, pe) * smoothstep(0.02, 0.12, r);
  vec3 ground = getMappedColor(0.05) * 0.8;
  vec3 glow = getMappedColor(0.12 + 0.3 * (1.0 - pe)) * (0.25 + 0.5 * (1.0 - pe));
  vec3 col = mix(ground + glow * 0.5, vec3(0.015), leaf);
  float rk = fract(r * 0.45 - t * 0.07 + hash21(vec2(idx, 7.7)) * 0.4);
  vec3 railCol = getMappedColor(0.2 + 0.75 * rk) * (1.25 + 0.3 * uBass);
  col = mix(col, railCol, rail);
  col += getMappedColor(0.9) * exp(-r * 7.0) * 0.7;
  return col;
}`;

// Wedges of colour fanning out from the centre, narrow at the middle and opening wider toward the edge, the palette turning around the wheel with ripples of light running outward. The wedges open on every kick.
const PRISMSPOKES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float N = clamp(floor(8.0 + 4.0 * uA * uScale + 0.5), 8.0, 28.0);
  float hn = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float r = length(q);
  float a = atan(q.y, q.x) * N / 6.2831853 - t * 0.04 + uSeed * 0.1;
  float s = fract(a);
  float idx = mod(floor(a), N);
  float pe = abs(s - 0.5) * 2.0;
  float open = min(0.3 + (0.42 + 0.2 * hn + 0.1 * uBass) * smoothstep(0.0, 1.2, r), 0.96);
  float aa = (1.5 / uSize.y) / max(r, 0.03) * N / 3.14159;
  float wedge = smoothstep(open + aa, open - aa, pe) * smoothstep(0.0, 0.06, r);
  float kk = fract(idx / N + r * 0.18 - t * 0.04);
  float k = abs(kk * 2.0 - 1.0);
  vec3 col = getMappedColor(0.12 + 0.82 * k);
  col *= 0.8 + 0.2 * sin(r * 16.0 - t * 1.6 + idx) * (1.0 - pe) + 0.25 * (1.0 - pe);
  vec3 ground = getMappedColor(0.03);
  vec3 outc = mix(ground, col, wedge);
  outc += getMappedColor(0.95) * exp(-r * 6.0) * 0.6;
  return outc * (1.0 + uBass * 0.1);
}`;

// A square corridor you fly down, its four walls papered with your picture (the Photo source: a photo, a clip or the camera), repeated section by section into the distance and fading into the palette. Until a picture is loaded it shows a palette test pattern.
const CONTENTCORRIDOR = `
vec3 pickContent(vec2 st) {
  if (uTexOn > 0.5) {
    vec2 s = vec2(uTexFlip > 0.5 ? 1.0 - st.x : st.x, st.y);
    return texture(uTex, s).rgb;
  }
  float chk = mod(floor(st.x * 8.0) + floor(st.y * 6.0), 2.0);
  return mix(getMappedColor(0.25 + 0.5 * st.x), getMappedColor(0.55 + 0.4 * st.y), chk * 0.7) * (0.7 + 0.3 * chk);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float tint = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float ax = abs(q.x), ay = abs(q.y);
  float d = max(max(ax, ay), 0.02);
  float depth = 1.0 / d;
  float per = 0.35 + 0.3 * uA * uScale / 3.0;
  float z = depth * per - t * 0.18;
  bool side = ax > ay;
  vec2 st = side ? vec2(0.5 + 0.5 * q.y / max(ax, 0.001) * (q.x > 0.0 ? -1.0 : 1.0), fract(z))
                 : vec2(0.5 + 0.5 * q.x / max(ay, 0.001) * (q.y > 0.0 ? 1.0 : -1.0), fract(z));
  vec3 pic = pickContent(st);
  float lum = dot(pic, vec3(0.299, 0.587, 0.114));
  vec3 tinted = mix(pic, getMappedColor(0.15 + 0.8 * lum) * (0.6 + 0.8 * lum), tint);
  float seam = smoothstep(0.035, 0.0, min(fract(z), 1.0 - fract(z)) * 1.0);
  float fog = exp(-max(0.0, depth - 1.0) * 0.045 * (1.0 + 0.8 * uBass));
  vec3 col = tinted * (0.55 + 0.5 * fog);
  col = mix(getMappedColor(0.04), col, fog);
  col += getMappedColor(0.9) * seam * 0.35 * fog;
  col += getMappedColor(0.95) * exp(-d * 5.0) * 0.12 * (1.0 + uBass);
  return col;
}`;

// A round tube you fly down, your picture (the Photo source: a photo, a clip or the camera) wrapped around the inside, mirrored at the seams so it joins cleanly, and fading into the palette. Until a picture is loaded it shows a palette test pattern.
const CONTENTDRUM = `
vec3 pickContent(vec2 st) {
  if (uTexOn > 0.5) {
    vec2 s = vec2(uTexFlip > 0.5 ? 1.0 - st.x : st.x, st.y);
    return texture(uTex, s).rgb;
  }
  float chk = mod(floor(st.x * 8.0) + floor(st.y * 6.0), 2.0);
  return mix(getMappedColor(0.25 + 0.5 * st.x), getMappedColor(0.55 + 0.4 * st.y), chk * 0.7) * (0.7 + 0.3 * chk);
}

vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = (uv - 0.5) * vec2(uSize.x / uSize.y, 1.0) * 2.0;
  float tint = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  float r = max(length(q), 0.02);
  float depth = 1.0 / r;
  float rep = clamp(floor(1.0 + 2.0 * uA * uScale / 3.0 + 0.5), 1.0, 5.0);
  float a = atan(q.y, q.x) / 6.2831853 + 0.5 + t * 0.012;
  float tri = abs(fract(a * rep) * 2.0 - 1.0);
  float z = depth * 0.3 - t * 0.16;
  vec2 st = vec2(tri, fract(z));
  vec3 pic = pickContent(st);
  float lum = dot(pic, vec3(0.299, 0.587, 0.114));
  vec3 tinted = mix(pic, getMappedColor(0.15 + 0.8 * lum) * (0.6 + 0.8 * lum), tint);
  float seam = smoothstep(0.035, 0.0, min(fract(z), 1.0 - fract(z)));
  float fog = exp(-max(0.0, depth - 1.0) * 0.05 * (1.0 + 0.8 * uBass));
  vec3 col = tinted * (0.55 + 0.5 * fog);
  col = mix(getMappedColor(0.04), col, fog);
  col += getMappedColor(0.9) * seam * 0.3 * fog;
  col += getMappedColor(0.95) * exp(-r * 6.0) * 0.12 * (1.0 + uBass);
  return col;
}`;

// An overhead-projector oil slide: big soft cells of colour with thin dark walls between them, each wall edged in a rainbow film like oil on water. The cells drift, and the walls swell on every kick.
const OILCELLS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float dens = clamp(0.7 + 1.1 * uA, 0.6, 3.2);
  float rim = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  vec2 q = p;
  q += 0.7 * (vec2(fbm(q * 0.7 + t * 0.05 + uSeed), fbm(q * 0.7 + 7.0 - t * 0.04)) - 0.5);
  q *= dens;
  q += 0.25 * vec2(sin(q.y * 1.7 + t * 0.2), cos(q.x * 1.5 - t * 0.17));
  vec2 ip = floor(q), fp = fract(q);
  float f1 = 9.0, f2 = 9.0; vec2 cid = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 h = hash22(ip + g);
    vec2 o = 0.5 + 0.42 * sin(t * (0.12 + 0.2 * h.x) + 6.2831 * h);
    float d = length(g + o - fp);
    if (d < f1) { f2 = f1; f1 = d; cid = ip + g; } else if (d < f2) { f2 = d; }
  }
  float edge = f2 - f1;
  float hc = hash21(cid + 3.7);
  vec3 base = getMappedColor(0.08 + 0.84 * hc);
  float body = smoothstep(0.0, 0.75, f1);
  vec3 col = mix(base * 1.2, base * 0.55, body);
  float w = (0.16 + 0.08 * rim) * (1.0 + 0.5 * uBass);
  float film = smoothstep(w, 0.0, edge);
  vec3 rainbow = 0.55 + 0.45 * cos(6.2831 * (edge * 2.5 + vec3(0.0, 0.33, 0.67) + t * 0.04 + hc));
  col = mix(col, rainbow * (0.8 + 0.5 * rim), film * (0.55 + 0.4 * rim));
  col *= 1.0 - smoothstep(0.035, 0.0, edge) * 0.8;
  return col * (1.0 + uBass * 0.12);
}`;

// Stirred paint under a light: colour folded over itself into marbled swirls, with fine contour lines of rainbow film and a dark core line running along every fold. The stirring is slow and the lines brighten on every kick.
const LIQUIDLIGHT = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float stir = clamp(0.3 + 0.8 * uA, 0.3, 2.0);
  float rim = clamp((uB - 0.2) / 1.8, 0.0, 1.0);
  vec2 q = p * 0.6;
  vec2 w1 = vec2(fbm(q + vec2(0.0, t * 0.05) + uSeed), fbm(q + vec2(5.2, 1.3 - t * 0.04)));
  vec2 w2 = vec2(fbm(q + stir * 1.6 * w1 + vec2(1.7, 9.2)), fbm(q + stir * 1.6 * w1 + vec2(8.3, 2.8 + t * 0.03)));
  float f = clamp((fbm(q + stir * 2.0 * w2) - 0.5) * 2.6 + 0.5, 0.0, 1.0);
  float K = 5.0 + 4.0 * rim;
  float band = f * K;
  float dist = abs(fract(band) - 0.5);
  vec3 base = getMappedColor(clamp(f * 1.4 - 0.1, 0.0, 1.0));
  vec3 col = base * (0.75 + 0.5 * f);
  vec3 film = 0.55 + 0.45 * cos(6.2831 * (band * 0.3 + vec3(0.0, 0.33, 0.67) + t * 0.03));
  float lineMask = smoothstep(0.12 + 0.08 * rim, 0.0, 0.5 - dist);
  col = mix(col, film * 1.2, lineMask * (0.5 + 0.4 * rim));
  col *= 1.0 - smoothstep(0.03, 0.0, 0.5 - dist) * 0.7;
  return col * (1.0 + uBass * 0.1);
}`;

// A glowing ring with two bright heads circling it, each pulling a fading trail behind it like a boat's wake, with fainter rings inside following a beat later. The ring swells and the trails thicken on every kick.
const WAKE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  p *= 0.6;
  float len = clamp(0.9 + 1.3 * uA, 0.8, 5.0);
  float glow = clamp(uB / 2.0, 0.0, 1.0);
  float r = length(p);
  float ang = atan(p.y, p.x);
  float head = t * 0.55;
  float R = 0.46 + 0.02 * sin(t * 0.3) + 0.03 * uBass;
  vec3 col = getMappedColor(0.0) * 0.22;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float Rk = R * (1.0 - 0.27 * fk);
    float lag = 0.5 * fk;
    float d = mod(head - lag - ang + 0.4, 3.14159265) - 0.4;
    float tr = d >= 0.0 ? exp(-d / len * 3.2) : exp(d * 14.0);
    d = abs(d);
    float dr = abs(r - Rk);
    float w = mix(0.0035, 0.022, tr) * (1.0 + 0.8 * uBass);
    float line = smoothstep(w, 0.0, dr) * tr;
    float halo = exp(-dr * 22.0) * tr * (0.25 + 0.6 * glow);
    float hue = clamp(0.95 - d / len * 0.45 - 0.12 * fk, 0.0, 1.0);
    vec3 c = getMappedColor(hue);
    float amp = 1.0 - 0.28 * fk;
    col += c * (line * 1.5 + halo) * amp;
    float hd = length(vec2(dr, Rk * d)) ;
    col += vec3(1.0) * smoothstep(0.03, 0.0, hd) * (0.7 - 0.2 * fk) * (0.6 + glow);
    col += c * 0.07 * smoothstep(0.004, 0.0, dr);
  }
  return col * (1.0 + uBass * 0.12);
}`;

// A dandelion seed head: fine beaded filaments run out from the middle, each ending in a bright seed. They sway, and bloom outward a little more on every kick.
const DANDELION = `
vec3 shade(vec2 p, vec2 uv, float t) {
  p *= 0.62;
  float reach = clamp(0.55 + 0.45 * uA, 0.4, 1.6);
  float lume = clamp(uB / 2.0, 0.0, 1.0);
  const float N = 56.0;
  float TAU = 6.2831853;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float fi0 = floor(ang / TAU * N + 0.5);
  vec3 col = getMappedColor(0.0) * 0.2;
  float best = 0.0;
  for (int s = -1; s <= 1; s++) {
    float fi = fi0 + float(s);
    float h = hash21(vec2(mod(fi, N), 4.0 + uSeed));
    float h2 = hash21(vec2(mod(fi, N), 9.0 + uSeed));
    float a0 = fi / N * TAU;
    float bloom = 0.55 + 0.45 * sin(t * (0.25 + 0.2 * h) + 6.2831 * h2) + 0.25 * uBass;
    float L = (0.22 + 0.3 * h) * reach * (0.6 + 0.6 * bloom);
    float sway = 0.04 * sin(r * 9.0 - t * 0.8 + 6.2831 * h);
    float da = (ang - a0 - sway);
    da = mod(da + 3.14159265, TAU) - 3.14159265;
    float perp = abs(da) * max(r, 0.001);
    float inside = step(r, L) * smoothstep(0.0, 0.05, r);
    float line = smoothstep(0.0035, 0.0, perp) * inside * 0.55;
    float pitch = 0.04;
    float bd = length(vec2(perp, (fract(r / pitch) - 0.5) * pitch));
    float bead = smoothstep(0.0075, 0.0, bd) * inside;
    float tipd = length(vec2(perp, r - L));
    float tip = smoothstep(0.022, 0.0, tipd);
    float tipGlow = exp(-tipd * 28.0) * (0.3 + 0.7 * lume);
    float u = clamp(r / max(L, 0.001), 0.0, 1.0);
    vec3 c = getMappedColor(clamp(0.2 + 0.7 * u + 0.1 * h, 0.0, 1.0));
    col += c * (line + bead * (0.9 + 0.6 * lume)) + mix(c, vec3(1.0), 0.6) * tip * (0.9 + 0.6 * lume) + c * tipGlow * 0.5;
  }
  return col * (1.0 + uBass * 0.1);
}`;

// Seven tentacles curl out from a glowing core, tapering to a point and studded with pale suckers. They writhe slowly, and every kick makes them reach further.
const PARASITE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  p *= 0.62;
  float reach = clamp(0.6 + 0.5 * uA, 0.4, 1.8);
  float lume = clamp(uB / 2.0, 0.0, 1.0);
  float TAU = 6.2831853;
  float r = length(p);
  float ang = atan(p.y, p.x);
  vec3 col = getMappedColor(0.0) * 0.2;
  for (int k = 0; k < 7; k++) {
    float fk = float(k);
    float h = hash21(vec2(fk, 3.0 + uSeed));
    float a0 = fk / 7.0 * TAU + t * 0.07 * (h - 0.5);
    float L = (0.3 + 0.4 * h) * reach * (0.55 + 0.35 * sin(t * (0.3 + 0.3 * h) + TAU * h) + 0.6 * uBass);
    float aT = a0 + 0.9 * r * sin(r * 6.0 - t * (0.9 + h) + TAU * h) + 0.5 * r;
    float da = mod(ang - aT + 3.14159265, TAU) - 3.14159265;
    float perp = abs(da) * max(r, 0.001);
    float u = clamp(r / max(L, 0.001), 0.0, 1.0);
    float w = mix(0.045, 0.004, pow(u, 0.7));
    float inside = step(r, L) * smoothstep(0.0, 0.03, r);
    float body = smoothstep(w, w * 0.55, perp) * inside;
    float rim = smoothstep(w * 1.5, w, perp) * inside;
    vec2 sq = vec2(da * max(r, 0.001) + w * 0.55, (fract(r / 0.05) - 0.5) * 0.05);
    float sucker = smoothstep(w * 0.42, w * 0.2, length(sq)) * inside * step(0.02, u);
    vec3 c = getMappedColor(clamp(0.25 + 0.65 * u + 0.1 * h, 0.0, 1.0));
    col = mix(col, c * (0.45 + 0.35 * u), body);
    col += c * rim * 0.18 * (0.5 + lume);
    col = mix(col, mix(c, vec3(1.0), 0.65) * (0.8 + 0.5 * lume), sucker * body);
    float tipd = length(vec2(perp, r - L));
    col += mix(c, vec3(1.0), 0.5) * exp(-tipd * 40.0) * (0.35 + 0.7 * lume);
  }
  float core = exp(-r * 9.0);
  col += getMappedColor(0.3) * core * (0.5 + 0.6 * uBass);
  return col * (1.0 + uBass * 0.1);
}`;

// A sea anemone seen from above: a crown of soft, swaying arms with glowing tips around a bright mouth. The arms lengthen on every kick.
const ANEMONE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  p *= 0.62;
  float sway = clamp(0.5 + 0.6 * uA, 0.2, 1.6);
  float lume = clamp(uB / 2.0, 0.0, 1.0);
  const float N = 28.0;
  float TAU = 6.2831853;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float fi0 = floor(ang / TAU * N + 0.5);
  vec3 col = getMappedColor(0.0) * 0.2;
  float acc = 0.0;
  for (int s = -1; s <= 1; s++) {
    float fi = fi0 + float(s);
    float h = hash21(vec2(mod(fi, N), 2.0 + uSeed));
    float a0 = fi / N * TAU;
    float L = (0.2 + 0.22 * h) * (0.8 + 0.5 * uBass);
    float bend = sway * 0.5 * sin(t * (0.5 + 0.4 * h) + r * 7.0 + TAU * h) * r;
    float da = mod(ang - a0 - bend + 3.14159265, TAU) - 3.14159265;
    float perp = abs(da) * max(r, 0.001);
    float u = clamp(r / max(L, 0.001), 0.0, 1.0);
    float w = mix(0.022, 0.006, u);
    float inside = step(r, L) * smoothstep(0.02, 0.06, r);
    float body = smoothstep(w, w * 0.3, perp) * inside;
    float halo = exp(-perp * 60.0) * inside * 0.25;
    vec3 c = getMappedColor(clamp(0.15 + 0.8 * u, 0.0, 1.0));
    col += c * (body * (0.7 + 0.3 * u) + halo * (0.4 + lume));
    float tipd = length(vec2(perp, r - L));
    col += mix(c, vec3(1.0), 0.6) * (smoothstep(0.014, 0.0, tipd) + exp(-tipd * 45.0) * 0.5) * (0.6 + 0.8 * lume);
  }
  col += getMappedColor(0.25) * exp(-r * 14.0) * 0.8;
  return col * (1.0 + uBass * 0.1);
}`;

// Light split by a faceted crystal: diagonal facets, each carrying its own
// slice of the palette, with the red/green/blue channels sampled at slightly
// different positions so edges fringe like real dispersion.
const PRISM = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 dir = vec2(cos(0.55), sin(0.55));
  float s = dot(p, dir) * 3.4 * uA + sin(p.y * 1.7 + t * 0.18) * 0.9 + sin(p.x * 1.2 - t * 0.12) * 0.7;
  float id = floor(s);
  float local = fract(s);
  float base = hash21(vec2(id, 3.1)) * 0.7 + t * 0.03;
  float k = base + local * 0.45;
  vec3 c0 = getMappedColor(fract(k - 0.07 * uB));
  vec3 c1 = getMappedColor(fract(k));
  vec3 c2 = getMappedColor(fract(k + 0.07 * uB));
  vec3 col = vec3(c0.r, c1.g, c2.b);
  col *= 0.62 + 0.6 * (1.0 - local);
  float edge = smoothstep(0.035, 0.0, min(local, 1.0 - local));
  col += edge * (0.32 + 0.3 * uTreble);
  return col;
}`;

// Holographic foil: thin-film interference approximated by sampling the
// palette at per-channel phase offsets along a warped surface coordinate, with
// a sparkle where the film flips.
const HOLOGRAPHIC = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float h = fbm3(p * 0.5 + vec2(t * 0.04, -t * 0.03));
  float h2 = fbm3(p * 1.3 - t * 0.05);
  float film = (h * 2.2 + h2 * 0.6 + dot(p, vec2(0.35, 0.5)) * 0.9) * uA + t * 0.05 + uBass * 0.1;
  vec3 col = vec3(
    getMappedColor(fract(film)).r,
    getMappedColor(fract(film + 0.09)).g,
    getMappedColor(fract(film + 0.18)).b);
  float sp = pow(max(0.0, sin(film * 12.566 + h2 * 6.0)), 10.0) * 0.38 * uB;
  float l = luma(col);
  col = mix(vec3(l), col, 1.18);
  return col + sp;
}`;

// Flowing layered ribbons: stacked sine bands with soft shaded edges, each
// layer offset in phase so they glide over one another.
const WAVES = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec3 col = getMappedColor(0.0) * 0.32;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float y = p.y * 1.1 + (fi - 3.5) * 0.30
      + 0.30 * uA * sin(p.x * (0.95 + fi * 0.09) + t * (0.26 + fi * 0.04) + fi * 1.3)
      + 0.09 * sin(p.x * 2.4 - t * 0.33 + fi * 2.1)
      + uBass * 0.05 * sin(fi + t);
    float thick = 0.62 * uB;
    float cover = smoothstep(0.0, 0.014, y) * (1.0 - smoothstep(thick - 0.05, thick, y));
    float k = clamp(y / thick, 0.0, 1.0);
    vec3 band = getMappedColor(fract(fi / 8.0 + 0.04 * t + 0.12 * k));
    vec3 lit = band * (0.55 + 0.65 * (1.0 - k)) + smoothstep(0.05, 0.0, y) * 0.35;
    col = mix(col, lit, cover);
  }
  return col;
}`;



// A glow welling up from the bottom edge, its crest rippled by slow noise.
const EDGE_GLOW = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  float fromBottom = 1.0 - uv.y;
  float wob = (fbm3(vec2(c.x * 0.9, t * 0.10)) - 0.45) * 0.30 * uB;
  float reach = (0.44 + uBass * 0.10) * uA;
  // The +0.2 keeps the crest's zero point below the frame so the glow never
  // clips to a flat saturated band at the very edge.
  float I = exp(-pow(max(fromBottom + wob + 0.2, 0.0) / reach, 1.35));
  I *= 0.88 + 0.12 * sin(c.x * 3.0 + t * 0.4);
  I += 0.10 * exp(-pow(uv.y / 0.30, 1.6));
  return lightRamp(I);
}`;

// Vertical folds of light rising from the bottom: two interfering sine
// harmonics set where each fold crests, with fine vertical grain.
const CURTAINS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  float x = c.x * 1.1 * uA;
  float f1 = 0.5 + 0.5 * sin(x * 2.2 + 1.5 * sin(x * 1.1 + t * 0.15) + t * 0.20);
  float f2 = 0.5 + 0.5 * sin(x * 4.6 - t * 0.25 + 2.0 * fbm3(vec2(x * 0.8, t * 0.05)));
  float fold = mix(f1, f2, 0.30);
  float fromBottom = 1.0 - uv.y;
  float crest = (0.55 + 0.80 * fold + uBass * 0.15) * uB;
  float I = (0.30 + 0.70 * fold) * smoothstep(crest, 0.0, fromBottom) * 0.70;
  I += 0.10 * vnoise(vec2(x * 16.0, t * 0.3)) * smoothstep(0.9, 0.0, fromBottom);
  I += 0.14 * exp(-pow(fromBottom / 0.22, 1.5));
  return lightRamp(I);
}`;

// A dark disc ringed by a bright corona that swells brighter on one side and
// slowly turns, with a soft halo bleeding outward.
const ECLIPSE = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  float r = length(c);
  float a = atan(c.y, c.x);
  float R = (0.82 + uBass * 0.05) * uA;
  float side = 0.62 + 0.38 * cos(a - t * 0.12 - 0.8);
  float ring = exp(-pow((r - R) / (0.075 * uB), 2.0));
  float halo = exp(-max(r - R, 0.0) * 2.1 / uB) * 0.55 * smoothstep(R - 0.10, R + 0.05, r);
  float rays = 0.88 + 0.12 * sin(a * 11.0 + t * 0.3 + 3.0 * vnoise(vec2(a * 2.0, t * 0.1)));
  float I = (ring * 1.15 + halo * rays) * side;
  float inner = smoothstep(R - 0.02, R - 0.25, r) * 0.05;
  return lightRamp(I + inner);
}`;

// Light fanning out of a dark center: angular spokes (a coarse sine warped by
// noise, plus a fine grain) darkening toward the middle, over a soft vertical
// wash.
const RAYS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  float r = length(c);
  float a = atan(c.y, c.x);
  float spokes = 0.5 + 0.5 * sin(a * floor(14.0 * uA + 0.5) + t * 0.28 + 2.0 * vnoise(vec2(a * 3.0, t * 0.2)));
  float grain = vnoise(vec2(a * 22.0, t * 0.15 + r * 0.4));
  float ray = pow(mix(spokes, grain, 0.5), 2.0);
  float reach = smoothstep(0.15, 1.8 * uB, r);
  float I = (0.10 + 0.55 * reach) * (0.55 + 0.75 * ray) + 0.28 * uv.y + uBass * 0.12 * reach;
  return lightRamp(I);
}`;

// Out-of-focus lights: three depth layers of soft discs drifting at different
// speeds, each with a faintly brighter rim, additively blended over near-black.
const BOKEH = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  vec3 acc = getMappedColor(0.0) * 0.10;
  for (int L = 0; L < 3; L++) {
    float fl = float(L);
    float sz = (0.85 + 0.75 * fl) / uB;
    vec2 q = c / sz + vec2(t * 0.022 * (1.0 + fl), t * 0.016) + fl * 7.3;
    vec2 id = floor(q);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cell = id + vec2(float(i), float(j));
        vec2 rnd = hash22(cell + fl * 13.0);
        vec2 cc = cell + 0.2 + 0.6 * rnd + 0.15 * vec2(sin(t * 0.2 + rnd.x * 6.28), cos(t * 0.17 + rnd.y * 6.28));
        float rad = (0.17 + 0.21 * hash21(cell * 1.7 + fl)) * uA;
        float d = length(q - cc);
        float disc = smoothstep(rad, rad * 0.80, d);
        float rim = smoothstep(rad * 0.68, rad, d) * smoothstep(rad + 0.025, rad, d);
        float a = (0.42 + 0.50 * hash21(cell * 3.1)) * (1.0 - 0.20 * fl) * (1.0 + uBass * 0.5);
        vec3 dc = getMappedColor(fract(hash21(cell * 5.3) * 0.9 + 0.05 * fl));
        acc += dc * 1.25 * (disc * 0.55 + rim * 0.65) * a;
      }
    }
  }
  return acc;
}`;

// A tilted glowing ring on black — an orbit seen at an angle — with bright
// hotspots circling it, a thinner inner ring running the other way, and a soft
// halo.
const VORTEX = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  float rot = 0.30 + 0.14 * sin(t * 0.12);
  float cs = cos(rot), sn = sin(rot);
  vec2 q = vec2(cs * c.x + sn * c.y, -sn * c.x + cs * c.y);
  q.y *= 1.75 * uB;
  float r = length(q);
  float a = atan(q.y, q.x);
  float R = (1.32 + uBass * 0.07) * uA;
  float ring = exp(-pow((r - R) / 0.12, 2.0));
  float inner = exp(-pow((r - R * 0.80) / 0.055, 2.0)) * 0.50;
  float hot = pow(0.5 + 0.5 * cos(a * 2.0 - t * 0.5 + 0.8 * sin(t * 0.2)), 2.5);
  float hot2 = pow(0.5 + 0.5 * cos(a * 3.0 + t * 0.35), 3.0);
  float halo = exp(-abs(r - R) * 2.0) * 0.30;
  float I = ring * (0.28 + 0.95 * hot) + inner * (0.35 + 0.65 * hot2) + halo * (0.45 + 0.55 * hot);
  return lightRamp(I);
}`;

// A rainbow dispersion arc sweeping out of a corner over a flat base: the
// palette is sampled at a different position for each of R, G and B, so the arc
// fringes like light split by glass.
const SPECTRAL = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  vec2 corner = vec2(-2.2, -1.7) + 0.12 * vec2(sin(t * 0.13), cos(t * 0.17));
  float d = length(c - corner);
  float D = (2.45 + 0.20 * sin(t * 0.18) + uBass * 0.12) * uA;
  float band = exp(-pow((d - D) / (0.95 * uB), 2.0));
  float ph = (d - D) * 0.42 + 0.5 + t * 0.02;
  vec3 spec = vec3(
    getMappedColor(fract(ph - 0.07)).r,
    getMappedColor(fract(ph)).g,
    getMappedColor(fract(ph + 0.07)).b);
  vec3 base = getMappedColor(0.55) * 0.62;
  float inner = smoothstep(D, D - 1.8, d) * 0.28;
  vec3 col = mix(base, spec * 1.1, band);
  return col + inner * getMappedColor(0.85) * 0.35;
}`;

// Soft fabric folds: a height field of crossing diagonal swells, lit from one
// corner, mapped through the palette from shadow to highlight.
const DRAPE = `
float drapeH(vec2 p, float t) {
  vec2 q = p * 0.75;
  float h = 0.65 * sin(dot(q, vec2(0.9, 0.5)) * 1.7 + t * 0.16 + 1.1 * sin(dot(q, vec2(-0.3, 0.9)) * 1.1 - t * 0.10));
  h += 0.22 * sin(dot(q, vec2(0.6, -0.8)) * 2.6 - t * 0.20 + 0.7 * fbm3(q * 0.5 + t * 0.03));
  return h;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  float e = 0.03;
  float h = drapeH(p, t);
  vec2 g = vec2(drapeH(p + vec2(e, 0.0), t) - h, drapeH(p + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-g * 0.85 * uA, 1.0));
  vec3 L = normalize(vec3(-0.55, -0.45, 0.7));
  float diff = dot(n, L);
  // Shade within a narrow slice of the palette (so folds read as light and
  // shadow, not as a rainbow), with the slice itself drifting slowly across it.
  float drift = 0.5 + 0.22 * sin(t * 0.07 + dot(p, vec2(0.25, 0.15)));
  float k = drift + 0.55 * (diff - 0.66) + 0.05 * h + uBass * 0.05;
  vec3 col = getMappedColor(clamp(k, 0.0, 1.0));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float sheen = pow(max(dot(n, H), 0.0), 22.0) * 0.20 * uB;
  return col * (0.80 + 0.30 * diff) + sheen;
}`;

// A mesh gradient (one drifting color blob per palette color) whose lookup
// coordinates are pushed around by a slow flow field, with a satin sheen
// riding over the folds — like silk stretched over colored light.
const FLOW_MESH = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float asp = uSize.x / uSize.y;
  vec2 q = (uv - 0.5) * vec2(asp, 1.0) / max(uScale * 0.33, 0.05) + 0.5 * vec2(asp, 1.0);
  vec2 flow = vec2(fbm3(q * 1.1 + vec2(t * 0.05, 0.0)), fbm3(q * 1.1 + vec2(4.0, -t * 0.04))) - 0.5;
  vec2 w = q + flow * 0.85 * uA;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < ${12}; i++) {
    if (i >= uColorCount) break;
    float fi = float(i);
    vec2 h = hash22(vec2(fi * 7.13, 3.7 + uSeed * 0.01));
    vec2 c = vec2(0.5 * asp, 0.5) + vec2(
      sin(t * (0.09 + 0.14 * h.x) + fi * 2.399 + h.y * 6.28) * 0.46 * asp,
      cos(t * (0.11 + 0.12 * h.y) + fi * 1.731 + h.x * 6.28) * 0.46);
    float d = length(w - c);
    float wt = pow(1.0 / (d * d + 0.012), 1.9);
    vec3 col = uColors[i];
    acc += wt * blendIn(col);
    wsum += wt;
  }
  acc /= max(wsum, 1e-5);
  vec3 base = blendOut(acc);
  float fold = fbm3(w * 1.5 + vec2(t * 0.03, 0.0)) * 5.5 + t * 0.2;
  float sat = pow(0.5 + 0.5 * sin(fold), 4.0);
  vec3 col = base * (0.82 + 0.30 * sat * uB) + sat * 0.14 * uB * (1.0 + uBass * 0.5);
  return mix(vec3(luma(col)), col, 1.15);
}`;



// One wide ribbon bending across the frame, shaded across its width with the
// palette twisting along its length.
const RIBBON = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float y = p.y * 0.9 + 0.55 * sin(p.x * 0.8 + t * 0.22) + 0.25 * sin(p.x * 1.9 - t * 0.31);
  float w = 0.55 * uA;
  float d = abs(y) / w;
  float body = 1.0 - smoothstep(0.86, 1.0, d);
  float shade = 1.0 - d * d;
  float k = 0.5 + 0.5 * sin(p.x * 0.9 + y * 3.0 * uB + t * 0.3);
  vec3 bg = getMappedColor(0.0) * 0.30;
  vec3 col = getMappedColor(k) * (0.50 + 0.50 * shade);
  col += pow(max(shade, 0.0), 6.0) * 0.07 * (1.0 + uTreble * 0.5);
  return mix(bg, col, body);
}`;

// Oil on water: a slowly shifting film whose color comes from the palette
// sampled at a different phase for each of R, G and B, triangle-folded so there
// is no seam where the palette wraps.
const IRIDESCENT = `
float tri(float x) { return abs(fract(x) * 2.0 - 1.0); }
vec3 shade(vec2 p, vec2 uv, float t) {
  float h = fbm3(p * 0.6 * uA + vec2(t * 0.03, -t * 0.02));
  float film = h * 3.0 * uB + dot(p, vec2(0.20, 0.35)) + t * 0.04 + uBass * 0.08;
  vec3 col = vec3(
    getMappedColor(tri(film)).r,
    getMappedColor(tri(film + 0.10)).g,
    getMappedColor(tri(film + 0.20)).b);
  col = mix(vec3(luma(col)), col, 1.12);
  return col * (0.80 + 0.30 * h);
}`;

// Sparks drifting up out of a glowing floor: three depth layers of tiny, flickering
// points over near-black.
const EMBERS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 c = cpos();
  // uv.y is 1 at the bottom of the frame: heat is highest there and fades as sparks rise.
  float heat = clamp(uv.y, 0.0, 1.0);
  vec3 acc = getMappedColor(0.0) * 0.07;
  acc += getMappedColor(0.30) * 0.34 * pow(heat, 3.2);
  for (int L = 0; L < 3; L++) {
    float fl = float(L);
    vec2 q = c * (1.5 + 0.9 * fl) * uB;
    q.y -= t * (0.30 + 0.16 * fl);
    q += fl * 5.7;
    vec2 id = floor(q);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 cell = id + vec2(float(i), float(j));
        vec2 rnd = hash22(cell + fl * 17.0);
        if (rnd.x < 0.42) continue;
        vec2 cc = cell + 0.2 + 0.6 * rnd + vec2(0.22 * sin(t * 0.8 + rnd.x * 6.28 + q.y * 0.6), 0.0);
        vec2 dv = q - cc;
        // Stretched along the rise so each spark leaves a short streak.
        float d = length(vec2(dv.x, dv.y * 0.55));
        float r = (0.035 + 0.045 * rnd.y) * uA;
        float flick = 0.55 + 0.45 * sin(t * 2.4 + rnd.x * 40.0);
        float core = exp(-pow(d / r, 2.0));
        float halo = 0.22 * exp(-pow(d / (r * 3.2), 2.0));
        float life = 0.35 + 0.65 * heat;
        // Hot, bright sparks low in the frame cool toward the palette's early colors as they rise.
        vec3 sc = getMappedColor(clamp(0.30 + 0.65 * (heat * 0.75 + rnd.y * 0.25), 0.0, 1.0));
        acc += sc * (core * 1.5 + halo) * flick * life * (1.0 + uTreble * 0.5);
      }
    }
  }
  return acc;
}`;

// Soft-edged horizontal color bands whose boundaries undulate.
const BANDS = `
vec3 shade(vec2 p, vec2 uv, float t) {
  float w = p.y * 0.8 + (0.25 * sin(p.x * 0.9 + t * 0.2) + 0.12 * sin(p.x * 2.1 - t * 0.27 + p.y)) * uA;
  float N = 6.0;
  float s = abs(fract(w * 0.24 + t * 0.012 + uBass * 0.05) * 2.0 - 1.0) * N;
  float id = floor(s);
  float f = fract(s);
  float e = smoothstep(1.0 - 0.12 * uB, 1.0, f);
  vec3 a = getMappedColor(clamp(id / (N - 1.0), 0.0, 1.0));
  vec3 b = getMappedColor(clamp((id + 1.0) / (N - 1.0), 0.0, 1.0));
  return mix(a, b, e);
}`;


const STYLE_BODIES: Record<StyleFieldId, string> = {
  smoke: SMOKE,
  glass: GLASS,
  mesh: MESH,
  mercury: MERCURY,
  contour: CONTOUR,
  tunnel: TUNNEL,
  prism: PRISM,
  holographic: HOLOGRAPHIC,
  waves: WAVES,
  'edge-glow': EDGE_GLOW,
  curtains: CURTAINS,
  eclipse: ECLIPSE,
  rays: RAYS,
  bokeh: BOKEH,
  vortex: VORTEX,
  spectral: SPECTRAL,
  drape: DRAPE,
  'flow-mesh': FLOW_MESH,
  ribbon: RIBBON,
  iridescent: IRIDESCENT,
  embers: EMBERS,
  bands: BANDS,
  corridor: CORRIDOR,
  anemone: ANEMONE,
  ...SCENE_BODIES,
  parasite: PARASITE,
  dandelion: DANDELION,
  wake: WAKE,
  liquidlight: LIQUIDLIGHT,
  oilcells: OILCELLS,
  contentdrum: CONTENTDRUM,
  contentcorridor: CONTENTCORRIDOR,
  prismspokes: PRISMSPOKES,
  lightrails: LIGHTRAILS,
  facetdrift: FACETDRIFT,
  wirereveal: WIREREVEAL,
  phyllo: PHYLLO,
  epicycle: EPICYCLE,
  litcaps: LITCAPS,
  capsulestack: CAPSULESTACK,
  gzhelbrush: GZHEL,
  softbarrel: SOFTBARREL,
  isogrid: ISOGRID,
  linemaze: LINEMAZE,
  beadspokes: BEADSPOKES,
  brushbloom: BRUSHBLOOM,
  fanfold: FANFOLD,
  shearquad: SHEARQUAD,
  overlapdots: OVERLAPDOTS,
  echostack: ECHOSTACK,
  orbfield: ORBFIELD,
  breathingorb: BREATHINGORB,
  sawswirl: SAWSWIRL,
  overlaprosette: OVERLAPROSETTE,
  halfmoons: HALFMOONS,
  splitrings: SPLITRINGS,
  crossstitch: CROSSSTITCH,
  tullecurtain: TULLECURTAIN,
  petaltiles: PETALTILES,
  warpgrid: WARPGRID,
  constellation: CONSTELLATION,
  starfield: STARFIELD,
  colorblocks: COLORBLOCKS,
  washes: WASHES,
  armillary: ARMILLARY,
  fibsphere: FIBSPHERE,
  dotdissolve: DOTDISSOLVE,
  ptvase: PTVASE,
  glyphtiles: GLYPHTILES,
  glyphfield: GLYPHFIELD,
  arccells: ARCCELLS,
  orbitgrid: ORBITGRID,
  pttorus: PTTORUS,
  ptsphere: PTSPHERE,
  bokehclear: BOKEHCLEAR,
  bokehring: BOKEHRING,
  bokehhex: BOKEHHEX,
  hextunnel: HEXTUNNEL,
  gyro: GYRO,
  glassbricks: GLASSBRICKS,
  frost: FROST,
  terrace: TERRACE,
  blinds: BLINDS,
  skyline: SKYLINE,
  beadcorridor: BEADCORRIDOR,
  crumple: CRUMPLE,
  bubblering: BUBBLERING,
  glassblob: GLASSBLOB,
  cloth: CLOTH,
  satin: SATIN,
  inkblots: INKBLOTS,
  inkplume: INKPLUME,
  particlering: PARTICLERING,
  beams: BEAMS,
  slice: SLICE,
  dotmandala: DOTMANDALA,
  rosecurves: ROSECURVES,
  specring: SPECRING,
  specscope: SPECSCOPE,
  specbars: SPECBARS,
  gradstripes: GRADSTRIPES,
  chains: CHAINS,
  discoballs: DISCOBALLS,
  bubbles: BUBBLES,
  lenses: LENSES,
  shards: SHARDS,
  ripples: RIPPLES,
  strata: STRATA,
  metasplit: METASPLIT,
  pastelmaze: PASTELMAZE,
  paperwires: PAPERWIRES,
  scales: SCALES,
  lozenges: LOZENGES,
  softcells: SOFTCELLS,
  squircles: SQUIRCLES,
  pearlblob: PEARLBLOB,
  globecontour: GLOBECONTOUR,
  globecraters: GLOBECRATERS,
  flowlines: FLOWLINES,
  urchin: URCHIN,
  orbits: ORBITS,
  dotrings: DOTRINGS,
  curtainrain: CURTAINRAIN,
  prismfold: PRISMFOLD,
  glassdrops: GLASSDROPS,
  meshweave: MESHWEAVE,
  globemirror: GLOBEMIRROR,
  sprouts: SPROUTS,
  colony: COLONY,
  isoblocks: ISOBLOCKS,
  wires: WIRES,
  planet: PLANET,
  discs: DISCS,
  growthink: GROWTHINK,
  growth: GROWTH,
  automata: AUTOMATA,
  orb: ORB,
  globecheck: GLOBECHECK,
  globewire: GLOBEWIRE,
  globedots: GLOBEDOTS,
  linefield: LINEFIELD,
  shells: SHELLS,
  horizon: HORIZON,
  wormhole: WORMHOLE,
  globe: GLOBE,
};

export const STYLE_FIELD_IDS = Object.keys(STYLE_BODIES) as StyleFieldId[];
export const isStyleFieldId = (id: string | null | undefined): id is StyleFieldId =>
  !!id && Object.prototype.hasOwnProperty.call(STYLE_BODIES, id);

const programs = new Map<string, WebGLProgram>();
let programsGL: WebGL2RenderingContext | null = null;
// A style whose shader fails to compile on this device is remembered so the
// registry falls back once, quietly, instead of retrying (and logging) every
// frame.
const failedStyles = new Set<string>();

export function detectStyleFieldGLSupport(): boolean {
  return detectFieldGLSupport();
}
export const hasStyleFieldFailed = (id: string): boolean => failedStyles.has(id);

function getProgram(gl: WebGL2RenderingContext, id: StyleFieldId): WebGLProgram {
  if (programsGL !== gl) {
    programs.clear();
    programsGL = gl;
  }
  let program = programs.get(id);
  if (!program) {
    program = linkProgram(gl, FULLSCREEN_VERT_SRC, PRELUDE + STYLE_BODIES[id] + MAIN);
    programs.set(id, program);
  }
  return program;
}

// Gradients that show the Photo source inside themselves. The source is uploaded to a texture for them (and only them).
const TEXTURED = new Set<string>(PICTURE_GRADIENTS);
export const isTexturedStyle = (id: string): boolean => TEXTURED.has(id);
let texGL: WebGL2RenderingContext | null = null;
let tex: WebGLTexture | null = null;
let texSource: unknown = null;
let texLoaded = false;

// Puts the Photo source into texture unit 0. A picture is uploaded once; a clip or the camera every frame. Returns whether a
// picture is there to show (the shaders draw a palette test pattern when it is not).
function bindPhotoTexture(gl: WebGL2RenderingContext, source: unknown): boolean {
  if (texGL !== gl) { texGL = gl; tex = null; texSource = null; texLoaded = false; }
  if (!tex) {
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const isVideo = typeof HTMLVideoElement !== 'undefined' && source instanceof HTMLVideoElement;
  if (!source) { texLoaded = false; texSource = null; return false; }
  if (isVideo) {
    if ((source as HTMLVideoElement).readyState < 2 || !(source as HTMLVideoElement).videoWidth) return texLoaded;
  } else if (texSource === source && texLoaded) {
    return true;
  }
  try {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source as TexImageSource);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    texSource = source; texLoaded = true;
  } catch { texLoaded = false; }
  return texLoaded;
}

export function drawStyleFieldGL(id: StyleFieldId, P: DrawCtx): CanvasGradient | undefined {
  const {
    canvas, ctx, displayWidth, displayHeight, gradientColors, fieldContrast, paletteMode, paletteBands,
    centerX, centerY, zoom, structuralSeed, fieldScale, fieldAnimTime, fieldShapeA, fieldShapeB, fieldShapeC, fieldSwirl,
    isAudioEnabled, isAudioReactive, audioSubBassLevel, audioMidsLevel, audioTrebleLevel,
  } = P;
  if (canvas.width === 0 || canvas.height === 0) return undefined;

  const { gl, canvas: glCanvas } = getSharedFieldGL(displayWidth, displayHeight);
  let program: WebGLProgram;
  try {
    program = getProgram(gl, id);
  } catch (err) {
    failedStyles.add(id);
    throw err;
  }

  const audio = !!(isAudioEnabled && isAudioReactive);
  // The app-driven clock (InteractiveGradient.tsx): frozen while paused, scaled by the
  // playback speed and this gradient's Speed, and synced to Display windows.
  const time = fieldAnimTime ?? 0;
  const scale = 3 * (fieldScale ?? 1) / Math.max(0.05, zoom ?? 1);

  const level = (v: number) => (audio ? Math.min(1, v / 5) : 0), bass = level(audioSubBassLevel), mids = level(audioMidsLevel), treble = level(audioTrebleLevel);
  const isModel = Object.prototype.hasOwnProperty.call(MODEL_BODIES, id);
  if (isModel) {
    const shapes = { a: fieldShapeA ?? 1, b: fieldShapeB ?? 1, c: fieldShapeC ?? 0 };
    drawModel(gl, id, { w: glCanvas.width, h: glCanvas.height, displayWidth, displayHeight, centerX, centerY, scale, time, ...shapes, bass, mids, treble, setup: P.layers?.model },
      PRELUDE, p => setColorUniforms(gl, p, gradientColors, fieldContrast, paletteMode, paletteBands));
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // The cloud scenes walk a long way through a volume for every pixel, and are soft, so they fill only a corner of the canvas and are
  // enlarged below.
  const volume = VOLUME_SCENES.has(id);
  const k = volume ? budgetScale(glCanvas.width, glCanvas.height, isGLExportMode() ? VOLUME_EXPORT_BUDGET : VOLUME_PIXEL_BUDGET * glFrameQuality() ** 2) : 1;
  const w = Math.max(1, Math.round(glCanvas.width * k)), h = Math.max(1, Math.round(glCanvas.height * k));
  gl.viewport(0, 0, w, h);
  gl.useProgram(program);
  setSizeUniform(gl, program, glCanvas.width, glCanvas.height);
  if (volume) bindCloudNoise(gl, program);
  if (isModel) gl.uniform1i(gl.getUniformLocation(program, 'uModel'), 0);
  gl.uniform2f(gl.getUniformLocation(program, 'uCenter'), centerX, centerY);
  gl.uniform1f(gl.getUniformLocation(program, 'uScale'), scale);
  gl.uniform1f(gl.getUniformLocation(program, 'uFit'), fieldScale ?? 1);
  gl.uniform1f(gl.getUniformLocation(program, 'uTime'), time);
  // structuralSeed spans 0-1e6; wrapped so the hash noise keeps float precision.
  gl.uniform1f(gl.getUniformLocation(program, 'uA'), fieldShapeA ?? 1);
  gl.uniform1f(gl.getUniformLocation(program, 'uB'), fieldShapeB ?? 1);
  // A strong reaction to sound can ask for more than the slider has. Lightning must not go past its brightest.
  const cRange = thirdShapeRange('fieldShapeC', id);
  const c = fieldShapeC ?? 1;
  gl.uniform1f(gl.getUniformLocation(program, 'uC'), cRange ? Math.min(cRange.max, Math.max(cRange.min, c)) : c);
  gl.uniform1f(gl.getUniformLocation(program, 'uSwirl'), fieldSwirl ?? 0);
  gl.uniform1fv(gl.getUniformLocation(program, 'uSpec'), audioSpectrum.bands);
  gl.uniform1fv(gl.getUniformLocation(program, 'uWave'), audioSpectrum.wave);
  gl.uniform1f(gl.getUniformLocation(program, 'uSpecOn'), audioSpectrum.active ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(program, 'uSeed'), (structuralSeed ?? 0) % 97);
  gl.uniform1f(gl.getUniformLocation(program, 'uBass'), bass);
  gl.uniform1f(gl.getUniformLocation(program, 'uMids'), mids);
  gl.uniform1f(gl.getUniformLocation(program, 'uTreble'), treble);
  if (TEXTURED.has(id)) {
    const src = P.photoImageRef?.current ?? null;
    const on = bindPhotoTexture(gl, src);
    gl.uniform1i(gl.getUniformLocation(program, 'uTex'), 0);
    gl.uniform1f(gl.getUniformLocation(program, 'uTexOn'), on ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(program, 'uTexFlip'), isMirrored(src) ? 1 : 0);
  }
  setColorUniforms(gl, program, gradientColors, fieldContrast, paletteMode, paletteBands);
  drawFieldFullscreen(gl);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, displayWidth, displayHeight);
  ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, displayWidth, displayHeight);
  return undefined;
}
