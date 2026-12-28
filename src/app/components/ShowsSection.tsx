import { appAddress } from '../utils/pluginHost';
import { useRef, useState } from 'react';
import { Play, Stop, Plus, CaretDown, ArrowUp, ArrowDown, X, Trash, PencilSimple } from '@phosphor-icons/react';
import { ChoiceChips } from './choice';
import { usePlaylist, playShow, stopPlaylist, PLAYLIST_ORDERS } from '../hooks/usePlaylist';
import { showToParam, showToFile, showFromFile, MAX_SHOW_LINK_CHARS } from '../utils/showShare';
import { notify } from '../utils/notify';
import { hasClipToKeep, keepCurrentClip, lookUsesPicture, type ClipRef } from '../utils/clipStore';
import { PICTURE_GRADIENTS } from '../constants/pictureGradients';
import { useShows, createShow, renameShow, deleteShow, setShowOrder, addSteps, removeStep, moveStep, setStepHold, stepHold, setStepBars, stepBars, setShowTiming, showLength, importShow, formatDuration, formatBars, type Show } from '../hooks/useShows';

type FolderItems = { folder: string; items: { name: string; data: unknown; builtin?: boolean; clip?: ClipRef }[] };

const iconBtn = 'wav-tap flex items-center justify-center w-6 h-6 flex-shrink-0 text-wav-text-3 hover:text-white transition-colors disabled:opacity-30 disabled:hover:text-wav-text-3';

function ShowEditor({ show, getCurrentLook, folders }: { show: Show; getCurrentLook: () => unknown; folders: FolderItems[] }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(show.name);
  const [folderPick, setFolderPick] = useState('');
  const [note, setNote] = useState('');
  const flash = (m: string) => { setNote(m); window.setTimeout(() => setNote(''), 2500); };
  const addCurrentLook = async () => {
    const data = getCurrentLook();
    const clip = hasClipToKeep() && lookUsesPicture(data, PICTURE_GRADIENTS) ? await keepCurrentClip() : undefined;
    const n = addSteps(show.id, [{ name: `Look ${show.steps.length + 1}`, data, clip }]);
    flash(n ? 'Added this look' : 'The show is full');
  };
  return (
    <div className="flex flex-col gap-1.5 px-3 pb-2 pt-1">
      <div className="flex items-center gap-1">
        {renaming ? (
          <input
            autoFocus value={name} aria-label="Show name"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { renameShow(show.id, name); setRenaming(false); } if (e.key === 'Escape') { setName(show.name); setRenaming(false); } }}
            onBlur={() => { renameShow(show.id, name); setRenaming(false); }}
            className="flex-1 min-w-0 px-2 py-1 text-[10px] bg-wav-field border border-wav-line rounded text-white focus:outline-none"
          />
        ) : (
          <>
            <span className="flex-1 min-w-0 truncate text-[10px] text-white font-semibold">{show.name}</span>
            <button onClick={() => { setName(show.name); setRenaming(true); }} title="Rename this show" aria-label="Rename show" className={iconBtn}><PencilSimple weight="regular" className="w-3.5 h-3.5" /></button>
          </>
        )}
        <button
          onClick={() => { if (window.confirm(`Delete the show "${show.name}"? This can't be undone.`)) deleteShow(show.id); }}
          title="Delete this show" aria-label="Delete show" className={iconBtn}
        ><Trash weight="regular" className="w-3.5 h-3.5" /></button>
      </div>
      {show.steps.length === 0 && <p className="text-[10px] text-wav-text-3 leading-snug">Empty. Set up a look you like, then add it here, or add a whole folder.</p>}
      {show.steps.map((st, i) => (
        <div key={st.id} className="wav-step flex items-center gap-1">
          <span className="w-4 text-[10px] text-wav-text-3 text-right flex-shrink-0">{i + 1}</span>
          <span className="wav-step-name flex-1 min-w-0 truncate text-[10px] text-wav-text-2" title={st.name}>{st.name}</span>
          {show.timing === 'bars' ? (<>
            <button onClick={() => setStepBars(show.id, st.id, stepBars(st.bars, -1))} aria-label={`Fewer bars for ${st.name}`} title="Hold it for fewer bars" className={iconBtn}>−</button>
            <span className="w-12 text-center text-[10px] text-white tabular-nums" title="How many bars of the music this look is held">{formatBars(st.bars)}</span>
            <button onClick={() => setStepBars(show.id, st.id, stepBars(st.bars, 1))} aria-label={`More bars for ${st.name}`} title="Hold it for more bars" className={iconBtn}>+</button>
          </>) : (<>
            <button onClick={() => setStepHold(show.id, st.id, stepHold(st.hold, -1))} aria-label={`Shorter hold for ${st.name}`} title="Hold it for less time" className={iconBtn}>−</button>
            <span className="w-12 text-center text-[10px] text-white tabular-nums" title="How long this look is held">{formatDuration(st.hold)}</span>
            <button onClick={() => setStepHold(show.id, st.id, stepHold(st.hold, 1))} aria-label={`Longer hold for ${st.name}`} title="Hold it for longer" className={iconBtn}>+</button>
          </>)}
          <button onClick={() => moveStep(show.id, st.id, -1)} disabled={i === 0} aria-label={`Move ${st.name} up`} title="Move up" className={`wav-step-move ${iconBtn}`}><ArrowUp weight="regular" className="w-3 h-3" /></button>
          <button onClick={() => moveStep(show.id, st.id, 1)} disabled={i === show.steps.length - 1} aria-label={`Move ${st.name} down`} title="Move down" className={iconBtn}><ArrowDown weight="regular" className="w-3 h-3" /></button>
          <button onClick={() => removeStep(show.id, st.id)} aria-label={`Remove ${st.name}`} title="Remove from the show" className={iconBtn}><X weight="bold" className="w-3 h-3" /></button>
        </div>
      ))}
      <div className="flex items-center gap-1">
        <button
          onClick={() => void addCurrentLook()}
          className="wav-tap flex-1 px-2 py-1 text-[10px] font-semibold bg-wav-hover text-white hover:bg-wav-active transition-all"
          title="Add what is on screen right now as the next step"
        >Add this look</button>
        <select
          aria-label="Add a whole folder" value={folderPick}
          onChange={(e) => {
            const f = folders.find(x => x.folder === e.target.value);
            if (f) { const n = addSteps(show.id, f.items); flash(n ? `Added ${n} looks` : 'The show is full'); }
            setFolderPick('');
          }}
          className="wav-tap flex-1 min-w-0 text-[10px] text-white bg-wav-field border border-wav-line rounded px-1 py-1"
        >
          <option value="">Add a folder…</option>
          {folders.filter(f => f.items.length > 0).map(f => <option key={f.folder} value={f.folder}>{f.folder} ({f.items.length})</option>)}
        </select>
      </div>
      <ChoiceChips ariaLabel="Show timing" options={[
        { id: 'time', label: 'Seconds', title: 'Each look is held for a number of seconds' },
        { id: 'bars', label: 'Bars', title: 'Each look is held for a number of bars of the music, so it changes on the downbeat. Uses the detected tempo, or 120 BPM when there is no music' },
      ]} value={show.timing} onChange={(t) => setShowTiming(show.id, t)} />
      <ChoiceChips ariaLabel="Show order" options={PLAYLIST_ORDERS.map(o => ({ id: o.id, label: o.label, title: o.hint }))} value={show.order} onChange={(o) => setShowOrder(show.id, o)} />
      <div className="flex items-center gap-1">
        <button
          disabled={show.steps.length === 0}
          onClick={() => {
            const url = `${appAddress()}?show=${showToParam(show)}`;
            if (url.length > MAX_SHOW_LINK_CHARS) { flash('Too long for a link. Use Save file'); return; }
            navigator.clipboard?.writeText(url).then(() => flash('Link copied'), () => flash('Could not copy the link'));
          }}
          title="Copy a link that adds this show to whoever opens it"
          className="wav-tap flex-1 px-2 py-1 text-[10px] font-semibold bg-wav-hover text-white hover:bg-wav-active transition-all disabled:opacity-30"
        >Copy link</button>
        <button
          disabled={show.steps.length === 0}
          onClick={() => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([showToFile(show)], { type: 'application/json' }));
            a.download = `${show.name.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'show'}.wavshow.json`;
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
          title="Save this show as a file you can send or keep"
          className="wav-tap flex-1 px-2 py-1 text-[10px] font-semibold bg-wav-hover text-white hover:bg-wav-active transition-all disabled:opacity-30"
        >Save file</button>
      </div>
      <p className="text-[10px] text-wav-text-3" aria-live="polite">{note || `${show.steps.length} ${show.steps.length === 1 ? 'look' : 'looks'}${show.steps.length ? ` · ${showLength(show)} in all` : ''}`}</p>
    </div>
  );
}

// Saved shows: scenes you build yourself from your own looks, kept on this device and played from here.
export function ShowsSection({ getCurrentLook, folders }: { getCurrentLook: () => unknown; folders: FolderItems[] }) {
  const shows = useShows();
  const playing = usePlaylist();
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setOpen(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const fileRef = useRef<HTMLInputElement>(null);
  const openFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const id = importShow(showFromFile(await file.text()));
      if (id) { setOpen(prev => new Set(prev).add(id)); notify('Show added'); } else notify('That file has no looks in it, or the list of shows is full');
    } catch { notify('That file is not a WĀV show'); }
    if (fileRef.current) fileRef.current.value = '';
  };
  const add = () => { const id = createShow(`Show ${shows.length + 1}`); if (id) setOpen(prev => new Set(prev).add(id)); };
  return (
    <div className="border-b border-wav-line-strong">
      <div className="flex items-center justify-between px-3 py-1">
        <span className="text-[10px] text-wav-text-2 font-medium">Shows</span>
        <div className="flex items-center">
          <button onClick={() => fileRef.current?.click()} title="Add a show from a file" aria-label="Open a show file" className={`${iconBtn} w-auto px-1 text-[10px]`}>Open</button>
          <button onClick={add} title="Start a new show" aria-label="New show" className={iconBtn}><Plus weight="bold" className="w-3.5 h-3.5" /></button>
        </div>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => void openFile(e.target.files?.[0])} />
      </div>
      {shows.length === 0 && <p className="px-3 pb-2 text-[10px] text-wav-text-3 leading-snug">A show is a list of looks that plays by itself, each held for as long as you set. Press + to make one.</p>}
      {shows.map(show => {
        const isPlaying = playing.showId === show.id;
        return (
          <div key={show.id} className="border-t border-wav-line first:border-t-0">
            <div className="flex items-center">
              <button
                onClick={() => (isPlaying ? stopPlaylist() : playShow(show.id))}
                disabled={show.steps.length === 0}
                title={isPlaying ? 'Stop the show' : show.steps.length ? 'Play this show' : 'Add a look first'}
                aria-label={isPlaying ? `Stop ${show.name}` : `Play ${show.name}`}
                className={`${iconBtn} ml-2 ${isPlaying ? 'text-white' : ''}`}
              >{isPlaying ? <Stop weight="fill" className="w-3.5 h-3.5" /> : <Play weight="regular" className="w-3.5 h-3.5" />}</button>
              <button onClick={() => toggle(show.id)} className="wav-tap flex items-center gap-1.5 flex-1 min-w-0 px-2 py-1 text-[10px] text-wav-text-2 hover:text-white hover:bg-wav-hover transition-colors">
                <span className="flex-1 text-left truncate">{show.name}{isPlaying && playing.now ? ` · ${playing.now}` : ''}</span>
                <span className="text-wav-text-3">{show.steps.length}</span>
                <CaretDown weight="regular" className={`w-3 h-3 flex-shrink-0 transition-transform ${open.has(show.id) ? '' : '-rotate-90'}`} />
              </button>
            </div>
            {open.has(show.id) && <ShowEditor show={show} getCurrentLook={getCurrentLook} folders={folders} />}
          </div>
        );
      })}
    </div>
  );
}
