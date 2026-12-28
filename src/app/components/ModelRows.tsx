import { useRef, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react';
import { MODEL_MOTIONS, PLAIN_MODEL, type Layers, type ModelSetup } from '../utils/layers';
import { MeshError } from '../utils/meshFile';
import { addModel } from '../utils/modelFile';
import { notify } from '../utils/notify';
import { ChoiceChips, choice } from './choice';
import { SliderRow } from './SliderRow';

export interface ModelRowsProps {
  layers: Layers;
  setLayers: (next: Layers | ((now: Layers) => Layers)) => void;
  saveCurrentState: () => void;
}

/** Puts a model file into the look. Says why when the file can't be used. Returns whether it worked. */
export async function loadModelFile(file: File, { setLayers, saveCurrentState }: Omit<ModelRowsProps, 'layers'>): Promise<boolean> {
  try {
    const ref = await addModel(file);
    saveCurrentState();
    // A new model starts the way its file has it. The motion stays as it was.
    setLayers(now => ({ ...now, model: { ...PLAIN_MODEL, motion: now.model?.motion ?? 'spin', file: ref } }));
    return true;
  } catch (err) {
    notify(`"${file.name}" can't be used. ${err instanceof MeshError ? err.message : 'The file could not be read.'}`);
    return false;
  }
}

/** Which model 3D Model and Point Cloud show, how it stands and how it moves. */
export function ModelRows(p: ModelRowsProps) {
  const { layers, setLayers, saveCurrentState } = p;
  const fileRef = useRef<HTMLInputElement>(null);
  const [isReading, setIsReading] = useState(false);
  const setup = layers.model ?? PLAIN_MODEL;
  const change = (part: Partial<ModelSetup>) => setLayers(now => ({ ...now, model: { ...(now.model ?? PLAIN_MODEL), ...part } }));
  const read = async (file: File | undefined) => {
    if (!file) return;
    setIsReading(true);
    // A moment for the button to say so: a large model takes a second or two.
    await new Promise(r => setTimeout(r, 30));
    await loadModelFile(file, p);
    setIsReading(false);
  };
  return (
    <div className="w-full flex flex-col gap-2">
      <input ref={fileRef} type="file" accept=".glb,.gltf,.obj,.stl,model/gltf-binary,model/gltf+json,model/obj,model/stl" aria-label="3D model file" className="hidden" onChange={e => { void read(e.target.files?.[0]); e.target.value = ''; }} />
      <div className="flex gap-1">
        <button type="button" onClick={() => fileRef.current?.click()} disabled={isReading} className="flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 bg-wav-field border border-wav-line text-[10px] text-white hover:bg-wav-hover">
          <UploadSimple className="w-3.5 h-3.5 shrink-0" />
          <span className="min-w-0 truncate flex-1 text-left">{isReading ? 'Reading the model…' : setup.file?.name ?? 'Use your own 3D model'}</span>
          {setup.file && !isReading && <span className="text-wav-text-2">Change</span>}
        </button>
        {setup.file && <button type="button" onClick={() => { saveCurrentState(); setLayers(now => ({ ...now, model: { ...PLAIN_MODEL, motion: setup.motion } })); }} title="Back to the built-in knot" className={choice(false, 'shrink-0')}>Remove</button>}
      </div>
      <p className="text-[10px] text-wav-text-2">{setup.file ? 'The model stays on this device. Links to this look show the built-in knot.' : 'GLB, OBJ or STL. You can also drop the file on the page.'}</p>
      <ChoiceChips ariaLabel="How the model moves" options={MODEL_MOTIONS.map(m => ({ ...m }))} value={setup.motion} onChange={motion => { saveCurrentState(); change({ motion }); }} />
      <SliderRow label="Turn:" title="Turns the model around, in degrees" value={setup.turn} onChange={v => change({ turn: v })} min={-180} max={180} step={5} rest={0} />
      <SliderRow label="Tip:" title="Tips the model forward or back, in degrees. Use it for a model that lies down" value={setup.tip} onChange={v => change({ tip: v })} min={-180} max={180} step={5} rest={0} />
    </div>
  );
}
