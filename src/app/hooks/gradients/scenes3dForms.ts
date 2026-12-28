// More 3D scenes: Liquid Metal (Blobs, Sea) and Fractals (Bulb, Halls). See scenes3d.ts for how a scene plugs in.

const COMMON = `
vec3 hue(float k) { return getMappedColor(clamp(k, 0.0, 0.995)); }
vec3 filmic(vec3 c) { return 1.0 - exp(-c * 1.3); }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
`;

// ---------------------------------------------------------------- Liquid metal
// Metal has almost no color of its own: all of it is the studio around it. The palette colors the studio's lights.
export const STUDIO = COMMON + `
vec3 gKey, gStrip, gRim, gMid, gLow;
void setStudio() {
  gKey = mix(hue(0.99), vec3(1.0), 0.45) * 2.3;
  gStrip = mix(hue(0.78), vec3(1.0), 0.10) * 1.7;
  gRim = hue(0.58) * 1.7;
  gMid = hue(0.36) * 0.85;
  gLow = hue(0.18) * 0.16;
}
float panel(vec2 q, vec2 half2, float soft) {
  vec2 e = smoothstep(half2 + soft, half2 - soft, abs(q));
  return e.x * e.y;
}
vec3 studio(vec3 d) {
  vec3 c = mix(gLow, gMid, smoothstep(-0.15, 0.75, d.y));
  // A dark line just under a bright horizon is what makes chrome look like chrome.
  c += gRim * exp(-abs(d.y - 0.06) * 9.0) * smoothstep(-0.03, 0.05, d.y);
  // A large soft light above, a tall one on either side, and a faint one from below.
  if (d.y > 0.05) c += gKey * panel(d.xz / d.y - vec2(-0.55, -0.30), vec2(0.62, 0.36), 0.10);
  if (d.x > 0.05) c += gStrip * panel(d.zy / d.x - vec2(-0.35, 0.28), vec2(0.13, 0.95), 0.06);
  if (d.x < -0.05) c += gStrip * 0.7 * panel(d.zy / -d.x - vec2(0.45, 0.10), vec2(0.20, 0.80), 0.08);
  if (d.y < -0.2) c += gRim * 0.45 * exp(-dot(d.xz / d.y, d.xz / d.y) * 0.6);
  return c;
}
`;

const BLOBS = STUDIO + `
vec4 gBall[8];
float gMerge, gRipple, gT;
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float map(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 8; i++) d = smin(d, length(p - gBall[i].xyz) - gBall[i].w, gMerge);
  // Slow ripples running over the skin.
  vec3 w = p * 3.4;
  return d + gRipple * sin(w.x + gT * 1.1 + 1.6 * sin(w.y * 0.7)) * sin(w.y - gT * 0.9) * sin(w.z + gT * 0.7 + 1.2 * sin(w.x * 0.6));
}
vec3 normalAt(vec3 p, float e) {
  vec2 k = vec2(1.0, -1.0);
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}
vec3 metal(vec3 p, vec3 rd, float px) {
  vec3 n = normalAt(p, max(px, 0.002));
  float facing = clamp(-dot(rd, n), 0.0, 1.0);
  vec3 r = reflect(rd, n), tint = mix(vec3(1.0), hue(0.62), 0.10 * (1.0 - facing));
  // One blob seen in another.
  float t = 0.06, d = 1.0; bool hit = false;
  for (int i = 0; i < 22; i++) { d = map(p + r * t); if (d < 0.004) { hit = true; break; } t += d; if (t > 3.5) break; }
  vec3 seen;
  if (hit) { vec3 p2 = p + r * t, n2 = normalAt(p2, 0.006); seen = studio(reflect(r, n2)) * 0.72; }
  else seen = studio(r);
  return seen * tint * (0.80 + 0.20 * pow(1.0 - facing, 4.0));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667 * clamp(1.05 * uSize.y / uSize.x, 1.0, 2.1);
  setStudio();
  gT = t; gMerge = 0.10 + 0.55 * uC; gRipple = 0.030 * uB * (1.0 + 0.8 * uMids);
  float swell = 1.0 + 0.14 * uBass, far = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i); vec2 h = hash22(vec2(fi + 1.0, 4.0 + uSeed));
    float a = t * (0.16 + 0.16 * h.x) + fi * 2.4, b = t * (0.13 + 0.13 * h.y) + fi * 1.7;
    float away = i == 0 ? 0.10 : 0.62 + 0.48 * h.y;
    vec3 c = vec3(cos(a) * 1.30, sin(b) * 0.82, sin(a) * 0.85) * away * swell;
    float r = (i == 0 ? 0.62 : 0.20 + 0.26 * h.x) * uA * swell;
    gBall[i] = vec4(c, r);
    far = max(far, length(c) + r);
  }
  far += 0.16 + gRipple;
  vec3 ro = vec3(0.0, 0.0, -3.7), rd = normalize(vec3(q.x, -q.y, 1.95));
  float r2 = dot(q, q);
  vec3 back = hue(0.0) * 0.05 + hue(0.40) * 0.34 * exp(-r2 * 0.9) + hue(0.60) * 0.10 * uBass * exp(-r2 * 3.0);
  float b = dot(ro, rd), h = b * b - dot(ro, ro) + far * far;
  if (h <= 0.0) return filmic(back);
  h = sqrt(h);
  float d = max(-b - h, 0.0), end = -b + h, px = 1.0 / (uSize.y * 0.95), near = 9.0, nearAt = d;
  float cover = 0.0;
  for (int i = 0; i < 60; i++) {
    float s = map(ro + rd * d), wide = s / (px * d);
    if (wide < near) { near = wide; nearAt = d; }
    if (wide < 0.35) { cover = 1.0; nearAt = d; break; }
    d += s * 0.88;
    if (d > end) break;
  }
  // A ray that only just misses still gets part of the metal, which smooths the outline.
  if (cover < 1.0) cover = clamp(1.35 - near, 0.0, 1.0);
  if (cover <= 0.0) return filmic(back);
  return filmic(mix(back, min(metal(ro + rd * nearAt, rd, px * nearAt), 3.0), cover));
}`;

const SEA = STUDIO + `
float gSwell, gRipple, gT;
// Rolling, rounded waves that bend each other, with finer ones on top. "fine" drops the small ones far away, where they would flicker.
float sea(vec2 p, float fine) {
  float t = gT;
  vec2 w = p + 0.55 * vec2(sin(p.y * 0.55 + t * 0.31), cos(p.x * 0.48 - t * 0.27));
  float h = 0.42 * sin(w.x * 0.62 + w.y * 0.34 + t * 0.52) + 0.30 * sin(w.y * 0.95 - w.x * 0.28 - t * 0.66);
  h += 0.16 * sin(w.x * 1.55 - w.y * 1.20 + t * 0.83 + 1.8 * h);
  float f = 0.075 * sin(w.x * 2.9 + w.y * 2.3 - t * 1.25 + 2.6 * h) + 0.045 * sin(w.y * 4.6 - w.x * 3.1 + t * 1.6 + 3.1 * h);
  return h * gSwell + f * gRipple * fine;
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667;
  setStudio();
  gT = t; gSwell = 0.50 * uA * (1.0 + 0.30 * uBass); gRipple = uB * (1.0 + 0.7 * uMids);
  float go = t * 0.42;
  vec3 ro = vec3(0.4 * sin(t * 0.07), 1.72, go), rd = normalize(vec3(q.x, -q.y - 0.20, 1.25));
  ro.y += 0.55 * max(gSwell - 0.5, 0.0);
  float px = 1.0 / (uSize.y * 0.62);
  // The sky: a low light behind a glow along the horizon.
  vec3 sunDir = normalize(vec3(0.0, 0.16, 1.0));
  float sun = max(dot(rd, sunDir), 0.0);
  vec3 sky = mix(gRim * 0.55 * uC, hue(0.05) * 0.10, smoothstep(0.0, 0.55, rd.y));
  sky += gKey * uC * (smoothstep(0.9930, 0.9948, sun) * 0.9 + 0.22 * pow(sun, 40.0)) + gStrip * 0.16 * uC * pow(sun, 6.0);
  float top = 0.90 * gSwell + 0.13 * gRipple;
  if (rd.y > -0.004) return filmic(sky);
  float d = max((ro.y - top) / -rd.y, 0.0), last = d, s = 1.0;
  float end = min((ro.y + top) / -rd.y, 60.0);
  bool hit = false;
  for (int i = 0; i < 64; i++) {
    vec3 pos = ro + rd * d;
    s = pos.y - sea(pos.xz, smoothstep(26.0, 7.0, d));
    if (s < 0.0012 * d) { hit = true; break; }
    last = d;
    d += max(s * 0.62, 0.004 * d);
    if (d > end) break;
  }
  if (d > 58.0) return filmic(sky);
  if (s < 0.0) d = mix(last, d, 0.5);
  vec3 pos = ro + rd * d;
  float fine = smoothstep(26.0, 7.0, d), e = max(px * d * 1.2, 0.006), h0 = sea(pos.xz, fine);
  vec3 n = normalize(vec3(h0 - sea(pos.xz + vec2(e, 0.0), fine), e, h0 - sea(pos.xz + vec2(0.0, e), fine)));
  vec3 r = reflect(rd, n);
  if (r.y < 0.0) r.y = -r.y * 0.35;
  r = normalize(r);
  float facing = clamp(-dot(rd, n), 0.0, 1.0);
  float glint = max(dot(r, sunDir), 0.0);
  vec3 col = studio(normalize(vec3(r.x, r.y, r.z * 0.8))) * (0.55 + 0.45 * smoothstep(-0.8, 0.5, h0 / max(gSwell, 0.1)));
  col += gKey * uC * (0.9 * smoothstep(0.984, 0.996, glint) + 0.30 * pow(glint, 24.0));
  col = min(col, vec3(3.0)) * (0.82 + 0.18 * pow(1.0 - facing, 4.0));
  vec3 haze = gRim * 0.55 * uC + gKey * 0.20 * uC * pow(max(dot(normalize(vec3(rd.x, 0.0, rd.z)), vec3(0.0, 0.0, 1.0)), 0.0), 30.0);
  return filmic(mix(haze, col, exp(-d * d * 0.0022)));
}`;

// ---------------------------------------------------------------- Fractals
const BULB = COMMON + `
// A solid built by folding space onto itself: the distance to it, and how near the folds came to the middle (x), to a plane (y), for color.
vec2 gTrap;
float gPower;
float bulb(vec3 p) {
  vec3 z = p; float dr = 1.0, r = length(z);
  gTrap = vec2(1.0, 1.0);
  for (int i = 0; i < 6; i++) {
    if (r > 1.6) break;
    float th = acos(clamp(z.z / max(r, 1e-5), -1.0, 1.0)) * gPower, ph = atan(z.y, z.x) * gPower;
    float rp = pow(max(r, 1e-5), gPower - 1.0);
    dr = rp * gPower * dr + 1.0;
    z = rp * r * vec3(sin(th) * cos(ph), sin(ph) * sin(th), cos(th)) + p;
    r = length(z);
    gTrap = min(gTrap, vec2(r, abs(z.x) + 0.3 * abs(z.y)));
  }
  return 0.5 * log(max(r, 1e-5)) * r / dr;
}
vec3 gCutN; float gCutW;
float map(vec3 p) { float d = bulb(p); return uC > 0.01 ? max(d, dot(p, gCutN) - gCutW) : d; }
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667 * clamp(0.80 * uSize.y / uSize.x, 1.0, 1.7);
  gPower = 2.0 + 6.0 * uA + 0.45 * sin(t * 0.23) + 0.35 * uBass;
  vec3 ro = vec3(0.0, 0.0, -2.75), rd = normalize(vec3(q.x, -q.y, 1.75));
  mat2 tip = rot(0.55 + 0.25 * sin(t * 0.09)), turn = rot(t * 0.14);
  ro.yz = tip * ro.yz; rd.yz = tip * rd.yz; ro.xz = turn * ro.xz; rd.xz = turn * rd.xz;
  // The cut always faces the camera, so the slider opens the shape toward the viewer.
  gCutN = normalize(ro); gCutW = 1.22 * (1.0 - uC);
  float r2 = dot(q, q);
  vec3 back = hue(0.0) * 0.06 + hue(0.30) * 0.16 * exp(-r2 * 1.2);
  vec3 rim = hue(0.72) * uB;
  float b = dot(ro, rd), h = b * b - dot(ro, ro) + 1.5625;
  if (h <= 0.0) return filmic(back + rim * 0.16 * exp(-max(sqrt(r2) - 0.65, 0.0) * 5.0));
  h = sqrt(h);
  float d = -b - h, end = -b + h, px = 1.0 / (uSize.y * 0.875), near = 9.0, nearAt = d, cover = 0.0, used = 0.0;
  for (int i = 0; i < 72; i++) {
    float s = map(ro + rd * d), wide = s / (px * d);
    if (wide < near) { near = wide; nearAt = d; }
    if (wide < 0.5) { cover = 1.0; nearAt = d; break; }
    d += s; used += 1.0;
    if (d > end) break;
  }
  float halo = used / 72.0;
  vec3 far3 = back + rim * (0.16 * exp(-max(sqrt(r2) - 0.65, 0.0) * 5.0) + 0.9 * halo * halo);
  if (cover < 1.0) cover = clamp(1.5 - near, 0.0, 1.0);
  if (cover <= 0.0) return filmic(far3);
  vec3 pos = ro + rd * nearAt;
  float e = max(px * nearAt * 0.8, 0.0006); vec2 k = vec2(1.0, -1.0);
  vec3 n = normalize(k.xyy * map(pos + k.xyy * e) + k.yyx * map(pos + k.yyx * e) + k.yxy * map(pos + k.yxy * e) + k.xxx * map(pos + k.xxx * e));
  // Crevices are dark: the nearer other surfaces are along the normal, the less light gets in.
  float open3 = clamp(map(pos + n * 0.05) / 0.05, 0.0, 1.0) * 0.6 + clamp(map(pos + n * 0.18) / 0.18, 0.0, 1.0) * 0.4;
  map(pos);
  vec2 trap = gTrap;
  vec3 key = normalize(vec3(-0.6, 0.75, -0.55)), fill = normalize(vec3(0.8, -0.1, -0.35));
  key.yz = tip * key.yz; key.xz = turn * key.xz; fill.yz = tip * fill.yz; fill.xz = turn * fill.xz;
  float shadow = 1.0, st = 0.03;
  for (int i = 0; i < 14; i++) { float s = map(pos + key * st); shadow = min(shadow, 9.0 * s / st); st += clamp(s, 0.02, 0.14); if (shadow < 0.02 || st > 1.2) break; }
  shadow = clamp(shadow, 0.0, 1.0);
  // On the skin the color runs from the valleys to the tips; where the shape is cut open, out from the middle.
  float skinAt = 0.60 * smoothstep(0.62, 1.16, length(pos)) + 0.40 * smoothstep(0.0, 0.45, trap.y);
  vec3 skin = hue(0.24 + 0.74 * mix(smoothstep(0.0, 0.75, trap.x), skinAt, smoothstep(0.55, 0.80, trap.x)));
  vec3 col = skin * (1.75 * max(dot(n, key), 0.0) * shadow + 0.30 * open3 + 0.10);
  col = mix(col, col * hue(0.92) * 1.6, 0.6 * smoothstep(0.10, 0.0, trap.y));
  col += hue(0.35) * 0.9 * max(dot(n, fill), 0.0) * open3;
  col += mix(hue(0.98), vec3(1.0), 0.5) * pow(max(dot(reflect(rd, n), key), 0.0), 28.0) * 0.55 * shadow;
  col *= 0.25 + 0.75 * open3;
  // Light from deep inside the folds.
  col += rim * (0.9 + 1.4 * uBass) * pow(1.0 - open3, 2.5) * smoothstep(0.75, 0.25, trap.x);
  col += rim * 0.35 * pow(1.0 - max(-dot(rd, n), 0.0), 3.0);
  return filmic(mix(far3, col, cover));
}`;

const HALLS = COMMON + `
float gTrap, gOpen;
mat2 gTwist;
// Blocks with square holes cut through them, holes within holes, each size turned a little against the last.
float map(vec3 p) {
  vec3 z = mod(p, 2.0) - 1.0;
  float d = -1.0, s = 1.0;
  gTrap = 1.0;
  for (int i = 0; i < 4; i++) {
    vec3 a = mod(z * s, 2.0) - 1.0;
    s *= 3.0;
    vec3 r = abs(1.0 - 3.0 * abs(a));
    float c = (min(max(r.x, r.y), min(max(r.y, r.z), max(r.z, r.x))) - 1.0) / s;
    if (c > d) { d = c; gTrap = min(gTrap, 0.25 * float(i) + 0.25 * fract(abs(a.x * a.y + a.z) * 1.5)); }
    z.xy = gTwist * z.xy;
  }
  // The way through is always clear.
  return max(d, gOpen - length(p.xy - 1.0));
}
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667;
  gTwist = rot(0.13 * (uB - 0.4) + 0.03 * sin(t * 0.11) * uB);
  gOpen = 0.20 + 0.16 * uA;
  float go = t * 0.30;
  vec3 ro = vec3(1.0 + 0.07 * sin(t * 0.23), 1.0 + 0.06 * cos(t * 0.19), go);
  vec3 rd = normalize(vec3(q.x + 0.14 * sin(t * 0.12), -q.y + 0.10 * cos(t * 0.10), 1.05));
  rd.xy = rot(0.30 * sin(t * 0.08) + t * 0.03) * rd.xy;
  float px = 1.0 / (uSize.y * 0.525), d = 0.02, used = 0.0;
  bool hit = false;
  for (int i = 0; i < 96; i++) {
    float s = map(ro + rd * d);
    if (s < px * d * 0.6) { hit = true; break; }
    d += s * 0.80; used += 1.0;
    if (d > 9.0) break;
  }
  float ahead = max(rd.z, 0.0), beat = 1.0 + 0.8 * uBass;
  vec3 far3 = mix(hue(0.88), vec3(1.0), 0.12) * (0.10 + 1.7 * pow(ahead, 16.0)) * uC * beat;
  vec3 col = far3;
  if (hit) {
    vec3 pos = ro + rd * d;
    float e = max(px * d * 0.8, 0.0008); vec2 k = vec2(1.0, -1.0);
    vec3 n = normalize(k.xyy * map(pos + k.xyy * e) + k.yyx * map(pos + k.yyx * e) + k.yxy * map(pos + k.yxy * e) + k.xxx * map(pos + k.xxx * e));
    float open3 = clamp(map(pos + n * 0.03) / 0.03, 0.0, 1.0) * 0.5 + clamp(map(pos + n * 0.12) / 0.12, 0.0, 1.0) * 0.5;
    map(pos);
    float trap = gTrap;
    vec3 stone = hue(0.22 + 0.50 * (0.5 + 0.5 * sin(pos.z * 1.5 + 2.0 * atan(pos.y - 1.0, pos.x - 1.0))) + 0.26 * smoothstep(0.0, 0.75, trap));
    // A lamp carried by the camera, the light at the far end, and lamps that travel along the hall ahead.
    vec3 lampAt = vec3(1.0, 1.0, (floor(pos.z / 2.0) + 0.5) * 2.0), toLamp = lampAt - pos;
    float ld = length(toLamp), lamp = 0.13 / (0.05 + ld * ld) * max(dot(n, toLamp / ld), 0.0);
    col = stone * (0.50 * max(-dot(n, rd), 0.0) / (0.6 + d * d * 0.7) + 0.05) * open3;
    col += stone * mix(hue(0.65), vec3(1.0), 0.15) * lamp * 1.5 * open3 * beat;
    col += stone * hue(0.88) * max(-n.z, 0.0) * 0.25 * open3;
    // Thin seams glow in the deepest corners.
    col += hue(0.93) * uC * beat * 1.5 * pow(1.0 - open3, 2.2) * smoothstep(5.5, 0.5, d);
  }
  float fog = exp(-d * d * 0.055);
  col = mix(far3, col, fog);
  col += hue(0.70) * 0.10 * uC * (used / 96.0);
  return filmic(col);
}`;

export const FORM_BODIES = { metalblobs: BLOBS, metalsea: SEA, fractalbulb: BULB, fractalhalls: HALLS };
