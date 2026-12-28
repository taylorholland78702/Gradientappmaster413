/** Smooth 3D noise, 0 to 1, for the scenes that walk through a volume. uVol is a small repeating block of random values (bindCloudNoise in
 *  scenes3d.ts), which costs one lookup where the hash noise costs eight. */
export const VOLUME_NOISE = `
precision highp sampler3D;
uniform sampler3D uVol;
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uVol, (i + f + 0.5) / 32.0).r;
}
`;
