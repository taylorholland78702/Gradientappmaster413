// The 3D scenes: Lasers (Fans, Sheets) and Clouds (Sunrise, Storm). Each is a `shade()` body for drawStyleFieldGL.ts, so it gets the
// same clock, palette, drag-to-move center, Scale and Swirl as every other styled gradient. y points up in here.

// ---------------------------------------------------------------- Lasers
// An open-air stage at night: ten projectors in mirrored pairs, a ring of lights behind them that shows the spectrum, and a crowd.
// All the beams of one projector lie in a plane, so a pixel only has to look at the three beams nearest to where it meets that plane.
const STAGE = `
const vec3 EYE = vec3(0.0, 1.9, 0.0);
const float BACK = 15.0;
// A tall picture sees a wider angle, so the whole stage still fits across it.
vec3 rayDir(vec2 q) { q *= clamp(0.95 * uSize.y / uSize.x, 1.0, 1.7); return normalize(vec3(q.x, -q.y + 0.10, 1.45)); }
// A laser is as bright as it gets whatever the palette's own brightness, so only the hue and saturation are the palette's.
vec3 laserColor(float k) {
  vec3 c = getMappedColor(clamp(0.28 + 0.71 * k, 0.0, 0.995));
  float m = max(c.r, max(c.g, c.b));
  c = m < 0.02 ? vec3(1.0) : c / m;
  return mix(vec3(luma(c)), c, 1.25);
}
// Where a projector points in each of the six patterns: yaw, pitch and the roll of its fan. s runs -1 to 1 across the stage.
vec3 aimOf(int k, float s, float i, float t) {
  float side = s < 0.0 ? -1.0 : 1.0;
  if (k <= 1) return vec3(s * 0.45, 0.24 + 0.16 * sin(t * 0.5), 0.0);
  if (k == 2) return vec3(-s * 0.75 + 0.18 * sin(t * 0.35 + i), 0.26, side * (0.55 + 0.15 * sin(t * 0.4)));
  if (k == 3) return vec3(s * 0.25, 0.27 + 0.24 * sin(t * 1.1 + i * 0.95), 0.0);
  if (k == 4) return vec3(s * 1.05 + 0.16 * sin(t * 0.45 + i), 0.42, 1.5708);
  if (k == 5) return vec3(s * 0.35, 0.30, side * mod(t * 0.5 + i * 0.3, PI));
  return vec3(s * 1.35, 0.55 - 0.42 * abs(s) + 0.05 * sin(t * 0.8), -s * 1.1);
}
struct Fan { vec3 o; vec3 c; vec3 u; vec3 n; };
Fan fanOf(float i, float count, float pattern, float t) {
  float s = count < 2.0 ? 0.0 : (i / (count - 1.0)) * 2.0 - 1.0;
  float pf = clamp(pattern, 1.0, 6.0);
  int k = int(floor(pf));
  vec3 a = mix(aimOf(k, s, i, t), aimOf(min(k + 1, 6), s, i, t), smoothstep(0.0, 1.0, fract(pf)));
  Fan f;
  // The outer pairs stand on the stage, the inner ones hang from the ring.
  f.o = vec3(s * 7.5, 0.5 + 4.6 * smoothstep(0.75, 0.0, abs(s)), BACK - 1.0);
  f.c = vec3(sin(a.x) * cos(a.y), sin(a.y), -cos(a.x) * cos(a.y));
  vec3 r0 = normalize(cross(vec3(0.0, 1.0, 0.0), f.c));
  f.u = r0 * cos(a.z) + cross(f.c, r0) * sin(a.z);
  f.n = cross(f.c, f.u);
  return f;
}
// Drifting smoke in the air, thicker low down.
float hazeAt(vec3 p, float t) {
  float n = vnoise(p.xz * 0.45 + vec2(t * 0.10, p.y * 0.7 - t * 0.05)) * 0.65 + vnoise(p.xy * 1.1 + vec2(-t * 0.16, p.z * 0.6)) * 0.35;
  return smoothstep(0.12, 0.85, n);
}
// The ring behind the stage: three rows of lamps, each lamp one band of the spectrum.
vec3 ringLights(vec3 rd, float t) {
  vec3 hit = EYE + rd * ((BACK - EYE.z) / rd.z);
  vec2 q = hit.xy - vec2(0.0, 1.2);
  float r = length(q);
  float a = abs(atan(q.x, q.y)) / PI;
  vec3 col = vec3(0.0);
  for (int j = 0; j < 3; j++) {
    float R = 4.3 + float(j) * 0.62;
    float lamps = 34.0 + float(j) * 6.0;
    float id = floor(a * lamps);
    float along = abs(fract(a * lamps) - 0.5);
    float level = uSpec[int(clamp(id / lamps * 26.0, 0.0, 31.0))];
    float lit = smoothstep(float(j) * 0.28, float(j) * 0.28 + 0.35, level + 0.18);
    float lamp = smoothstep(0.17, 0.12, abs(r - R)) * smoothstep(0.40, 0.33, along);
    vec3 c = laserColor(fract(a * 0.9 + float(j) * 0.12));
    col += c * (lamp * (0.10 + 0.95 * lit) + 0.10 * lit * exp(-abs(r - R) * 2.2));
  }
  return col * step(0.0, hit.y);
}
// One row of people: heads and shoulders, some with an arm up. y is measured up from the row's floor, in head widths.
float crowdRow(vec2 q, float w, float seed, float t) {
  float cover = 0.0;
  float id0 = floor(q.x / w);
  for (int j = -1; j <= 1; j++) {
    float id = id0 + float(j);
    vec2 h = hash22(vec2(id, seed));
    float bob = (0.10 + 0.22 * uBass) * abs(sin(t * 2.1 + h.x * 2.0));
    vec2 p = vec2(q.x / w - id - 0.5 - (h.x - 0.5) * 0.35, q.y / w - 0.45 * h.y - bob);
    float d = length(p * vec2(1.12, 0.92) - vec2(0.0, 0.62)) - 0.27;
    // Neck, then shoulders that slope into the next person's.
    d = min(d, max(abs(p.x) - 0.10, abs(p.y - 0.33) - 0.15));
    d = min(d, (length((p - vec2(0.0, -0.42)) * vec2(0.92, 1.0)) - 0.64) * 0.9);
    d = min(d, p.y + 0.32);
    if (hash21(vec2(id, seed + 7.0)) > 0.62) {
      float side = h.x > 0.5 ? 1.0 : -1.0;
      vec2 s0 = vec2(side * 0.42, 0.0), s1 = vec2(side * (0.52 + 0.16 * sin(t * 1.7 + h.y * 6.0)), 1.25 + 0.35 * h.y);
      vec2 e = s1 - s0;
      float k = clamp(dot(p - s0, e) / dot(e, e), 0.0, 1.0);
      d = min(d, length(p - s0 - e * k) - mix(0.12, 0.085, k) - 0.05 * smoothstep(0.9, 1.0, k));
    }
    cover = max(cover, smoothstep(0.03, -0.03, d));
  }
  return cover;
}
// Puts the crowd in front of the lit air, its edges caught by the light behind.
vec3 withCrowd(vec3 col, vec2 q, float t) {
  float y = -q.y;
  vec3 glow = laserColor(0.5) * (0.055 + 0.05 * uBass);
  float far = crowdRow(vec2(q.x, y + 0.71), 0.085, 3.0, t);
  col = mix(col, glow * 0.75 + col * 0.05, far);
  float mid = crowdRow(vec2(q.x + 0.4, y + 0.86), 0.135, 11.0, t);
  col = mix(col, glow * 0.32, mid);
  float near = crowdRow(vec2(q.x - 0.2, y + 1.08), 0.215, 23.0, t);
  return mix(col, glow * 0.08, near);
}
vec3 stageAir(vec3 rd, vec2 q, float t) {
  float up = -q.y;
  vec3 night = getMappedColor(0.0) * 0.05;
  vec3 col = night + laserColor(0.5) * 0.10 * exp(-pow(length(q * vec2(0.55, 1.0) + vec2(0.0, -0.10)) * 1.5, 2.0));
  col += laserColor(0.25) * 0.05 * smoothstep(0.7, -0.6, up);
  // Light pooling on the ground in front of the stage.
  if (rd.y < -0.001) {
    vec3 g = EYE + rd * (EYE.y / -rd.y);
    float pool = exp(-pow((g.z - BACK) / 6.5, 2.0)) * exp(-pow(g.x / 9.0, 2.0)) * (0.55 + 0.45 * vnoise(vec2(g.x * 1.4, g.z * 0.5)));
    col += laserColor(0.62) * pool * (0.22 + 0.25 * uBass);
  }
  return col + ringLights(rd, t);
}
`;

const FANS = STAGE + `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667;
  vec3 rd = rayDir(q);
  vec3 col = stageAir(rd, q, t);
  float beams = floor(9.0 * uA + 0.5);
  float halfFan = (0.62 + 0.10 * uBass) * uB;
  float st = 2.0 * halfFan / max(beams - 1.0, 1.0);
  float floorT = rd.y < -0.001 ? EYE.y / -rd.y : 1e4;
  float power = 0.85 + 0.75 * uBass;
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    Fan f = fanOf(fi, 10.0, uC, t);
    vec3 w0 = f.o - EYE;
    float dn = dot(rd, f.n);
    dn = abs(dn) < 1e-4 ? 1e-4 : dn;
    float tt = dot(w0, f.n) / dn;
    vec3 hit = EYE + rd * tt - f.o;
    float th = atan(dot(hit, f.u), dot(hit, f.c));
    if (tt < 0.0) th = clamp(th, -halfFan, halfFan);
    float k0 = floor((th + halfFan) / st + 0.5);
    vec3 beamSum = vec3(0.0);
    for (int j = -1; j <= 1; j++) {
      float k = k0 + float(j);
      if (k < 0.0 || k > beams - 1.0) continue;
      float a = k * st - halfFan;
      vec3 d = f.c * cos(a) + f.u * sin(a);
      // The nearest approach of the pixel's ray and the beam: how far apart, and how far along each.
      vec3 cr = cross(rd, d);
      float c2 = max(dot(cr, cr), 1e-4);
      float dist = abs(dot(w0, cr)) / sqrt(c2);
      float rayT = dot(cross(w0, d), cr) / c2;
      float beamT = dot(cross(w0, rd), cr) / c2;
      if (rayT < 0.05 || beamT < 0.0) continue;
      float wide = 0.012 + 0.0011 * rayT;
      float core = wide * wide / (dist * dist + wide * wide);
      float halo = 0.030 / (0.05 + dist * dist * 14.0) * 0.16;
      float seen = min(1.0 / sqrt(c2), 2.6) * exp(-beamT * 0.055) * smoothstep(floorT, floorT * 0.94, rayT);
      float air = 0.45 + 0.95 * hazeAt(f.o + d * beamT, t);
      // A bright run travels out along the fan, quicker to see with the mids up.
      float chase = 0.72 + 0.28 * sin(t * 2.0 - k * 0.9 + fi * 1.3) * (0.5 + 0.5 * uMids);
      vec3 c = laserColor(fract(abs(fi - 4.5) / 5.0 + k / max(beams, 1.0) * 0.25));
      beamSum += (c * (core * 0.95 + halo) + vec3(core * core * 0.42)) * seen * air * chase;
    }
    // The projector itself, a small hot point.
    vec3 toO = normalize(w0);
    float spot = max(dot(rd, toO), 0.0);
    beamSum += mix(laserColor(abs(fi - 4.5) / 5.0), vec3(1.0), 0.5) * (pow(spot, 60000.0) * 1.2 + pow(spot, 2500.0) * 0.22);
    col += beamSum * power;
  }
  col = 1.0 - exp(-col * 1.35);
  return withCrowd(col, q, t);
}`;

const SHEETS = STAGE + `
vec3 shade(vec2 p, vec2 uv, float t) {
  vec2 q = cpos() * 0.6667;
  vec3 rd = rayDir(q);
  vec3 col = stageAir(rd, q, t);
  float halfFan = (0.80 + 0.12 * uBass) * uB;
  float floorT = rd.y < -0.001 ? EYE.y / -rd.y : 1e4;
  float power = 0.60 + 0.70 * uBass;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    Fan f = fanOf(fi, 6.0, uC, t * 0.8);
    vec3 w0 = f.o - EYE;
    vec3 c = laserColor(abs(fi - 2.5) / 2.5 * 0.9);
    float spot = max(dot(rd, normalize(w0)), 0.0);
    col += mix(c, vec3(1.0), 0.5) * (pow(spot, 60000.0) + pow(spot, 1800.0) * 0.25) * power;
    float dn = dot(rd, f.n);
    float tt = dot(w0, f.n) / (abs(dn) < 1e-4 ? 1e-4 : dn);
    if (tt < 0.05 || tt > 60.0) continue;
    vec3 hit = EYE + rd * tt;
    vec3 v = hit - f.o;
    float a = dot(v, f.c), b = dot(v, f.u);
    float th = atan(b, a), L = length(v);
    // How much of the fan one pixel covers, so edges and strands blur instead of breaking into dots where a sheet is seen on edge.
    float px = tt * 2.0 / (uSize.y * 1.45) / max(L * max(abs(dn), 0.004), 0.02);
    float inside = smoothstep(halfFan + px, halfFan - 0.012 - px, abs(th));
    if (inside <= 0.0) continue;
    // Smoke rolling through the sheet, stretched along the light, and the fine strands a scanner leaves in it.
    vec2 sp = vec2(a * 0.42 - t * 0.12, b * 0.75);
    float swirl = fbm3(sp * 1.3 + 1.7 * vec2(vnoise(sp * 0.8 + t * 0.07), vnoise(sp * 0.8 + 9.0 - t * 0.06)));
    float smoke = mix(0.55, smoothstep(0.22, 0.62, swirl) * 1.25, clamp(uA * 0.8, 0.0, 1.0)) * (0.6 + 0.4 * uA);
    float strands = 0.74 + 0.26 * mix(vnoise(vec2(th * 90.0, t * 1.5 + fi * 5.0)), 0.5, clamp(px * 60.0, 0.0, 1.0));
    float rim = smoothstep(0.035 + px, 0.0, abs(abs(th) - halfFan + 0.012)) * 0.9 / (1.0 + px * 30.0);
    float graze = min(0.16 / max(abs(dn), 0.02), 1.7);
    float light = (smoke * strands + rim * 1.4 + 0.5 * exp(-L * 0.5)) * graze * exp(-L * 0.050) * smoothstep(60.0, 22.0, tt) * smoothstep(0.05, 2.5, tt) * inside * smoothstep(floorT, floorT * 0.96, tt);
    col += (c + vec3(0.12) * smoke) * light * power * 2.3;
  }
  col = 1.0 - exp(-col * 1.25);
  return withCrowd(col, q, t);
}`;

// ---------------------------------------------------------------- Clouds
// A flight over a sea of clouds. The clouds are a solid volume that each pixel's ray walks through, with softer noise farther away.
// uVol is a small repeating block of random values (see cloudNoise), which costs one lookup where the hash noise costs eight.
const SKY = `
precision highp sampler3D;
uniform sampler3D uVol;
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uVol, (i + f + 0.5) / 32.0).r;
}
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

export const SCENE_BODIES = { laserfans: FANS, lasersheets: SHEETS, cloudsunrise: SUNRISE, cloudstorm: STORM };

/** Scenes that read the noise block, and that are soft enough to be drawn at fewer pixels and enlarged. */
export const VOLUME_SCENES = new Set<string>(['cloudsunrise', 'cloudstorm']);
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
