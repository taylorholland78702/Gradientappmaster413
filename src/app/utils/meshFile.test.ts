import { describe, expect, it, vi } from 'vitest';
import { knotMesh, readMesh, spreadPoints, type Mesh } from './meshFile';

const bytes = (s: string) => new TextEncoder().encode(s);
const CUBE = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const SIDES = [[4, 3, 2, 1], [5, 6, 7, 8], [1, 2, 6, 5], [3, 4, 8, 7], [2, 3, 7, 6], [1, 5, 8, 4]];
const cubeObj = CUBE.map(v => `v ${v.join(' ')}`).join('\n') + '\n' + SIDES.map(f => `f ${f.join(' ')}`).join('\r\n');
const lengths = (m: Mesh) => { const o: number[] = []; for (let i = 0; i < m.nrm.length; i += 3) o.push(Math.hypot(m.nrm[i], m.nrm[i + 1], m.nrm[i + 2])); return o; };
const box = (m: Mesh) => [0, 1, 2].map(k => { const v = m.pos.filter((_, i) => i % 3 === k); return Math.max(...v) - Math.min(...v); });

/** One triangle, tall in Y, as a GLB. */
function glb(change: (doc: Record<string, unknown>) => void = () => {}, at = [0, 0, 0, 1, 0, 0, 0, 2, 0], extra: number[] = []): Uint8Array {
  const bin = new Uint8Array(new Float32Array([...at, ...extra]).buffer);
  const doc: Record<string, unknown> = {
    asset: { version: '2.0' }, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }], bufferViews: [{ buffer: 0, byteLength: bin.length }], buffers: [{ byteLength: bin.length }],
  };
  change(doc);
  let json = JSON.stringify(doc); while (json.length % 4) json += ' ';
  const out = new Uint8Array(12 + 8 + json.length + 8 + bin.length), v = new DataView(out.buffer);
  [0x46546c67, 2, out.length, json.length, 0x4e4f534a].forEach((n, i) => v.setUint32(i * 4, n, true));
  out.set(bytes(json), 20); v.setUint32(20 + json.length, bin.length, true); v.setUint32(24 + json.length, 0x004e4942, true); out.set(bin, 28 + json.length);
  return out;
}

describe('reading a model', () => {
  it('reads an OBJ, fits it in a ball of 1 and keeps its edges sharp', () => {
    const m = readMesh('cube.obj', bytes(cubeObj));
    expect(m.pos.length).toBe(12 * 9);
    box(m).forEach(s => expect(s).toBeCloseTo(2 / Math.sqrt(3), 5));
    for (let i = 0; i < m.nrm.length; i += 3) expect(Math.max(...[0, 1, 2].map(k => Math.abs(m.nrm[i + k])))).toBeCloseTo(1, 5);
  });
  it('reads OBJ corners counted from the end, with directions of their own', () => {
    const m = readMesh('a.OBJ', bytes('v 0 0 0\nv 1 0 0\nv 0 1 0\nvn 0 0 5\nf -3//-1 -2//-1 -1//-1'));
    expect([...m.nrm]).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  });
  it('reads both kinds of STL and stands them up', () => {
    const tri = [[0, 0, 0], [1, 0, 0], [0, 0, 2]]; // 2 tall in Z
    const text = readMesh('a.stl', bytes(`solid a\nfacet normal 0 0 0\nouter loop\n${tri.map(v => `vertex ${v.join(' ')}`).join('\n')}\nendloop\nendfacet\nendsolid`));
    const raw = new Uint8Array(84 + 50), v = new DataView(raw.buffer);
    v.setUint32(80, 1, true); tri.flat().forEach((n, i) => v.setFloat32(96 + i * 4, n, true));
    for (const m of [text, readMesh('b.stl', raw)]) { const [x, y, z] = box(m); expect(y / x).toBeCloseTo(2, 4); expect(z).toBeCloseTo(0, 5); }
  });
  it('reads a GLB, with its parts where they stand', () => {
    const [x, y] = box(readMesh('a.glb', glb()));
    expect(y / x).toBeCloseTo(2, 4);
    // A quarter turn about Z, on the part above, lays it down.
    const h = Math.SQRT1_2, laid = box(readMesh('a.glb', glb(d => { d.nodes = [{ children: [1], rotation: [0, 0, h, h] }, { mesh: 0 }]; })));
    expect(laid[0] / laid[1]).toBeCloseTo(2, 4);
  });
  it('puts a figure where its skeleton holds it', () => {
    const m = readMesh('a.glb', glb(d => {
      d.nodes = [{ mesh: 0, skin: 0, scale: [9, 9, 9] }, { scale: [3, 1, 1] }]; d.scenes = [{ nodes: [0, 1] }]; d.skins = [{ joints: [1] }];
      d.meshes = [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }];
      (d.accessors as object[]).push({ componentType: 5126, count: 3, type: 'VEC4' }, { bufferView: 1, componentType: 5126, count: 3, type: 'VEC4' });
      (d.bufferViews as { byteLength: number }[])[0].byteLength = 36; (d.bufferViews as object[]).push({ buffer: 0, byteOffset: 36, byteLength: 48 });
    }, undefined, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]));
    const [x, y] = box(m); expect(y / x).toBeCloseTo(2 / 3, 4);
  });
  it('says what is wrong with a file it cannot use', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => readMesh('a.glb', glb(d => { d.extensionsRequired = ['KHR_draco_mesh_compression']; }))).toThrow(/compressed/);
    expect(() => readMesh('a.gltf', bytes('{"buffers":[{"uri":"a.bin","byteLength":4}]}'))).toThrow(/GLB/);
    expect(() => readMesh('a.glb', glb().subarray(0, 40))).toThrow(/damaged/);
    expect(() => readMesh('a.obj', bytes('hello'))).toThrow(/no solid shape/);
    expect(() => readMesh('a.obj', bytes('v 0 0 0\nf 1 2 3'))).toThrow(/damaged/);
    expect(() => readMesh('a.glb', bytes('hello'))).toThrow(/damaged/);
    expect(() => readMesh('a.fbx', bytes('hello'))).toThrow(/GLB, OBJ or STL/);
    quiet.mockRestore();
  });
});

describe('the built-in knot and the points', () => {
  const knot = knotMesh();
  it('is a closed, smooth shape', () => { expect(lengths(knot).every(l => Math.abs(l - 1) < 1e-4)).toBe(true); expect(Math.max(...box(knot))).toBeLessThanOrEqual(2.001); });
  it('spreads the points by area, the same way every time', () => {
    const cube = readMesh('cube.obj', bytes(cubeObj)), p = spreadPoints(cube, 6000);
    let top = 0; for (let i = 0; i < 6000; i++) if (p[i * 9 + 1] > 0.577) top++;
    expect(top / 6000).toBeCloseTo(1 / 6, 1);
    expect(spreadPoints(cube, 50)).toEqual(spreadPoints(cube, 50));
  });
});
