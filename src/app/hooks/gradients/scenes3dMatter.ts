// More 3D scenes: Smoke 3D (Column, Burst) and Crystals (Cluster, Cave). See scenes3d.ts for how a scene plugs in.
import { VOLUME_NOISE } from './scenes3dNoise';

// ---------------------------------------------------------------- Smoke 3D
// A block of smoke in a dark room, walked through step by step, with one colored light on each side of it.
const SMOKE_ROOM = VOLUME_NOISE + `
vec3 hue(float k) { return getMappedColor(clamp(k, 0.0, 0.995)); }
// Rounded, puffy noise, 0 to 1. Octaves that are left out count as their average.
float billow(vec3 q, int octaves) {
  float f = 0.52 * n3(q);
  q = q.yzx * 2.03 + 1.7; f += 0.26 * n3(q);
  if (octaves > 2) { q = q.zxy * 2.07 - 2.3; f += 0.13 * n3(q); } else f += 0.065;
  if (octaves > 3) { q = q.yzx * 2.11 + 4.1; f += 0.08 * n3(q); } else f += 0.04;
  return f;
}
// How much smoke the shape allows: gently more toward the middle, quickly none outside, so the smoke ends by itself before the walk does.
float body(float shape, float k) { return shape * (shape < 0.0 ? 4.6 : k); }
float jitterOf() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
const vec3 LEFT = vec3(-0.80, 0.38, -0.46);
const vec3 RIGHT = vec3(0.84, 0.10, 0.10);
vec3 roomAir(vec2 q) {
  vec3 c = hue(0.0) * 0.07;
  c += hue(0.50) * 0.10 * exp(-length(q - vec2(-1.5, -0.7)) * 1.5);
  return c + hue(0.92) * 0.08 * exp(-length(q - vec2(1.6, 0.0)) * 1.5);
}
vec3 filmic(vec3 c) { return 1.0 - exp(-c * 1.25); }
`;

const COLUMN = SMOKE_ROOM + `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667 * clamp(0.80 * uSize.y / uSize.x, 1.0, 1.35);
  vec3 ro = vec3(0.0, 0.0, -4.2), rd = normalize(vec3(q.x, -q.y, 1.75));
  vec3 back = roomAir(q);
  vec3 cool = hue(0.46) * 1.9 * uC, warm = hue(0.80) * 1.7 * uC, deep = hue(0.22) * 0.13;
  float punch = 1.0 + 0.45 * uBass;
  // Only the part of the ray that passes the round space the column can fill.
  float wide = pow(uA, 0.65), a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), room = 1.0 + 1.55 * wide;
  float h = b * b - a * (dot(ro.xz, ro.xz) - room * room);
  if (h <= 0.0) return filmic(back);
  h = sqrt(h);
  float jit = jitterOf(), step0 = 0.045 + 0.030 * wide;
  float d = (-b - h) / a + step0 * jit, end = (-b + h) / a;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 76; i++) {
    if (d > end || sum.a > 0.985) break;
    vec3 pos = ro + rd * d;
    float up = pos.y + 2.6;
    // The column leans and winds as it climbs, and opens out.
    vec2 lean = 0.10 * uB * max(up, 0.0) * vec2(sin(pos.y * 0.95 - t * 0.55), cos(pos.y * 0.80 - t * 0.47));
    vec2 xz = pos.xz - lean;
    float R = (0.46 + 0.20 * max(up, 0.0)) * wide * (1.0 + 0.14 * uBass);
    float shape = 1.0 - length(xz) / R;
    if (shape < -0.75) { d += max(step0, (length(xz) - R * 1.75) * 0.7); continue; }
    float an = pos.y * (0.35 + 0.40 * uB) - t * 0.22, s = sin(an), c = cos(an);
    vec3 w = vec3(c * xz.x - s * xz.y, pos.y * 0.72 - t * 0.62, s * xz.x + c * xz.y) * 1.15;
    w += (0.25 + 0.35 * uB) * (vec3(n3(w * 0.8 + 3.0), n3(w * 0.8 + 11.0), n3(w * 0.8 + 19.0)) - 0.5);
    float den = (billow(w * 1.9, 4) - 0.50) * 6.0 + body(shape, 1.7) - 0.10;
    if (den > 0.0) {
      vec3 l = vec3(c * LEFT.x - s * LEFT.z, LEFT.y * 0.72, s * LEFT.x + c * LEFT.z), r = vec3(c * RIGHT.x - s * RIGHT.z, RIGHT.y * 0.72, s * RIGHT.x + c * RIGHT.z);
      float inL = (billow((w + l * 0.26) * 1.9, 3) - 0.50) * 6.0 + (1.0 - length(xz + LEFT.xz * 0.24) / R) * 1.7;
      float inR = (billow((w + r * 0.26) * 1.9, 3) - 0.50) * 6.0 + (1.0 - length(xz + RIGHT.xz * 0.24) / R) * 1.7;
      vec3 lit = cool * exp(-max(inL + 0.25, 0.0) * 2.1) + warm * exp(-max(inR + 0.25, 0.0) * 2.1);
      vec3 col = deep + lit * punch * (0.35 + 0.65 * smoothstep(0.0, 1.0, den));
      float k = 1.0 - exp(-min(den, 1.6) * step0 * 7.0);
      k *= smoothstep(3.4, 1.7, pos.y);
      sum += vec4(col * k, k) * (1.0 - sum.a);
    }
    d += step0 * (den > 0.0 ? 0.72 : 1.0) * (0.85 + 0.3 * jit);
  }
  return filmic(sum.rgb + back * (1.0 - sum.a));
}`;

const BURST = SMOKE_ROOM + `
// The noise is always growing outward: two copies, half a turn apart, each fading out before it starts over from small.
float churn(vec3 p, float t, int octaves) {
  float a = fract(t * 0.13), b = fract(t * 0.13 + 0.5);
  float na = billow(p * mix(3.6, 1.7, a) + floor(t * 0.13) * 7.3, octaves), nb = billow(p * mix(3.6, 1.7, b) + floor(t * 0.13 + 0.5) * 5.1 + 13.0, octaves);
  return mix(nb, na, 1.0 - abs(2.0 * a - 1.0));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667 * clamp(0.80 * uSize.y / uSize.x, 1.0, 1.35);
  vec3 ro = vec3(0.0, 0.0, -4.2), rd = normalize(vec3(q.x, -q.y, 1.75));
  vec3 back = roomAir(q);
  vec3 cool = hue(0.45) * 1.7, warm = hue(0.62) * 0.55, deep = hue(0.25) * 0.10;
  vec3 hot = mix(hue(0.97), vec3(1.0), 0.15) * uC * (1.05 + 0.85 * uBass);
  float R = 1.72 * pow(uA, 0.45) * (1.0 + 0.10 * uBass), room = R * 1.75;
  float b = dot(ro, rd), h = b * b - dot(ro, ro) + room * room;
  back += hot * 0.05 * exp(-length(q) * 2.2);
  if (h <= 0.0) return filmic(back);
  h = sqrt(h);
  float jit = jitterOf(), step0 = room * 2.0 / 58.0;
  float d = -b - h + step0 * jit, end = -b + h, turn = t * 0.10;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 64; i++) {
    if (d > end || sum.a > 0.985) break;
    vec3 pos = ro + rd * d;
    float r = length(pos), shape = 1.0 - r / R;
    if (shape > -0.72) {
      float s = sin(turn), c = cos(turn);
      vec3 w = vec3(c * pos.x - s * pos.z, pos.y, s * pos.x + c * pos.z) / R;
      w += 0.16 * uB * (vec3(n3(w * 1.7 + 3.0 + t * 0.1), n3(w * 1.7 + 11.0 - t * 0.1), n3(w * 1.7 + 19.0)) - 0.5) * 2.0;
      float den = (churn(w, t, 4) - 0.50) * 8.5 + body(shape, 1.9) + 0.10;
      if (den > 0.0) {
        vec3 l = vec3(c * LEFT.x - s * LEFT.z, LEFT.y, s * LEFT.x + c * LEFT.z);
        float inL = (churn(w + l * 0.15, t, 3) - 0.50) * 8.5 + (1.0 - length(pos + LEFT * 0.28) / R) * 1.75 + 0.15;
        vec3 lit = cool * exp(-max(inL + 0.3, 0.0) * 1.9) + warm * exp(-max(den - 0.2, 0.0) * 1.4) * (0.5 + 0.5 * pos.x / max(r, 0.01));
        // The core shines out through the gaps.
        float core = exp(-pow(r / R * 2.3, 2.0)) * 3.4 + 0.30 * exp(-r / R * 2.6);
        vec3 col = deep + lit * (0.35 + 0.65 * smoothstep(0.0, 1.2, den)) + hot * core * exp(-max(den - 0.5, 0.0) * 0.80);
        float k = 1.0 - exp(-min(den, 1.6) * step0 * 7.0);
        sum += vec4(col * k, k) * (1.0 - sum.a);
      }
      d += step0 * (0.85 + 0.3 * jit);
    } else d += max(step0, (r - R * 1.72) * 0.8);
  }
  return filmic(sum.rgb + back * (1.0 - sum.a));
}`;

// ---------------------------------------------------------------- Crystals
// Quartz: six sides and a six-faced point, cut a little unevenly. A ray meets a stone by clipping it against the stone's flat faces, so
// the faces are exact, and light is followed as it bends in, bounces between the faces and leaves again.
const QUARTZ = `
vec3 hue(float k) { return getMappedColor(clamp(k, 0.0, 0.995)); }
struct Gem { vec3 o, x, y, z; float r, len, id; };
Gem gemAt(vec3 base, vec3 axis, float r, float len, float id) {
  Gem g;
  g.o = base; g.z = axis; g.r = r; g.len = len; g.id = id;
  vec3 up = abs(axis.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 x0 = normalize(cross(up, axis)), y0 = cross(axis, x0);
  float a = id * 17.0;
  g.x = x0 * cos(a) + y0 * sin(a);
  g.y = cross(axis, g.x);
  return g;
}
// Whether the ray passes near the stone at all, before the work of clipping it.
bool nearGem(Gem g, vec3 ro, vec3 rd) {
  vec3 c = g.o + g.z * g.len * 0.5 - ro;
  float t = dot(c, rd), R = g.len * 0.5 + g.r * 0.6;
  return dot(c, c) - t * t < R * R && t > -R;
}
void face(vec3 n, float w, vec3 a, vec3 d, inout float tN, inout float tF, inout vec3 nN, inout vec3 nF) {
  float e = dot(n, d);
  if (abs(e) < 1e-5) e = 1e-5;
  float t = (w - dot(n, a)) / e;
  if (e < 0.0) { if (t > tN) { tN = t; nN = n; } }
  else if (t < tF) { tF = t; nF = n; }
}
// Where the ray enters and leaves the stone, and the faces it does it through (pointing outward).
bool clipGem(Gem g, vec3 ro, vec3 rd, out float tN, out float tF, out vec3 nN, out vec3 nF) {
  vec3 p = ro - g.o, a = vec3(dot(p, g.x), dot(p, g.y), dot(p, g.z)), d = vec3(dot(rd, g.x), dot(rd, g.y), dot(rd, g.z));
  tN = -1e5; tF = 1e5; nN = vec3(0.0, 0.0, 1.0); nF = nN;
  for (int k = 0; k < 6; k++) {
    float an = float(k) * PI / 3.0, h = fract(sin(g.id * 91.7 + float(k) * 37.3) * 437.5);
    vec2 s = vec2(cos(an), sin(an));
    face(vec3(s, 0.0), g.r * (0.80 + 0.28 * h), a, d, tN, tF, nN, nF);
    face(vec3(s * 0.83, 0.558), 0.558 * g.len + g.r * 0.62 * (h - 0.35) * step(0.5, fract(float(k) * 0.5 + 0.25)), a, d, tN, tF, nN, nF);
  }
  face(vec3(0.0, 0.0, -1.0), 0.0, a, d, tN, tF, nN, nF);
  nN = g.x * nN.x + g.y * nN.y + g.z * nN.z;
  nF = g.x * nF.x + g.y * nF.y + g.z * nF.z;
  return tN < tF && tF > 0.0;
}
// The room the stones reflect and bend: a soft key light, tall strips and a glow along the horizon. Colors are set once per pixel.
vec3 gKey, gStrip, gHorizon, gDeep;
float gAhead = 0.0;
vec3 roomAt(vec3 d, float t) {
  float an = atan(d.z, d.x);
  float strips = pow(0.5 + 0.5 * sin(an * 4.0 + t * 0.15), 7.0) * smoothstep(-0.55, 0.25, d.y);
  vec3 c = gDeep + gHorizon * exp(-abs(d.y + 0.05) * 4.0) * 0.85;
  c += gStrip * strips * 1.7 + gKey * smoothstep(0.80, 0.93, dot(d, vec3(-0.485, 0.728, -0.485))) * 2.4;
  c += gStrip * 0.5 * smoothstep(0.70, 0.98, dot(d, vec3(0.62, -0.55, 0.56)));
  return c + gKey * gAhead * pow(max(d.z, 0.0), 24.0) * 2.0;
}
// The same, split into its colors the way a prism would.
vec3 roomSplit(vec3 d, vec3 across, float t) {
  vec3 o = across * 0.055 * uC;
  return vec3(roomAt(normalize(d + o), t).r, roomAt(d, t).g, roomAt(normalize(d - o), t).b);
}
void setRoom() {
  gKey = mix(hue(0.99), vec3(1.0), 0.55);
  gStrip = mix(hue(0.80), vec3(1.0), 0.12);
  gHorizon = hue(0.48);
  gDeep = hue(0.08) * 0.10;
}
vec3 stone(Gem g, vec3 ro, vec3 rd, float tN, vec3 n, float glow, float t) {
  vec3 pos = ro + rd * tN;
  float facing = max(-dot(rd, n), 0.0), fres = 0.05 + 0.95 * pow(1.0 - facing, 5.0);
  vec3 body = hue(0.25 + 0.72 * fract(g.id * 0.618));
  vec3 col = roomAt(reflect(rd, n), t) * fres * 1.2;
  vec3 r = refract(rd, n, 0.66);
  float keep = 1.0 - fres, path = 0.0;
  vec3 seen = vec3(0.0);
  for (int b = 0; b < 3; b++) {
    float a, z; vec3 nA, nZ;
    clipGem(g, pos - r * 0.0005, r, a, z, nA, nZ);
    z = clamp(z, 0.0, 4.0);
    pos += r * z;
    path += z;
    vec3 outward = refract(r, -nZ, 1.52);
    // The milky light inside: stronger toward the root, where the stones meet.
    float root = clamp(dot(pos - g.o, g.z) / g.len, 0.0, 1.0);
    seen += keep * body * glow * (0.06 + 0.50 * pow(1.0 - root, 2.0)) * min(z / g.r, 2.0);
    if (dot(outward, outward) > 0.0) {
      seen += keep * roomSplit(outward, nZ, t) * mix(vec3(1.0), body * 1.5, 1.0 - exp(-path * 1.1)) * 0.80;
      keep *= 0.22;
    } else keep *= 0.86;
    r = reflect(r, nZ);
  }
  return col + seen;
}
`;

const CLUSTER = QUARTZ + `
vec3 view(vec2 q, float t) {
  float an = t * 0.16, tilt = 0.30 + 0.10 * sin(t * 0.11), s = sin(an), c = cos(an), st = sin(tilt), ct = cos(tilt);
  float away = 3.35;
  vec3 ro = vec3(0.0, 0.0, -away), rd = normalize(vec3(q.x, -q.y, 1.75));
  // The camera circles the stones; the room turns with it, so the lights sweep over the faces.
  ro = vec3(ro.x, ct * ro.y - st * ro.z, st * ro.y + ct * ro.z); rd = vec3(rd.x, ct * rd.y - st * rd.z, st * rd.y + ct * rd.z);
  ro = vec3(c * ro.x - s * ro.z, ro.y, s * ro.x + c * ro.z); rd = vec3(c * rd.x - s * rd.z, rd.y, s * rd.x + c * rd.z);
  float best = 1e5; vec3 bestN = vec3(0.0); Gem hit; bool any = false;
  int count = int(floor(16.0 * uA + 0.5));
  for (int i = 0; i < 32; i++) {
    if (i >= count) break;
    float fi = float(i), id = fi + 1.0;
    vec2 h = hash22(vec2(id, 3.0 + uSeed));
    // Spread evenly over a ball, the longest reaching up.
    float y = 1.0 - 2.0 * (fi + 0.5) / float(count), ph = fi * 2.39996 + h.x * 0.7;
    float ring = sqrt(max(1.0 - y * y, 0.0));
    vec3 axis = normalize(vec3(cos(ph) * ring, y * 1.05 + 0.12, sin(ph) * ring) + 0.18 * (vec3(h, fract(h.x * 7.0)) - 0.5));
    float len = (0.95 + 0.80 * h.y + 0.35 * max(axis.y, 0.0)) * (0.45 + 0.55 * uB) * (1.0 + 0.10 * uBass * h.x);
    Gem g = gemAt(-axis * 0.10, axis, 0.16 + 0.17 * h.x * h.x, len, id);
    if (!nearGem(g, ro, rd)) continue;
    float a, z; vec3 nA, nZ;
    if (clipGem(g, ro, rd, a, z, nA, nZ) && a > 0.0 && a < best) { best = a; bestN = nA; hit = g; any = true; }
  }
  float r = length(q);
  vec3 back = hue(0.0) * 0.06 + hue(0.42) * 0.30 * exp(-r * r * 1.5) + hue(0.75) * 0.10 * uBass * exp(-r * r * 4.0);
  if (!any) return back;
  return stone(hit, ro, rd, best, bestN, 0.75 + 0.9 * uBass, t);
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667 * clamp(0.80 * uSize.y / uSize.x, 1.0, 1.7);
  setRoom();
  // Two samples a pixel, or the straight edges look like stairs.
  vec2 e = vec2(0.5, 0.18) / uSize.y;
  vec3 c = 0.5 * (min(view(q + e, t), 2.5) + min(view(q - e, t), 2.5));
  return 1.0 - exp(-c * 1.35);
}`;

const CAVE = QUARTZ + `
const float WALL = 1.9;
const float GAP = 0.8;
vec3 view(vec2 q, float t) {
  float go = t * 0.55;
  vec3 ro = vec3(0.22 * sin(t * 0.21), 0.18 * cos(t * 0.17), 0.0);
  vec3 rd = normalize(vec3(q.x + 0.10 * sin(t * 0.13), -q.y + 0.08 * cos(t * 0.11), 1.05));
  float roll = 0.25 * sin(t * 0.07), s = sin(roll), c = cos(roll);
  rd.xy = vec2(c * rd.x - s * rd.y, s * rd.x + c * rd.y);
  // The wall, a round tunnel of dark rock.
  float a = dot(rd.xy, rd.xy), b = dot(ro.xy, rd.xy);
  float wall = (-b + sqrt(max(b * b - a * (dot(ro.xy, ro.xy) - WALL * WALL), 0.0))) / max(a, 1e-4);
  float best = min(wall, 60.0); vec3 bestN = vec3(0.0); Gem hit; bool any = false;
  float first = floor(go / GAP);
  float per = floor(13.0 * uA + 0.5);
  for (int i = 0; i < 15; i++) {
    float ring = first + float(i), z = (ring + 0.5) * GAP - go;
    // Every stone of this ring starts at the wall here and leans at most a gap or so along it.
    if (z - 1.4 > best * rd.z) break;
    vec2 at = ro.xy + rd.xy * min(max(z, 0.0) / rd.z, best);
    float turn = hash21(vec2(ring, 5.0 + uSeed)) * TAU;
    float k0 = floor((atan(at.y, at.x) - turn) / TAU * per + 0.5);
    for (int j = -1; j <= 1; j++) {
      float k = mod(k0 + float(j), per);
      vec2 h = hash22(vec2(k + 1.0, ring * 1.37 + uSeed)), h2 = hash22(vec2(ring + 9.0, k * 2.11));
      float an = turn + (k + (h.x - 0.5) * 0.5) / per * TAU;
      vec3 out3 = vec3(cos(an), sin(an), 0.0), side = vec3(-out3.y, out3.x, 0.0);
      vec3 axis = normalize(-out3 + side * (h.y - 0.5) * 1.1 + vec3(0.0, 0.0, (h2.x - 0.5) * 1.5));
      float len = (0.55 + 0.85 * h2.y * h2.y + 0.15 * h.x) * (1.0 + 0.08 * uBass);
      Gem g = gemAt(out3 * (WALL + 0.12) + vec3(0.0, 0.0, z), axis, (0.11 + 0.17 * h.x) , len, k + ring * 3.0);
      if (!nearGem(g, ro, rd)) continue;
      float n, f; vec3 nA, nZ;
      if (clipGem(g, ro, rd, n, f, nA, nZ) && n > 0.02 && n < best) { best = n; bestN = nA; hit = g; any = true; }
    }
  }
  // Light at the far end, and the haze it fills the tunnel with.
  float ahead = max(rd.z, 0.0);
  vec3 far3 = mix(hue(0.72), vec3(1.0), 0.10) * (0.9 + 0.6 * uBass) * (0.25 + 1.6 * pow(ahead, 14.0));
  vec3 col;
  if (any) {
    hit.id = mod(hit.id, 53.0);
    col = stone(hit, ro, rd, best, bestN, uB * (0.85 + 0.9 * uBass), t);
    // The faces of a stone that has just come up to the camera fade instead of popping.
    col *= smoothstep(0.02, 0.5, best);
  } else {
    vec3 pos = ro + rd * best; pos.z += go;
    float an = atan(pos.y, pos.x);
    vec2 w = vec2(an * 2.4, pos.z * 1.3);
    float rock = fbm3(vec2(sin(an) * 2.0 + pos.z * 1.1, cos(an) * 2.0 - pos.z * 0.6) * 1.6);
    float vein = pow(1.0 - abs(2.0 * vnoise(vec2(sin(an) * 3.0 + pos.z, cos(an) * 3.0)) - 1.0), 6.0);
    vec2 cell = floor(w * 14.0);
    float grit = step(0.93, hash21(cell)) * smoothstep(0.32, 0.05, length(fract(w * 14.0) - 0.5)) * (0.5 + 0.5 * sin(t * 2.0 + hash21(cell + 3.0) * TAU));
    col = hue(0.10) * 0.10 + hue(0.38) * 0.55 * rock * rock + hue(0.65) * uB * (0.20 + 0.25 * uMids) * vein + hue(0.9) * grit * 0.35 * smoothstep(9.0, 2.0, best);
  }
  return mix(far3, col, exp(-best * best * 0.017));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667;
  setRoom();
  gAhead = 1.0;
  vec2 e = vec2(0.5, 0.18) / uSize.y;
  vec3 c = 0.5 * (min(view(q + e, t), 2.5) + min(view(q - e, t), 2.5));
  return 1.0 - exp(-c * 1.35);
}`;

export const MATTER_BODIES = { smokecolumn: COLUMN, smokeburst: BURST, crystalcluster: CLUSTER, crystalcave: CAVE };
