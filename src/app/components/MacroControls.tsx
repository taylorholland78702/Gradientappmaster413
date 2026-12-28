import type { AudioBinding } from '../hooks/state/useAudioBindingsState';
import { holdMacro, MACRO_BANDS, macroLabel, turnMacro, useMacros } from '../utils/macros';
import { bindingLabel as paramName } from '../constants/modulationTree';
import { useLearn } from './LearnContext';
import { SliderRow } from './SliderRow';

/** One macro's own value. Turning it here moves the parameter in the music program, so it can be recorded from here too. */
export function MacroSlider({ index }: { index: number }) {
  const value = useMacros()[index];
  const release = () => { holdMacro(index, false); window.removeEventListener('pointerup', release); window.removeEventListener('pointercancel', release); };
  const hold = () => { holdMacro(index, true); window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release); };
  return (
    <div onPointerDownCapture={hold}>
      <SliderRow label={`${macroLabel(MACRO_BANDS[index])}:`} title="Automate it in your music program, or turn it here" rest={0} value={value} onChange={(v) => turnMacro(index, v)} min={0} max={1} step={0.01} />
    </div>
  );
}

const namesFor = (bindings: AudioBinding[], band: string): string => bindings.filter(b => b.band === band).map(b => paramName(b.param)).join(', ');

/** All eight, with what each one moves. Only in the plugin. */
export function MacroControls() {
  const bindings = useLearn()?.bindings ?? [];
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] text-wav-text-2 font-medium">Macros</span>
      {MACRO_BANDS.map((band, i) => {
        const names = namesFor(bindings, band);
        return (
          <div key={band} className="flex flex-col">
            <MacroSlider index={i} />
            {names && <p className="text-[9px] text-wav-text-3 truncate" title={names}>Moves {names}</p>}
          </div>
        );
      })}
      <p className="text-[10px] text-wav-text-3">Automate these in your music program. To give one a job, open a slider's reaction button and pick Macro.</p>
    </div>
  );
}
