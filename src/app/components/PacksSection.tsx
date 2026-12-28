import { useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { PACKS } from '../constants/packs';
import { usePacks, installPack, removePack } from '../hooks/usePacks';

// Packs of looks and loops. The free one is added to this device with a tap; the paid one is shown but cannot be bought yet.
export function PacksSection() {
  const installed = usePacks();
  const [open, setOpen] = useState(false);
  const count = Object.keys(installed).length;
  return (
    <div className="border-b border-wav-line-strong">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="wav-tap w-full flex items-center justify-between px-3 py-1.5 text-[10px] text-wav-text-2 hover:text-white transition-colors">
        <span className="font-semibold text-white">Packs{count ? ` · ${count} added` : ''}</span>
        <CaretDown weight="bold" className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="flex flex-col gap-2 px-3 pb-2">
          {PACKS.map(p => {
            const on = !!installed[p.id];
            return (
              <div key={p.id} className="flex flex-col gap-1 rounded border border-wav-line p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-white font-semibold truncate">{p.name}</span>
                  <span className="text-[10px] text-wav-text-3 flex-shrink-0">{p.price === 'free' ? 'Free' : 'Coming soon'}</span>
                </div>
                <p className="text-[10px] text-wav-text-3 leading-snug">{p.blurb}</p>
                <p className="text-[10px] text-wav-text-2">{p.looks} looks · {p.loops} loops</p>
                {p.contents && <ul className="list-disc pl-4 text-[10px] text-wav-text-3 leading-snug">{p.contents.map(c => <li key={c}>{c}</li>)}</ul>}
                {p.price === 'free' ? (
                  on ? (
                    <button onClick={() => { if (window.confirm(`Remove the ${p.name}? Its looks and loops are taken off this device.`)) removePack(p.id); }} className="wav-tap self-start text-[10px] text-wav-text-3 hover:text-white transition-colors">Remove from this device</button>
                  ) : (
                    <button onClick={() => installPack(p.id)} title={`Adds ${p.loops} loops in Shows, and lets you play its looks as a show`} className="wav-tap self-start px-2 py-1 text-[10px] text-white bg-wav-field border border-wav-line rounded hover:bg-wav-hover transition-colors">Add to my presets</button>
                  )
                ) : (
                  <button disabled title="There is no checkout yet" className="wav-tap self-start px-2 py-1 text-[10px] text-wav-text-3 border border-wav-line rounded opacity-50 cursor-not-allowed">Not on sale yet</button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
