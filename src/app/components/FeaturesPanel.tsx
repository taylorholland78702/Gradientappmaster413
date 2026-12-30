import { useState } from 'react';
import { CaretRight, MagnifyingGlass } from '@phosphor-icons/react';
import { FEATURES, type Feature } from '../constants/features';

/** Everything the app does, under where it is. A press goes there and marks the control. */
export function FeaturesPanel({ onGo }: { onGo: (feature: Feature) => void }) {
  const [text, setText] = useState('');
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = FEATURES.map(g => ({ ...g, items: g.items.filter(f => words.every(w => `${f.label} ${g.group}`.toLowerCase().includes(w))) })).filter(g => g.items.length);
  return (
    <div className="flex flex-col px-1.5 pt-2 pb-2">
      <label className="relative flex items-center border-b border-wav-line-strong">
        <MagnifyingGlass aria-hidden="true" className="absolute left-0.5 w-3.5 h-3.5 text-wav-text-2" />
        <input type="search" value={text} onChange={e => setText(e.target.value)} placeholder="Find a feature" aria-label="Find a feature" className="wav-find w-full h-8 pl-6 text-[11px] text-white bg-transparent outline-none" />
      </label>
      {groups.map(g => (
        <section key={g.group} aria-label={g.group}>
          <h3 className="pt-3 pb-1 text-[11px] text-white font-semibold">{g.group}</h3>
          {g.items.map(f => (
            <button key={f.label} type="button" onClick={() => onGo(f)} className="wav-tap w-full min-h-7 flex items-center justify-between gap-2 border-t border-wav-line text-left text-[10px] text-wav-text-2 hover:text-white hover:bg-wav-hover">
              <span className="min-w-0">{f.label}</span><CaretRight aria-hidden="true" className="w-3 h-3 shrink-0 text-wav-text-3" />
            </button>
          ))}
        </section>
      ))}
      {!groups.length && <p role="status" className="pt-3 text-[10px] text-wav-text-2">No feature has those words.</p>}
    </div>
  );
}
