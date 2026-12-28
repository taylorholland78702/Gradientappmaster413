import { keepFile, loadClip, newClipId, releaseClip, type ClipRef } from './clipStore';
import { layerFileArrived } from './layerFonts';
import { modelFileOf } from './layers';
import { knotMesh, MAX_MODEL_BYTES, readMesh, type Mesh } from './meshFile';

const meshes = new Map<string, Mesh | 'loading' | 'missing'>();
const KEPT = 3; // shapes in memory at once: a blend between looks can show two
let knot: Mesh | null = null;

function remember(id: string, mesh: Mesh | 'missing'): void {
  meshes.delete(id); meshes.set(id, mesh);
  const shapes = [...meshes].filter(([, m]) => typeof m !== 'string');
  for (const [old] of shapes.slice(0, Math.max(0, shapes.length - KEPT))) meshes.delete(old);
}
const readFile = async (file: File): Promise<Mesh> => readMesh(file.name, file.size > MAX_MODEL_BYTES ? new Uint8Array(MAX_MODEL_BYTES + 1) : new Uint8Array(await file.arrayBuffer()));

/** Reads a chosen file as a model and keeps it on this device. Throws a MeshError that says why when it can't be used. */
export async function addModel(file: File): Promise<ClipRef> {
  const mesh = await readFile(file), ref: ClipRef = { id: newClipId(), name: file.name, kind: 'model' };
  remember(ref.id, mesh);
  await keepFile(ref, file);
  return ref;
}

/** The shape to draw: the knot until a model is chosen, while it is being read, and when this device does not have it. */
export function modelMesh(ref: ClipRef | undefined): Mesh {
  const known = ref && meshes.get(ref.id);
  if (known && typeof known !== 'string') return known;
  if (ref && !known) {
    meshes.set(ref.id, 'loading');
    void loadClip(ref, 'Gradient').then(file => (file ? readFile(file) : null)).catch(() => null)
      .then(m => { remember(ref.id, m ?? 'missing'); if (m) layerFileArrived(); });
  }
  return knot ??= knotMesh();
}

/** Throws away the model of a saved look that is gone, once no other look has it. One seen since the page opened stays: it may be saved again. */
export function releaseModel(data: unknown): void {
  const ref = modelFileOf(data);
  if (ref && !meshes.has(ref.id)) void releaseClip(ref);
}
