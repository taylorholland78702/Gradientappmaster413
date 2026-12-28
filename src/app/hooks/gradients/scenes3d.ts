// The Clouds scenes (Sunrise, Storm), and the list of all the 3D scenes. Each is a `shade()` body for drawStyleFieldGL.ts, so it gets the
// same clock, palette, drag-to-move center, Scale and Swirl as every other styled gradient. y points up in here.

import { FORM_BODIES } from './scenes3dForms';
import { MODEL_BODIES } from './scenes3dModels';
import { MATTER_BODIES } from './scenes3dMatter';
import { VOLUME_NOISE } from './scenes3dNoise';

// ---------------------------------------------------------------- Clouds
// A flight over a sea of clouds. The clouds are a solid volume that each pixel's ray walks through, with softer noise farther away.
const SKY = VOLUME_NOISE + `
vec3 gFlight = vec3(0.0);
// How far to the side the sun or moon stands: less in a tall picture, so it stays in view.
float aside(float x) { return x * min(1.0, 0.72 * uSize.x / uSize.y); }
float gCover = 0.0;
float gTowers = 0.0;
// Tall heaps stand in slow, wide groups. Returns how much higher the cloud reaches here.
float towerAt(vec2 xz) {
  float n = n3(vec3(xz.x * 0.16, 4.0 + uSeed, xz.y * 0.16)) * 0.65 + n3(vec3(xz.x * 0.37, 11.0, xz.y * 0.37)) * 0.35;
  return smoothstep(0.46, 0.80, n) * gTowers;
}
// Positive inside the cloud; below zero it is roughly how far away the cloud is. The fine detail is only looked up where the broad
// shape comes near enough for it to matter.
float cloud(vec3 p, float tw, int octaves) {
  vec3 q = (p + gFlight) * vec3(1.0, 1.15, 1.0);
  float k = 2.3 + 0.9 * tw, base = gCover + 0.55 * tw - p.y;
  float f = 0.5 * n3(q * 0.85);
  q = q.zxy * 2.03 + 3.1; f += 0.26 * n3(q * 0.85);
  if (octaves < 3 || base + (f + 0.245) * k < 0.0) return base + (f + 0.10) * k;
  q = q.yzx * 2.11 - 1.3; f += 0.135 * n3(q * 0.85);
  if (octaves > 3) { q = q.zxy * 2.07 + 5.7; f += 0.07 * n3(q * 0.85); } else f += 0.035;
  if (octaves > 4) { q = q.yzx * 2.13 + 2.2; f += 0.04 * n3(q * 0.85); } else f += 0.02;
  return base + f * k;
}
vec3 skyPalette(float k) { return getMappedColor(clamp(k, 0.0, 0.995)); }
// Worked out once for the pixel, not at every step: the colors of the shaded and lit sides, and the lightning.
vec3 gShadeLow, gShadeHigh, gLight, gFlash;
vec4 gStrike[2];
`;
const FLIGHT = (tones: string, inside: string) => SKY + tones + `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667;
  float sway = sin(t * 0.07) * 0.22;
  gFlight = vec3(sin(t * 0.05) * 1.6, 0.0, t * 0.55);
  setScene(t);
  float bank = sway * 0.10;
  q = mat2(cos(bank), -sin(bank), sin(bank), cos(bank)) * q;
  vec3 ro = vec3(0.0, EYE_Y + 0.10 * sin(t * 0.23), 0.0);
  vec3 rd = normalize(vec3(q.x, -q.y - LOOK_DOWN, 1.35));
  vec3 sky = skyAt(rd, t);
  float top = gCover + 2.40 + gTowers * 1.50, bottom = -1.7;
  float t0 = 0.12, t1 = 52.0;
  if (ro.y > top) { if (rd.y >= 0.0) return sky; t0 = max(t0, (ro.y - top) / -rd.y); }
  else if (rd.y > 0.0) t1 = min(t1, (top - ro.y) / rd.y);
  if (rd.y < 0.0) t1 = min(t1, (ro.y - bottom) / -rd.y);
  // Each pixel starts and steps a little differently, so the steps never line up into visible slices.
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float d = t0 + (0.05 + 0.030 * t0) * jit;
  vec4 sum = vec4(0.0);
  vec3 L = sunDir();
  for (int i = 0; i < 84; i++) {
    if (d > t1 || sum.a > 0.985) break;
    vec3 pos = ro + rd * d;
    // Towers keep clear of the camera's own path.
    float tw = towerAt(pos.xz + gFlight.xz) * smoothstep(2.5, 9.0, length(pos.xz));
    int oct = d < 7.0 ? 5 : d < 13.0 ? 4 : d < 24.0 ? 3 : 2;
    float den = cloud(pos, tw, oct);
    float walk = max(0.045, 0.024 * d) * (0.70 + 0.60 * jit);
    if (den > 0.0) {
      // Light: how much thinner the cloud is a little way toward the light.
      float thin = clamp((den - cloud(pos + L * 0.32, tw, min(oct, 3))) / 0.42 + 0.22, 0.0, 1.0);
      float high = clamp((pos.y + 0.9) / (1.7 + gTowers), 0.0, 1.0);
      vec3 c = cloudColor(pos, rd, L, thin, high, min(den, 1.0), t);
      ${inside}
      c = mix(c, sky, 1.0 - exp(-0.0022 * d * d));
      float a = 1.0 - exp(-min(den * 1.6, 1.1) * walk * 14.0);
      sum += vec4(c * a, a) * (1.0 - sum.a);
      d += walk;
    } else d += max(walk, -den * (0.24 + 0.10 * jit));
  }
  // Past the end of the walk the deck carries on to the horizon, in the haze.
  return sum.rgb + sky * (1.0 - sum.a);
}`;

const SUNRISE = FLIGHT(`
const float EYE_Y = 2.9;
const float LOOK_DOWN = 0.22;
void setScene(float t) { gCover = -1.45 + 0.75 * uA + 0.12 * uBass; gTowers = 1.7 * uB * (1.0 + 0.18 * uMids);
  gShadeLow = mix(skyPalette(0.12), skyPalette(0.40), 0.45) * 0.42;
  gShadeHigh = mix(skyPalette(0.12), skyPalette(0.40), 0.85) * 0.84;
  gLight = mix(skyPalette(0.95), vec3(1.0), 0.38) * 1.08;
}
vec3 sunDir() { return normalize(vec3(aside(0.42), 0.05 + 0.16 * uC, 1.0)); }
vec3 skyAt(vec3 rd, float t) {
  float up = clamp(rd.y, -0.12, 1.0);
  vec3 low = mix(skyPalette(0.82), vec3(1.0), 0.18), high = skyPalette(0.22);
  vec3 c = mix(low, mix(skyPalette(0.52), high, smoothstep(0.10, 0.60, up)), smoothstep(-0.02, 0.30, up));
  // Thin streaks very high up.
  vec2 s = rd.xz / max(rd.y + 0.09, 0.05);
  float streak = smoothstep(0.50, 0.85, fbm3(vec2(s.x * 0.35 + s.y * 0.12, s.y * 1.25 + t * 0.012))) * smoothstep(0.03, 0.22, rd.y);
  c = mix(c, low, streak * 0.55);
  float sun = max(dot(rd, sunDir()), 0.0);
  vec3 hot = mix(skyPalette(0.99), vec3(1.0), 0.72);
  c += hot * (0.24 * pow(sun, 7.0) + 0.38 * pow(sun, 70.0)) * (0.85 + 0.35 * uBass);
  return mix(c, vec3(1.0), 0.95 * smoothstep(0.99925, 0.99965, sun));
}
vec3 cloudColor(vec3 pos, vec3 rd, vec3 L, float thin, float high, float den, float t) {
  vec3 c = mix(mix(gShadeLow, gShadeHigh, high), gLight, thin * (0.30 + 0.70 * high));
  // Thin edges in front of the sun light up.
  float toward = pow(max(dot(rd, L), 0.0), 5.0);
  return c + gLight * toward * (1.0 - den) * (0.30 + 0.25 * uBass);
}
`, '');

const STORM = FLIGHT(`
const float EYE_Y = 2.3;
const float LOOK_DOWN = 0.02;
vec3 sunDir() { return normalize(vec3(-0.50, 0.62, 0.55)); }
// Two storm cells take turns: each strikes at most once every two and a half seconds and fades over most of one, so the sky never
// strobes. xyz is where the light sits, ahead of the camera, w how bright it is.
vec4 strike(int which, float t) {
  float clock = t * 0.40 + float(which) * 0.5;
  float id = floor(clock), x = fract(clock);
  vec2 h = hash22(vec2(id, 5.0 + float(which)));
  float on = step(0.22, hash21(vec2(id, 31.0 + float(which))));
  float level = smoothstep(0.0, 0.05, x) * exp(-x * 7.0) * on;
  return vec4((h.x - 0.5) * 9.0, 0.35 + 1.2 * h.y, 5.0 + 7.0 * hash21(h), level * uC * (1.0 + 0.9 * uBass));
}
void setScene(float t) {
  gCover = -1.35 + 0.70 * uA + 0.10 * uBass;
  gTowers = 3.6 * uB;
  gShadeLow = skyPalette(0.05) * 0.10;
  gShadeHigh = mix(skyPalette(0.05), skyPalette(0.35), 0.4) * 0.32;
  gLight = mix(skyPalette(0.72), vec3(1.0), 0.12) * 0.62;
  gFlash = mix(skyPalette(0.90), vec3(1.0), 0.45);
  gStrike[0] = strike(0, t);
  gStrike[1] = strike(1, t);
}
vec3 skyAt(vec3 rd, float t) {
  float up = clamp(rd.y, 0.0, 1.0);
  vec3 c = mix(skyPalette(0.45) * 0.42, skyPalette(0.08) * 0.16, smoothstep(0.0, 0.50, up));
  vec2 s = rd.xy / rd.z * 46.0;
  vec2 id = floor(s);
  vec2 h = hash22(id + 17.0);
  float star = smoothstep(0.16, 0.0, length(fract(s) - 0.3 - 0.4 * h)) * step(0.86, hash21(id));
  c += vec3(star * (0.45 + 0.55 * h.x) * smoothstep(0.04, 0.35, up)) * 0.8;
  // Measured on the picture plane, so the moon stays round toward the edges.
  float md = length(rd.xy / max(rd.z, 0.05) - vec2(aside(-0.50), 0.40));
  vec3 moon = mix(skyPalette(0.98), vec3(1.0), 0.65);
  c += moon * (0.10 * exp(-md * 3.0) + 0.22 * exp(-md * 14.0));
  c = mix(c, moon * 0.95, smoothstep(0.050, 0.046, md));
  return c + gFlash * 0.05 * (gStrike[0].w + gStrike[1].w);
}
vec3 cloudColor(vec3 pos, vec3 rd, vec3 L, float thin, float high, float den, float t) {
  return mix(mix(gShadeLow, gShadeHigh, high), gLight, thin * (0.18 + 0.82 * high));
}
`, `
      for (int w = 0; w < 2; w++) {
        vec4 s = gStrike[w];
        if (s.w < 0.004) continue;
        vec3 off = pos - s.xyz;
        float fall = exp(-dot(off, off) * 0.16) + 0.36 * exp(-dot(off, off) * 0.03);
        c += gFlash * s.w * fall * (0.55 + 0.9 * (1.0 - min(den, 1.0)));
      }`);

export const SCENE_BODIES = { cloudsunrise: SUNRISE, cloudstorm: STORM, ...MATTER_BODIES, ...FORM_BODIES, ...MODEL_BODIES };

/** Scenes that read the noise block, and that are soft enough to be drawn at fewer pixels and enlarged. */
export const VOLUME_SCENES = new Set<string>(['cloudsunrise', 'cloudstorm', 'smokecolumn', 'smokeburst']);
export const VOLUME_PIXEL_BUDGET = 520_000;
export const VOLUME_EXPORT_BUDGET = 2_100_000;

let noiseGL: WebGL2RenderingContext | null = null;
let noiseTex: WebGLTexture | null = null;
/** Puts the 32 x 32 x 32 block of random values on texture unit 3. It is the same block every time, so a look keeps its clouds. */
export function bindCloudNoise(gl: WebGL2RenderingContext, program: WebGLProgram) {
  gl.activeTexture(gl.TEXTURE3);
  if (noiseGL !== gl || !noiseTex) {
    const N = 32, data = new Uint8Array(N * N * N);
    let s = 0x2f6e2b1;
    for (let i = 0; i < data.length; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      data[i] = (s >>> 8) & 255;
    }
    noiseGL = gl;
    noiseTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, noiseTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, data);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  } else gl.bindTexture(gl.TEXTURE_3D, noiseTex);
  gl.uniform1i(gl.getUniformLocation(program, 'uVol'), 3);
  gl.activeTexture(gl.TEXTURE0);
}

/** How much smaller than w x h to draw so it stays within `budget` pixels (1 when it already does). */
export const budgetScale = (w: number, h: number, budget: number): number => Math.min(1, Math.sqrt(budget / Math.max(1, w * h)));
