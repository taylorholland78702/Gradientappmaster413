// Reads a 3D model file (GLB, glTF, OBJ or STL) into plain triangles, standing up with its front toward +Z. Only the shape is kept:
// colors come from the palette, and animations are not played.

/** Three corners per triangle, not shared. `nrm` has a direction for each corner. Fits a ball of radius 1 around the middle. */
export interface Mesh { pos: Float32Array; nrm: Float32Array }
/** A problem with the file, in words for the person who chose it. */
export class MeshError extends Error {}

export const MAX_MODEL_BYTES = 100 * 1024 * 1024;
export const MAX_TRIANGLES = 1_000_000;
export const isModelName = (name: string): boolean => /\.(glb|gltf|obj|stl)$/i.test(name);

interface Raw { pos: Float32Array; nrm: Float32Array | null }
const tooDetailed = () => new MeshError('It has more than a million triangles. Reduce its detail in a 3D program and try again.');

// ---------------------------------------------------------------- glTF
type Mat = number[]; // 4 x 4, column by column
const ONE: Mat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function times(a: Mat, b: Mat): Mat {
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
  return o;
}
interface GNode { mesh?: number; skin?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
interface GPrimitive { attributes: Record<string, number>; indices?: number; mode?: number; extensions?: Record<string, unknown> }
interface GAccessor { bufferView?: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean; sparse?: unknown }
interface GView { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number; extensions?: Record<string, unknown> }
interface Gltf {
  scene?: number; scenes?: { nodes?: number[] }[]; nodes?: GNode[]; meshes?: { primitives: GPrimitive[] }[]; accessors?: GAccessor[]; bufferViews?: GView[];
  buffers?: { uri?: string; byteLength: number }[]; skins?: { joints: number[]; inverseBindMatrices?: number }[]; extensionsRequired?: string[];
}
function localOf(n: GNode): Mat {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1], [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1,
  ];
}
const PARTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function readGltf(doc: Gltf, bin: Uint8Array | null): Raw {
  const packed = (doc.extensionsRequired ?? []).find(e => /draco|meshopt/i.test(e));
  if (packed) throw new MeshError('It is a compressed GLB. Export it again without Draco or Meshopt compression.');
  const buffers = (doc.buffers ?? []).map((b): Uint8Array => {
    if (!b.uri) { if (bin) return bin; throw new MeshError('Part of the model is missing. Export it as one GLB file.'); }
    const data = /^data:[^,]*;base64,/.exec(b.uri);
    if (!data) throw new MeshError('This glTF keeps its shape in a second file. Export it as one GLB file instead.');
    return Uint8Array.from(atob(b.uri.slice(data[0].length)), c => c.charCodeAt(0));
  });
  const read = (index: number): { data: Float32Array; parts: number } => {
    const a = doc.accessors?.[index];
    if (!a) throw new MeshError('Part of the model is missing.');
    const parts = PARTS[a.type] ?? 1, data = new Float32Array(a.count * parts);
    if (a.bufferView === undefined) return { data, parts };
    const v = doc.bufferViews![a.bufferView], b = buffers[v.buffer];
    const size = a.componentType === 5120 || a.componentType === 5121 ? 1 : a.componentType === 5122 || a.componentType === 5123 ? 2 : 4;
    const stride = v.byteStride || size * parts, from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const get: (at: number) => number = {
      5120: (at: number) => (a.normalized ? Math.max(-1, view.getInt8(at) / 127) : view.getInt8(at)),
      5121: (at: number) => (a.normalized ? view.getUint8(at) / 255 : view.getUint8(at)),
      5122: (at: number) => (a.normalized ? Math.max(-1, view.getInt16(at, true) / 32767) : view.getInt16(at, true)),
      5123: (at: number) => (a.normalized ? view.getUint16(at, true) / 65535 : view.getUint16(at, true)),
      5125: (at: number) => view.getUint32(at, true), 5126: (at: number) => view.getFloat32(at, true),
    }[a.componentType] ?? (() => 0);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < parts; k++) data[i * parts + k] = get(from + i * stride + k * size);
    return { data, parts };
  };

  // Where every node of the scene stands.
  const nodes = doc.nodes ?? [], world = new Map<number, Mat>();
  const walk = (i: number, above: Mat) => {
    if (!nodes[i] || world.has(i)) return;
    const m = times(above, localOf(nodes[i])); world.set(i, m);
    for (const c of nodes[i].children ?? []) walk(c, m);
  };
  const scene = doc.scenes?.[doc.scene ?? 0]?.nodes;
  (scene ?? nodes.map((_, i) => i).filter(i => !nodes.some(n => n.children?.includes(i)))).forEach(i => walk(i, ONE));

  const pos: Float32Array[] = [], nrm: Float32Array[] = [];
  let corners = 0, hasNormals = true;
  for (const [i, m] of world) {
    const node = nodes[i], mesh = node.mesh === undefined ? undefined : doc.meshes?.[node.mesh];
    const skin = node.skin === undefined ? undefined : doc.skins?.[node.skin];
    const binds = skin?.inverseBindMatrices === undefined ? null : read(skin.inverseBindMatrices).data;
    const bones = skin?.joints.map((j, k) => times(world.get(j) ?? ONE, binds ? [...binds.subarray(k * 16, k * 16 + 16)] : ONE));
    for (const p of mesh?.primitives ?? []) {
      const mode = p.mode ?? 4;
      if (mode < 4 || p.attributes.POSITION === undefined) continue; // points and lines
      if (p.extensions?.KHR_draco_mesh_compression) throw new MeshError('It is a compressed GLB. Export it again without Draco compression.');
      const at = read(p.attributes.POSITION).data, facing = p.attributes.NORMAL === undefined ? null : read(p.attributes.NORMAL).data;
      const joints = bones && p.attributes.JOINTS_0 !== undefined ? read(p.attributes.JOINTS_0).data : null, weights = joints && p.attributes.WEIGHTS_0 !== undefined ? read(p.attributes.WEIGHTS_0).data : null;
      const index = p.indices === undefined ? null : read(p.indices).data, n = index ? index.length : at.length / 3;
      const order: number[] = [];
      if (mode === 4) for (let k = 0; k + 2 < n; k += 3) order.push(k, k + 1, k + 2);
      else for (let k = 0; k + 2 < n; k++) { if (mode === 5) order.push(k, k + 1 + (k % 2), k + 2 - (k % 2)); else order.push(0, k + 1, k + 2); }
      corners += order.length;
      if (corners > MAX_TRIANGLES * 3) throw tooDetailed();
      const outP = new Float32Array(order.length * 3), outN = new Float32Array(order.length * 3);
      if (!facing) hasNormals = false;
      order.forEach((k, o) => {
        const v = index ? index[k] : k;
        // A figure with a skeleton stands where its bones put it.
        let t = m;
        if (bones && joints && weights) {
          t = new Array<number>(16).fill(0);
          for (let b = 0; b < 4; b++) { const w = weights[v * 4 + b], bone = bones[joints[v * 4 + b]]; if (w && bone) for (let e = 0; e < 16; e++) t[e] += bone[e] * w; }
        }
        const x = at[v * 3], y = at[v * 3 + 1], z = at[v * 3 + 2];
        for (let r = 0; r < 3; r++) outP[o * 3 + r] = t[r] * x + t[r + 4] * y + t[r + 8] * z + t[r + 12];
        if (facing) {
          const a = facing[v * 3], b = facing[v * 3 + 1], c = facing[v * 3 + 2];
          // By the cofactors, so a stretched part keeps the right shading.
          outN[o * 3] = (t[5] * t[10] - t[6] * t[9]) * a + (t[6] * t[8] - t[4] * t[10]) * b + (t[4] * t[9] - t[5] * t[8]) * c;
          outN[o * 3 + 1] = (t[9] * t[2] - t[10] * t[1]) * a + (t[10] * t[0] - t[8] * t[2]) * b + (t[8] * t[1] - t[9] * t[0]) * c;
          outN[o * 3 + 2] = (t[1] * t[6] - t[2] * t[5]) * a + (t[2] * t[4] - t[0] * t[6]) * b + (t[0] * t[5] - t[1] * t[4]) * c;
        }
      });
      pos.push(outP); nrm.push(outN);
    }
  }
  const join = (list: Float32Array[]) => { const o = new Float32Array(corners * 3); let at = 0; for (const l of list) { o.set(l, at); at += l.length; } return o; };
  return { pos: join(pos), nrm: hasNormals ? join(nrm) : null };
}

function readGlb(bytes: Uint8Array): Raw {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) !== 2) throw new MeshError('It is an old kind of GLB. Export it again as glTF 2.0.');
  let at = 12, doc: Gltf | null = null, bin: Uint8Array | null = null;
  while (at + 8 <= bytes.length) {
    const size = view.getUint32(at, true), kind = view.getUint32(at + 4, true), part = bytes.subarray(at + 8, at + 8 + size);
    if (kind === 0x4e4f534a) doc = JSON.parse(new TextDecoder().decode(part)) as Gltf;
    else if (kind === 0x004e4942 && !bin) bin = part;
    at += 8 + size;
  }
  if (!doc) throw new MeshError('There is no model in it.');
  return readGltf(doc, bin);
}

// ---------------------------------------------------------------- OBJ
function readObj(text: string): Raw {
  const v: number[] = [], vn: number[] = [], pos: number[] = [], nrm: number[] = [];
  let hasNormals = true;
  for (const line of text.replace(/\\\r?\n/g, ' ').split('\n')) {
    const c = line.charCodeAt(0);
    if (c !== 118 && c !== 102) continue; // v or f
    const w = line.trim().split(/\s+/);
    if (w[0] === 'v') v.push(+w[1], +w[2], +w[3]);
    else if (w[0] === 'vn') vn.push(+w[1], +w[2], +w[3]);
    else if (w[0] === 'f') {
      const corner = w.slice(1).map(s => { const [p, , n] = s.split('/').map(Number); return [p < 0 ? v.length / 3 + p : p - 1, n ? (n < 0 ? vn.length / 3 + n : n - 1) : -1]; });
      for (let k = 1; k + 1 < corner.length; k++) for (const [p, n] of [corner[0], corner[k], corner[k + 1]]) {
        pos.push(v[p * 3], v[p * 3 + 1], v[p * 3 + 2]);
        if (n >= 0) nrm.push(vn[n * 3], vn[n * 3 + 1], vn[n * 3 + 2]); else { hasNormals = false; nrm.push(0, 0, 0); }
      }
      if (pos.length > MAX_TRIANGLES * 9) throw tooDetailed();
    }
  }
  return { pos: Float32Array.from(pos), nrm: hasNormals ? Float32Array.from(nrm) : null };
}

// ---------------------------------------------------------------- STL
function readStl(bytes: Uint8Array): Raw {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), count = bytes.length >= 84 ? view.getUint32(80, true) : 0;
  let pos: Float32Array;
  if (count > 0 && bytes.length >= 84 + count * 50 && !(new TextDecoder().decode(bytes.subarray(0, 5)) === 'solid' && bytes.length !== 84 + count * 50)) {
    if (count > MAX_TRIANGLES) throw tooDetailed();
    pos = new Float32Array(count * 9);
    for (let i = 0; i < count; i++) for (let k = 0; k < 9; k++) pos[i * 9 + k] = view.getFloat32(84 + i * 50 + 12 + k * 4, true);
  } else {
    const list: number[] = [];
    for (const m of new TextDecoder().decode(bytes).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) list.push(+m[1], +m[2], +m[3]);
    if (list.length > MAX_TRIANGLES * 9) throw tooDetailed();
    pos = Float32Array.from(list.slice(0, list.length - (list.length % 9)));
  }
  // Models for printing have Z pointing up.
  for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]; pos[i + 1] = pos[i + 2]; pos[i + 2] = -y; }
  return { pos, nrm: null };
}

// ---------------------------------------------------------------- What every kind goes through
/** Directions for a shape that came without: smooth over gentle bends, flat across sharp edges. */
function facings(pos: Float32Array): Float32Array {
  const corners = pos.length / 3, flat = new Float32Array(pos.length), out = new Float32Array(pos.length);
  const slots = 1 << Math.ceil(Math.log2(corners * 2 + 2)), table = new Int32Array(slots).fill(-1), same = new Int32Array(corners), sum = new Float32Array(pos.length);
  const grid = new Int32Array(pos.length);
  for (let i = 0; i < pos.length; i++) grid[i] = Math.round(pos[i] * 20000);
  for (let i = 0; i < corners; i++) {
    const a = i * 3;
    let h = (Math.imul(grid[a], 73856093) ^ Math.imul(grid[a + 1], 19349663) ^ Math.imul(grid[a + 2], 83492791)) & (slots - 1);
    while (table[h] >= 0) { const b = table[h] * 3; if (grid[b] === grid[a] && grid[b + 1] === grid[a + 1] && grid[b + 2] === grid[a + 2]) break; h = (h + 1) & (slots - 1); }
    if (table[h] < 0) table[h] = i;
    same[i] = table[h];
  }
  for (let t = 0; t < pos.length; t += 9) {
    const ux = pos[t + 3] - pos[t], uy = pos[t + 4] - pos[t + 1], uz = pos[t + 5] - pos[t + 2], wx = pos[t + 6] - pos[t], wy = pos[t + 7] - pos[t + 1], wz = pos[t + 8] - pos[t + 2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.hypot(n[0], n[1], n[2]) || 1;
    // Each face counts by the angle it has at the corner, so how a side was cut into triangles makes no difference.
    const a = Math.hypot(ux, uy, uz), b = Math.hypot(wx, wy, wz), d = Math.hypot(wx - ux, wy - uy, wz - uz);
    const angle = (x: number, y: number, across: number) => (x > 0 && y > 0 ? Math.acos(Math.max(-1, Math.min(1, (x * x + y * y - across * across) / (2 * x * y)))) : 0);
    const share = [angle(a, b, d), angle(a, d, b), angle(b, d, a)];
    for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) { flat[t + c * 3 + k] = n[k] / l; sum[same[t / 3 + c] * 3 + k] += (n[k] / l) * share[c]; }
  }
  for (let i = 0; i < corners; i++) {
    const a = i * 3, s = same[i] * 3, l = Math.hypot(sum[s], sum[s + 1], sum[s + 2]) || 1;
    const isGentle = (sum[s] * flat[a] + sum[s + 1] * flat[a + 1] + sum[s + 2] * flat[a + 2]) / l > 0.78;
    for (let k = 0; k < 3; k++) out[a + k] = isGentle ? sum[s + k] / l : flat[a + k];
  }
  return out;
}

export function finishMesh({ pos, nrm }: Raw): Mesh {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { const v = pos[i], k = i % 3; if (!Number.isFinite(v)) throw new MeshError('Part of the model is damaged.'); if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v; }
  if (pos.length < 9) throw new MeshError('There is no solid shape in it.');
  const mid = low.map((v, k) => (v + high[k]) / 2);
  let far = 0;
  for (let i = 0; i < pos.length; i += 3) far = Math.max(far, Math.hypot(pos[i] - mid[0], pos[i + 1] - mid[1], pos[i + 2] - mid[2]));
  if (!(far > 0)) throw new MeshError('There is no solid shape in it.');
  for (let i = 0; i < pos.length; i++) pos[i] = (pos[i] - mid[i % 3]) / far;
  if (!nrm) return { pos, nrm: facings(pos) };
  for (let i = 0; i < nrm.length; i += 3) { const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1; nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l; }
  return { pos, nrm };
}

/** Reads a model file. Throws a MeshError that says what is wrong when it can't. */
export function readMesh(name: string, bytes: Uint8Array): Mesh {
  if (bytes.length > MAX_MODEL_BYTES) throw new MeshError(`It is too big. The limit is ${MAX_MODEL_BYTES / 1024 / 1024} MB.`);
  try {
    const text = () => new TextDecoder().decode(bytes), isGlb = bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
    if (isGlb) return finishMesh(readGlb(bytes));
    if (/\.gltf$/i.test(name)) return finishMesh(readGltf(JSON.parse(text()) as Gltf, null));
    if (/\.obj$/i.test(name)) return finishMesh(readObj(text()));
    if (/\.stl$/i.test(name)) return finishMesh(readStl(bytes));
  } catch (err) {
    if (err instanceof MeshError) throw err;
    console.error('Failed to read the model:', err);
    throw new MeshError('The file looks damaged.');
  }
  throw new MeshError(isModelName(name) ? 'The file looks damaged.' : 'Use a GLB, OBJ or STL file.');
}

/** The shape that shows until a model is chosen: a tube tied into a knot. */
export function knotMesh(): Mesh {
  const along = 320, around = 28, tube = 0.36, pos: number[] = [], nrm: number[] = [];
  const at = (u: number) => { const r = 2 + Math.cos(3 * u); return [r * Math.cos(2 * u) * 0.5, r * Math.sin(2 * u) * 0.5, -Math.sin(3 * u) * 0.62]; };
  const ring = Array.from({ length: along + 1 }, (_, i) => {
    const u = (i % along) / along * Math.PI * 2, c = at(u), d = at(u + 1e-3).map((v, k) => v - c[k]), l = Math.hypot(...d), t = d.map(v => v / l);
    const out = [c[0], c[1], c[2] + 1e-4], k = out[0] * t[0] + out[1] * t[1] + out[2] * t[2];
    const a = out.map((v, j) => v - k * t[j]), al = Math.hypot(...a), n = a.map(v => v / al), b = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    return Array.from({ length: around + 1 }, (_, j) => { const w = (j / around) * Math.PI * 2, f = n.map((v, m) => v * Math.cos(w) + b[m] * Math.sin(w)); return { p: c.map((v, m) => v + f[m] * tube), f }; });
  });
  for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const o = ring[i + x][j + y]; pos.push(...o.p); nrm.push(...o.f); }
  return finishMesh({ pos: Float32Array.from(pos), nrm: Float32Array.from(nrm) });
}

/** Points spread evenly over the surface: position, direction and three random numbers for each. The same ones every time. */
export function spreadPoints(mesh: Mesh, count: number): Float32Array {
  const { pos, nrm } = mesh, faces = pos.length / 9, upTo = new Float64Array(faces), out = new Float32Array(count * 9);
  let total = 0, seed = 0x2f6e2b1;
  const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let f = 0; f < faces; f++) {
    const i = f * 9, ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], wx = pos[i + 6] - pos[i], wy = pos[i + 7] - pos[i + 1], wz = pos[i + 8] - pos[i + 2];
    total += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx); upTo[f] = total;
  }
  for (let p = 0; p < count; p++) {
    const want = ((p + random()) / count) * total;
    let lo = 0, hi = faces - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (upTo[m] < want) lo = m + 1; else hi = m; }
    let a = random(), b = random(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const i = lo * 9, c = 1 - a - b;
    for (let k = 0; k < 3; k++) {
      out[p * 9 + k] = pos[i + k] * c + pos[i + 3 + k] * a + pos[i + 6 + k] * b;
      out[p * 9 + 3 + k] = nrm[i + k] * c + nrm[i + 3 + k] * a + nrm[i + 6 + k] * b;
      out[p * 9 + 6 + k] = random();
    }
  }
  return out;
}
