import { useLearn } from './LearnContext';
import { PEDAL_KNOBS, hasKnobTemplate, toggleKnobTemplate } from '../utils/knobTemplate';
import { enableMidi, useMidiState } from '../utils/midiBus';

// One button under Pedal's sliders: map a controller's first three knobs (CC 21 to 23) to Bias, Gain and Feedback.
export function PedalKnobs() {
  const learn = useLearn();
  const midi = useMidiState();
  if (!learn) return null;
  const on = hasKnobTemplate(learn.bindings, PEDAL_KNOBS);
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => { if (!on && midi.status !== 'ready') void enableMidi(); learn.setAll(prev => toggleKnobTemplate(prev, PEDAL_KNOBS, Date.now())); }}
        title="Binds a MIDI controller's first three knobs (CC 21, 22, 23) to Bias, Gain and Feedback. Re-learn or remove them in the Audio panel."
        className={`wav-choice text-[11px] transition-all ${on ? 'bg-white text-black font-semibold' : 'bg-wav-field text-white'}`}
      >{on ? 'Three knobs mapped (CC 21–23)' : 'Map three MIDI knobs'}</button>
      <span className="text-[10px] text-wav-text-3">Turns on MIDI input. Each knob is an ordinary binding, so it can be re-learned in the Audio panel.</span>
    </div>
  );
}
