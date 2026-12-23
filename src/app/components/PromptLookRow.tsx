import { useState } from 'react';
import { lookFromPrompt, type PromptResult } from '../utils/promptLook';

// "Describe a look": a few words in, a look out. It is word matching on this device (see utils/promptLook.ts), not an AI model, so
// the line under it says what it understood. The look loads like any preset; save it from the list below to keep it.
export function PromptLookRow({ loadLook }: { loadLook: (preset: { id: string; name: string; data: unknown; builtin: true }) => void }) {
  const [text, setText] = useState('');
  const [seed, setSeed] = useState(0);
  const [result, setResult] = useState<PromptResult | null>(null);
  const make = (nextSeed: number) => {
    const r = lookFromPrompt(text, nextSeed);
    if (!r) return;
    setSeed(nextSeed);
    setResult(r);
    loadLook({ id: 'prompt-look', name: r.name, data: r.data, builtin: true });
  };
  return (
    <div className="flex flex-col gap-1.5 border-b border-wav-line-strong px-3 py-2">
      <span className="text-[10px] text-wav-text-2" title="Describe the mood, colours and texture in a few words">Describe a look</span>
      <form className="flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); make(0); }}>
        <input
          aria-label="Describe a look"
          className="wav-tap flex-1 min-w-0 text-[11px] text-white bg-wav-field border border-wav-line rounded px-2 py-1 outline-none focus:border-white"
          placeholder="slow dreamy ocean with film grain"
          maxLength={120}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={!text.trim()} className="wav-tap px-2 py-1 text-[10px] text-white bg-wav-field border border-wav-line rounded hover:bg-wav-hover transition-colors disabled:opacity-40">Make look</button>
      </form>
      {result && (
        <div className="flex flex-col gap-1">
          <p className="text-[10px] text-wav-text-3">
            {result.matched === 0 ? 'Nothing here was a word I know, so this is a guess. Try colours, moods and textures.' : `Understood: ${result.understood.join(', ')}.`}
          </p>
          <button type="button" onClick={() => make(seed + 1)} className="wav-tap self-start text-[10px] text-wav-text-3 hover:text-white transition-colors">Make another</button>
        </div>
      )}
    </div>
  );
}
