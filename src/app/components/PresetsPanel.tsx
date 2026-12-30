import { arrived, wantedPresets } from '../utils/openOn';
import { appAddress } from '../utils/pluginHost';
import React, { lazy, Suspense, useState, useMemo, useRef, useEffect } from 'react';
import { FloppyDisk, PencilSimple, Minus, FolderSimple, FolderPlus, CaretDown, Plus, LinkSimple, Check, SignOut, MonitorPlay, Play, Stop, FilmStrip, Image as ImageIcon } from '@phosphor-icons/react';
import { ChoiceChips, TabGrid } from './choice';
import { ShowsSection } from './ShowsSection';
import { usePlaylist, playFolder, stopPlaylist, setPlaylistHold, setPlaylistOrder, PLAYLIST_HOLDS, PLAYLIST_ORDERS, PLAYLIST_MIN_LOOKS } from '../hooks/usePlaylist';
import { shareParam } from '../utils/shareLink';
import type { ClipRef } from '../utils/clipStore';
import { notify } from '../utils/notify';
import { RAT_PACK_FOLDER } from '../constants/ratPackPresets';
import { FRESH_LOOKS_FOLDER } from '../constants/freshLooksPresets';
import { PACK_FOLDERS } from '../constants/packs';
import { PacksSection } from './PacksSection';
import { CombinePanel, type CombinePanelProps } from './CombinePanel';
import type { SceneProps } from './SceneBrowser';
import type { RecentLook } from '../utils/recentLooks';
import { RecentStrip } from './RecentStrip';
import { PresetPicture } from './PresetPicture';
import { SHEET_HEADER } from '../utils/sheet';
import { getLookBlend } from '../utils/lookBlend';

const SceneBrowser = lazy(() => import('./SceneBrowser'));

interface Preset {
  id: string;
  name: string;
  data: unknown;
  folder?: string;
  // The picture or video it was saved with, kept on this device.
  clip?: ClipRef;
  // A built-in preset (the Rat Pack): load, share and open it, but it cannot be renamed, overwritten or deleted.
  builtin?: boolean;
}

// Kept minimal/local rather than importing firebase's User type here — this
// panel only ever reads these three fields.
interface AuthUser {
  email: string | null;
  displayName: string | null;
  isAnonymous: boolean;
}

const UNCATEGORIZED = 'Uncategorized';
const MANY_PRESETS = 24;
const isBuiltInFolder = (folder: string) => folder === RAT_PACK_FOLDER || folder === FRESH_LOOKS_FOLDER || PACK_FOLDERS.includes(folder);

/** What you saved, the looks that come with the app, making a new look out of others, and playing them one after another. */
type View = 'looks' | 'saved' | 'combine' | 'shows';
const VIEWS: { id: View; label: string }[] = [{ id: 'saved', label: 'Saved' }, { id: 'looks', label: 'Looks' }, { id: 'combine', label: 'Combine' }, { id: 'shows', label: 'Shows' }];
/** The tab it was on. The first time that is Saved, or Looks for someone who hasn't saved any. */
let lastView: View | null = null;

export interface PresetsPanelProps extends Omit<SceneProps, 'loadPreset' | 'getCurrentLook'> {
  combine: CombinePanelProps;
  openFullSize: () => void;
  // The settings of what is on screen now, for adding it to a saved show.
  getCurrentLook: () => unknown;
  pickRecentLook: (look: RecentLook) => void;
  isMobile: boolean;
  isPresetsDropdownOpen: boolean;
  openNewPresetSignal: number;
  savedPresets: Preset[];
  renamingPresetId: string | null;
  renamingPresetValue: string;
  folderNames: string[];
  setIsPresetsDropdownOpen: (open: boolean) => void;
  setRenamingPresetId: (id: string | null) => void;
  setRenamingPresetValue: (value: string) => void;
  loadPreset: (preset: Preset) => void;
  deletePreset: (id: string) => void;
  renamePreset: (id: string, newName: string) => void;
  updatePreset: (id: string) => void;
  savePresetWithName: (name: string) => void | Promise<void>;
  movePresetToFolder: (id: string, folder: string) => void;
  addFolder: (name: string) => void;
  renameFolder: (oldName: string, newName: string) => void;
  deleteFolder: (name: string) => void;
  authUser: AuthUser | null;
  isAnonymous: boolean;
  authBusy: boolean;
  authError: string;
  clearAuthError: () => void;
  signInWithEmail: (email: string, password: string) => void;
  signUpWithEmail: (email: string, password: string) => void;
  signOutUser: () => void;
  // Reports whether the "name this new preset" field is open, so the parent
  // can pause Auto Shuffle for that window — otherwise a running Auto
  // Shuffle keeps randomizing state out from under the user while they're
  // still typing the name, and the preset that gets saved doesn't match
  // what they saw when they clicked "+".
  onAddingPresetChange?: (isAdding: boolean) => void;
}

const PresetsPanelInner: React.FC<PresetsPanelProps> = (props) => {
  const {
  isMobile,
  openNewPresetSignal,
  savedPresets,
  renamingPresetId,
  renamingPresetValue,
  folderNames,
  setRenamingPresetId,
  setRenamingPresetValue,
  loadPreset,
  getCurrentLook,
  pickRecentLook,
  deletePreset,
  renamePreset,
  updatePreset,
  savePresetWithName,
  movePresetToFolder,
  addFolder,
  renameFolder,
  deleteFolder,
  authUser,
  isAnonymous,
  authBusy,
  authError,
  clearAuthError,
  signInWithEmail,
  signUpWithEmail,
  signOutUser,
  onAddingPresetChange,
  } = props;
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [view, setViewState] = useState<View>(() => wantedPresets() ?? (getLookBlend().from && getLookBlend().to ? 'combine' : lastView ?? (props.savedPresets.some(s => !s.builtin) ? 'saved' : 'looks')));
  useEffect(() => { if (wantedPresets()) lastView = wantedPresets(); arrived(); }, []);
  const setView = (v: View) => { lastView = v; setViewState(v); rootRef.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 }); };
  const [password, setPassword] = useState('');

  const submitEmailForm = () => {
    if (!email.trim() || !password) return;
    if (emailMode === 'signup') signUpWithEmail(email.trim(), password);
    else signInWithEmail(email.trim(), password);
  };

  const [newPresetName, setNewPresetName] = useState('');
  const [isAddingPreset, setIsAddingPreset] = useState(false);
  // Jump straight to the "new preset name" field when triggered externally
  // (the collapsed header's "+" button), instead of just landing on the tab
  // and leaving the user to find + click "Preset" themselves. Guarded to 0
  // so a normal tab-open (signal still at its initial value) doesn't also
  // auto-open the field.
  React.useEffect(() => {
    if (openNewPresetSignal > 0) { setIsAddingPreset(true); setView('saved'); }
  }, [openNewPresetSignal]);
  React.useEffect(() => {
    onAddingPresetChange?.(isAddingPreset);
  }, [isAddingPreset, onAddingPresetChange]);
  const playlist = usePlaylist();
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [renamingFolderValue, setRenamingFolderValue] = useState('');
  const [draggingPresetId, setDraggingPresetId] = useState<string | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [savedPresetId, setSavedPresetId] = useState<string | null>(null);

  const clipStaysHere = (preset: Preset) => {
    if (preset.clip) notify(`The ${preset.clip.kind === 'image' ? 'picture' : 'video'} stays on this device, so the link shows the look without it.`);
  };
  // Encode the preset's full state snapshot directly into the URL (no
  // backend round-trip — this app doesn't control its own Firestore
  // security rules from the client, so a new public collection can't be
  // assumed safe/readable by other users). Whoever opens the link gets the
  // exact same look via the ?preset= param handled in InteractiveGradient.
  const handleCopyLink = (preset: Preset) => {
    const encoded = shareParam(preset.data as Record<string, unknown>);
    const url = `${appAddress()}?preset=${encoded}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLinkId(preset.id);
    clipStaysHere(preset);
    setTimeout(() => setCopiedLinkId(prev => (prev === preset.id ? null : prev)), 2000);
  };

  // Same encoding as handleCopyLink, plus &display=1 — InteractiveGradient's
  // ?display=1 path renders with zero UI (see isFullyHidden's initial state),
  // and now (see IS_STANDALONE_DISPLAY there) self-drives every animated
  // gradient's clock as if Auto Mode were on, instead of sitting frozen
  // waiting for a live controller tab to broadcast updates. A real click
  // handler, not a keyboard shortcut, so window.open isn't popup-blocked
  // (see toggleDisplayWindow's comment in InteractiveGradient for why the
  // existing Display Link button avoids window.open entirely).
  const handleOpenStandalone = (preset: Preset) => {
    const encoded = shareParam(preset.data as Record<string, unknown>);
    const url = `${appAddress()}?display=1&preset=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    clipStaysHere(preset);
  };

  const handleUpdatePreset = (id: string) => {
    updatePreset(id);
    setSavedPresetId(id);
    setTimeout(() => setSavedPresetId(prev => (prev === id ? null : prev)), 1200);
  };

  const confirmAdd = async () => {
    const name = newPresetName.trim();
    setNewPresetName('');
    if (name) {
      // Keep isAddingPreset (and therefore the paused Auto Shuffle) true
      // through the actual async save, not just until the name is
      // submitted — otherwise Auto Shuffle could resume and randomize
      // state again while the Firestore write is still in flight.
      await savePresetWithName(name);
    }
    setIsAddingPreset(false);
  };

  const cancelAdd = () => {
    setIsAddingPreset(false);
    setNewPresetName('');
  };

  const confirmAddFolder = () => {
    if (newFolderName.trim()) {
      addFolder(newFolderName.trim());
    }
    setIsAddingFolder(false);
    setNewFolderName('');
  };

  const cancelAddFolder = () => {
    setIsAddingFolder(false);
    setNewFolderName('');
  };

  const handleLoadPreset = (preset: Preset) => {
    setIsAddingPreset(false);
    setNewPresetName('');
    loadPreset(preset);
  };

  const toggleFolder = (folder: string) => {
    setCollapsedFolders(prev => {
      const next = new Set(prev);
      if (next.has(folder)) next.delete(folder);
      else next.add(folder);
      return next;
    });
  };

  const commitFolderRename = (oldName: string) => {
    if (renamingFolderValue.trim() && renamingFolderValue.trim() !== oldName) {
      renameFolder(oldName, renamingFolderValue);
    }
    setRenamingFolder(null);
    setRenamingFolderValue('');
  };

  // Drag a preset row onto a folder header (or another preset within a
  // different folder) to move it there. Uses the native HTML5 DnD API —
  // dataTransfer carries the dragged preset's id so the actual move still
  // goes through movePresetToFolder's id-based lookup, same as the
  // folder-icon button, not any index-based shortcut.
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggingPresetId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragEnd = () => {
    setDraggingPresetId(null);
    setDragOverFolder(null);
  };

  const handleFolderDragOver = (e: React.DragEvent, folder: string) => {
    if (!draggingPresetId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverFolder !== folder) setDragOverFolder(folder);
  };

  const handleFolderDrop = (e: React.DragEvent, folder: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingPresetId;
    if (id) movePresetToFolder(id, folder === UNCATEGORIZED ? '' : folder);
    setDraggingPresetId(null);
    setDragOverFolder(null);
  };

  // Group presets by folder, preserving each folder's first-seen order;
  // Uncategorized always sorts last so named folders stay up top. Folders
  // with no presets in them yet (or any more) still show up, sourced from
  // folderNames, so they stay manageable instead of vanishing.
  const grouped = useMemo(() => {
    const groups = new Map<string, Preset[]>();
    folderNames.forEach(name => { if (!groups.has(name)) groups.set(name, []); });
    savedPresets.forEach((preset) => {
      const key = preset.folder?.trim() || UNCATEGORIZED;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(preset);
    });
    const folders = [...groups.keys()].sort((a, b) => {
      if (a === UNCATEGORIZED) return isBuiltInFolder(b) ? -1 : 1;
      if (b === UNCATEGORIZED) return isBuiltInFolder(a) ? 1 : -1;
      if (isBuiltInFolder(a) !== isBuiltInFolder(b)) return isBuiltInFolder(a) ? 1 : -1;
      return a.localeCompare(b);
    });
    return folders.map(folder => ({
      folder,
      items: [...groups.get(folder)!].sort((a, b) => a.name.localeCompare(b.name)),
    }));
  }, [savedPresets, folderNames]);

  // A long list starts with its folders closed — collapsedFolders can't just default to
  // "all of them" up front since folderNames/savedPresets arrive
  // asynchronously (Firestore/localStorage) and are empty on first render.
  // Runs once, the first time any folders actually show up, and never
  // again — so it doesn't fight a folder the user has since expanded, or
  // re-collapse everything each time a new folder is added later.
  const hasCollapsedOnLoad = useRef(false);
  useEffect(() => {
    if (hasCollapsedOnLoad.current || grouped.length === 0) return;
    hasCollapsedOnLoad.current = true;
    if (savedPresets.filter(s => !s.builtin).length > MANY_PRESETS) setCollapsedFolders(new Set(grouped.map(g => g.folder)));
  }, [grouped]);

  // Saved is only what is yours: the ready-made looks are under Looks. (Shows can use both.)
  const own = useMemo(() => grouped.map(g => ({ ...g, items: g.items.filter(s => !s.builtin) })).filter(g => g.items.length > 0 || !isBuiltInFolder(g.folder) && g.folder !== UNCATEGORIZED), [grouped]);
  const playButton = (folder: string) => {
    const isPlaying = playlist.folder === folder;
    return (
      <button
        type="button" onClick={() => (isPlaying ? stopPlaylist() : playFolder(folder))}
        title={isPlaying ? 'Stop the show' : `Play ${folder} as a show: each look in turn, ${playlist.hold} seconds each`}
        aria-label={isPlaying ? `Stop playing ${folder}` : `Play ${folder} as a show`}
        className={`flex items-center justify-center ${isMobile ? 'w-11 h-11' : 'w-6 h-6'} flex-shrink-0 transition-colors ${isPlaying ? 'text-white' : 'text-wav-text-3 hover:text-white'}`}
      >{isPlaying ? <Stop weight="fill" className="w-3.5 h-3.5" /> : <Play weight="regular" className="w-3.5 h-3.5" />}</button>
    );
  };

  const iconPad = isMobile ? 'px-2.5 py-3' : 'px-1.5 py-1';
  // Sign-in — anonymous sessions already save presets, but only in this browser; signing in with email lets the same presets follow you across devices.
  const account = (
      <div className="border-b border-wav-line-strong px-3 py-1.5">
        {authUser && !isAnonymous ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-wav-text-2 truncate">
              Signed in as <span className="text-white font-semibold">{authUser.displayName || authUser.email}</span>
            </span>
            <button
              onClick={signOutUser}
              className="flex items-center gap-1 text-[10px] text-wav-text-3 hover:text-white transition-colors flex-shrink-0"
              title="Sign out"
            >
              <SignOut weight="regular" className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {isMobile ? (
              <button onClick={() => setIsSignInOpen(o => !o)} aria-expanded={isSignInOpen} className="flex items-center justify-between min-h-[44px] text-[10px] text-white">
                Sign in to save presets across devices
                <CaretDown weight="regular" className={`w-3 h-3 transition-transform ${isSignInOpen ? '' : '-rotate-90'}`} />
              </button>
            ) : (
              <p className="text-[10px] text-wav-text-3 leading-snug">
                Login to save presets across devices.
              </p>
            )}
            {(!isMobile || isSignInOpen) && <div className="flex flex-col gap-1.5">
              <div className="flex gap-1 text-[10px]">
                <button
                  onClick={() => { setEmailMode('signin'); clearAuthError(); }}
                  className={`wav-choice px-2 py-0.5 transition-all ${emailMode === 'signin' ? 'wav-on' : 'text-wav-text-3 hover:text-white'}`}
                >
                  Sign in
                </button>
                <button
                  onClick={() => { setEmailMode('signup'); clearAuthError(); }}
                  className={`wav-choice px-2 py-0.5 transition-all ${emailMode === 'signup' ? 'wav-on' : 'text-wav-text-3 hover:text-white'}`}
                >
                  Sign up
                </button>
              </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full box-border px-2 py-1.5 text-[10px] bg-wav-field border border-wav-line rounded text-white placeholder-white/40 focus:outline-none focus:border-wav-line-strong"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') submitEmailForm(); }}
                  placeholder="Password"
                  className="w-full box-border px-2 py-1.5 text-[10px] bg-wav-field border border-wav-line rounded text-white placeholder-white/40 focus:outline-none focus:border-wav-line-strong"
                />
                <button
                  onClick={submitEmailForm}
                  disabled={authBusy || !email.trim() || !password}
                  className="px-3 py-1.5 text-[10px] bg-white text-black font-bold hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {emailMode === 'signup' ? 'Create account' : 'Sign in'}
                </button>
            </div>}
            {authError && (
              <p className="text-[10px] text-wav-error leading-snug">{authError}</p>
            )}
          </div>
        )}
      </div>
  );

  return (
    // No own card chrome (bg/border/rounded/overflow-hidden) here — this
    // renders inside ControlDrawer's own card now, which already provides
    // that surface. Used to double up into a visible card-in-a-card when
    // the drawer wrapped this component.
    <div ref={rootRef} className="w-full">
      {isMobile ? (
        <div role="group" aria-label="Presets sections" className="sticky z-10 -mx-1.5 flex h-11 bg-wav-surface border-b border-wav-line-strong" style={{ top: SHEET_HEADER }}>
          {VIEWS.map(v => (
            <button key={v.id} type="button" aria-pressed={v.id === view} onClick={() => setView(v.id)} className={`flex-1 text-[12px] font-semibold ${v.id === view ? 'wav-on' : 'text-white'}`}>{v.label}</button>
          ))}
        </div>
      ) : <div className="flex pt-1.5"><TabGrid<View> oneRow ariaLabel="Presets sections" value={view} onChange={setView} options={VIEWS} /></div>}
      {playlist.folder && (
        <div className="flex flex-col gap-1 border-b border-wav-line-strong px-3 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-wav-text-2 truncate">Playing <span className="text-white font-semibold">{playlist.folder}</span>{playlist.now ? ` · ${playlist.now}` : ''}</span>
            <button onClick={stopPlaylist} className="text-[10px] text-wav-text-3 hover:text-white transition-colors flex-shrink-0">Stop</button>
          </div>
          <span className="text-[10px] text-wav-text-3" title="How long each look is held">Hold each look</span>
          <ChoiceChips ariaLabel="Hold each look" options={PLAYLIST_HOLDS.map(n => ({ id: n, label: `${n}s`, title: `Holds each look for ${n} seconds` }))} value={playlist.hold} onChange={setPlaylistHold} />
          <ChoiceChips ariaLabel="Show order" options={PLAYLIST_ORDERS.map(o => ({ id: o.id, label: o.label, title: o.hint }))} value={playlist.order} onChange={setPlaylistOrder} />
        </div>
      )}
      {view === 'looks' && (
        <Suspense fallback={null}>
          <SceneBrowser {...props} inPanel onFullSize={props.openFullSize} loadPreset={handleLoadPreset} afterHeading={folder => (savedPresets.filter(s => s.folder === folder).length >= PLAYLIST_MIN_LOOKS ? playButton(folder) : null)} />
        </Suspense>
      )}
      {view === 'combine' && <CombinePanel {...props.combine} />}
      {!isMobile && view === 'saved' && <RecentStrip onPick={pickRecentLook} tile="w-16" className="px-3 py-2 border-b border-wav-line-strong" />}
      {view === 'shows' && <ShowsSection getCurrentLook={getCurrentLook} folders={grouped.map(g => ({ folder: g.folder, items: g.items.map(p => ({ name: p.name, data: p.data, builtin: p.builtin, clip: p.clip })) }))} />}
      {view === 'shows' && <PacksSection />}

      {view === 'saved' && (<>
      {/* Add row — a single "+" trigger with a small menu, or whichever
          input it opened. Merged from two always-visible rows into one so
          the list isn't permanently pushed down by two "new..." prompts. */}
      {isAddingFolder ? (
        <div className="flex items-center border-b border-wav-line-strong">
          <input
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmAddFolder();
              if (e.key === 'Escape') cancelAddFolder();
            }}
            placeholder="New folder name..."
            className="flex-1 min-w-0 px-3 py-1.5 text-[10px] bg-transparent text-white placeholder-white/60 focus:outline-none"
          />
          {newFolderName.trim() && (
            <button
              onClick={confirmAddFolder}
              className="wav-tap px-2 py-1.5 text-[10px] text-white hover:bg-wav-hover transition-colors flex-shrink-0 font-semibold"
            >
              Save
            </button>
          )}
          <button
            onClick={cancelAddFolder}
            className="wav-tap px-2 py-1.5 text-[10px] text-wav-text-3 hover:bg-wav-hover transition-colors flex-shrink-0"
          >
            ✕
          </button>
        </div>
      ) : isAddingPreset ? (
        <div className="flex items-center border-b border-wav-line-strong">
          <input
            autoFocus
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmAdd();
              if (e.key === 'Escape') cancelAdd();
            }}
            placeholder="New preset name..."
            className="flex-1 min-w-0 px-3 py-1.5 text-[10px] bg-transparent text-white placeholder-white/60 focus:outline-none"
          />
          {newPresetName.trim() && (
            <button
              onClick={confirmAdd}
              className="wav-tap px-2 py-1.5 text-[10px] text-white hover:bg-wav-hover transition-colors flex-shrink-0 font-semibold"
            >
              Save
            </button>
          )}
          <button
            onClick={cancelAdd}
            className="wav-tap px-2 py-1.5 text-[10px] text-wav-text-3 hover:bg-wav-hover transition-colors flex-shrink-0"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="flex items-stretch border-b border-wav-line-strong">
          <button
            onClick={() => setIsAddingPreset(true)} aria-label="New Preset"
            className="wav-choice flex items-center justify-center gap-1 flex-1 px-3 py-1.5 text-[10px] text-white hover:bg-wav-hover transition-colors font-semibold"
          >
            <Plus weight="regular" className="w-3.5 h-3.5" />
            Preset
          </button>
          <div className="w-px bg-wav-line-strong" />
          <button
            onClick={() => setIsAddingFolder(true)} aria-label="New Folder"
            className="wav-choice flex items-center justify-center gap-1 flex-1 px-3 py-1.5 text-[10px] text-white hover:bg-wav-hover transition-colors font-semibold"
          >
            <FolderPlus weight="regular" className="w-3.5 h-3.5" />
            Folder
          </button>
        </div>
      )}

      {/* Saved presets list, grouped by folder */}
      {own.length === 0 ? (
        !isAddingPreset && <p className={`px-3 py-6 text-center text-wav-text-2 ${isMobile ? 'text-[13px]' : 'text-[10px]'}`}>Nothing saved yet. Press Preset to keep the look on screen.</p>
      ) : (
        own.map(({ folder, items }) => {
          const isCollapsed = collapsedFolders.has(folder);
          const isUncategorized = folder === UNCATEGORIZED;
          const isDropTarget = dragOverFolder === folder;
          return (
            <div key={folder} className="border-t border-wav-line first:border-t-0">
              <div
                onDragOver={(e) => handleFolderDragOver(e, folder)}
                onDragLeave={() => setDragOverFolder(prev => prev === folder ? null : prev)}
                onDrop={(e) => handleFolderDrop(e, folder)}
                className={`flex items-center w-full group transition-colors ${isDropTarget ? 'bg-wav-active ring-1 ring-inset ring-white/40' : ''}`}
              >
                {renamingFolder === folder ? (
                  <input
                    autoFocus
                    value={renamingFolderValue}
                    onChange={(e) => setRenamingFolderValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitFolderRename(folder);
                      if (e.key === 'Escape') { setRenamingFolder(null); setRenamingFolderValue(''); }
                    }}
                    onBlur={() => commitFolderRename(folder)}
                    className="flex-1 min-w-0 px-3 py-1 text-[10px] text-wav-text-2 font-medium bg-wav-field text-white focus:outline-none"
                  />
                ) : (
                  <button
                    onClick={() => toggleFolder(folder)}
                    className={`flex items-center gap-1.5 flex-1 min-w-0 px-3 py-1 text-[10px] text-wav-text-2 font-medium hover:text-white hover:bg-wav-hover transition-colors ${isMobile ? 'min-h-[44px]' : ''}`}
                  >
                    <FolderSimple weight="regular" className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="flex-1 text-left truncate">{folder}</span>
                    <span className="text-wav-text-3">{items.length}</span>
                    <CaretDown weight="regular" className={`w-3 h-3 flex-shrink-0 transition-transform ${isCollapsed ? '-rotate-90' : ''}`} />
                  </button>
                )}
                {items.length >= PLAYLIST_MIN_LOOKS && renamingFolder !== folder && playButton(folder)}
                {!isUncategorized && !isBuiltInFolder(folder) && renamingFolder !== folder && (
                  <div className={`flex items-center transition-opacity flex-shrink-0 ${isMobile ? 'opacity-60' : 'opacity-0 group-hover:opacity-100'}`}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setRenamingFolder(folder); setRenamingFolderValue(folder); }}
                      className={`${iconPad} text-wav-text-3 hover:text-wav-text-2 hover:bg-wav-hover transition-colors flex-shrink-0`}
                      title="Rename folder"
                      aria-label="Rename folder"
                    >
                      <PencilSimple weight="regular" className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteFolder(folder); }}
                      className={`${iconPad} text-wav-text-3 hover:text-wav-error hover:bg-wav-hover transition-colors flex-shrink-0`}
                      title="Delete folder (presets move to Uncategorized)"
                      aria-label="Delete folder (presets move to Uncategorized)"
                    >
                      <Minus weight="regular" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              {!isCollapsed && items.map((preset) => (
                <div
                  key={preset.id}
                  draggable={renamingPresetId !== preset.id && !preset.builtin}
                  onDragStart={(e) => handleDragStart(e, preset.id)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center w-full group border-t border-wav-line cursor-grab active:cursor-grabbing ${draggingPresetId === preset.id ? 'opacity-40' : ''}`}
                >
                  {renamingPresetId === preset.id ? (
                    <input
                      autoFocus
                      value={renamingPresetValue}
                      onChange={(e) => setRenamingPresetValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { renamePreset(preset.id, renamingPresetValue); setRenamingPresetId(null); }
                        if (e.key === 'Escape') setRenamingPresetId(null);
                      }}
                      onBlur={() => { if (renamingPresetValue.trim()) renamePreset(preset.id, renamingPresetValue); setRenamingPresetId(null); }}
                      className="flex-1 px-3 py-1 text-[10px] bg-wav-field text-white focus:outline-none"
                    />
                  ) : (
                    <button
                      onClick={() => handleLoadPreset(preset)}
                      onDoubleClick={preset.builtin ? undefined : (e) => { e.stopPropagation(); setRenamingPresetId(preset.id); setRenamingPresetValue(preset.name); }}
                      title={preset.builtin ? 'Click to load. Load it, change it, then save it as a new preset to keep your own version.' : 'Click to load, double-click to rename'}
                      className={`flex-1 min-w-0 text-[10px] text-white hover:bg-wav-hover text-left transition-colors flex items-center ${isMobile ? 'gap-3 pl-1.5 py-1 min-h-[48px]' : 'gap-2 pl-3 pr-1 py-0.5'}`}
                    >
                      <PresetPicture id={preset.id} data={preset.data} className={isMobile ? 'w-16' : 'w-10'} />
                      {preset.clip && (() => {
                        const ClipIcon = preset.clip.kind === 'image' ? ImageIcon : FilmStrip;
                        return <ClipIcon weight="regular" aria-label={preset.clip.kind === 'image' ? 'With a picture' : 'With a video'} className="shrink-0 w-3 h-3 text-wav-text-3" />;
                      })()}
                      <span className="min-w-0 truncate">{preset.name}</span>
                    </button>
                  )}
                  <div className={`flex items-center transition-opacity flex-shrink-0 ${copiedLinkId === preset.id ? 'opacity-100' : isMobile ? 'opacity-60' : 'opacity-0 group-hover:opacity-100'}`}>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleCopyLink(preset); }}
                    className={`${iconPad} hover:bg-wav-hover transition-colors flex-shrink-0 ${copiedLinkId === preset.id ? 'text-wav-ok' : 'text-wav-text-3 hover:text-wav-text-2'}`}
                    title={copiedLinkId === preset.id ? 'Link copied!' : 'Copy shareable link'}
                    aria-label={copiedLinkId === preset.id ? 'Link copied!' : 'Copy shareable link'}
                  >
                    {copiedLinkId === preset.id
                      ? <Check weight="bold" className="w-3.5 h-3.5" />
                      : <LinkSimple weight="regular" className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleOpenStandalone(preset); }}
                    className={`${iconPad} text-wav-text-3 hover:text-wav-text-2 hover:bg-wav-hover transition-colors flex-shrink-0`}
                    title="Open as standalone player (new window, no controls, self-animating)"
                    aria-label="Open as standalone player"
                  >
                    <MonitorPlay weight="regular" className="w-3.5 h-3.5" />
                  </button>
                  {!preset.builtin && (<button
                    onClick={(e) => { e.stopPropagation(); handleUpdatePreset(preset.id); }}
                    className={`${iconPad} hover:bg-wav-hover transition-colors flex-shrink-0 ${savedPresetId === preset.id ? 'text-wav-ok' : 'text-wav-text-3 hover:text-wav-text-2'}`}
                    title={savedPresetId === preset.id ? 'Saved!' : 'Save current settings to this preset'}
                    aria-label={savedPresetId === preset.id ? 'Saved!' : 'Save current settings to this preset'}
                  >
                    {savedPresetId === preset.id
                      ? <Check weight="bold" className="w-3.5 h-3.5" />
                      : <FloppyDisk weight="regular" className="w-3.5 h-3.5" />}
                  </button>)}
                  {!preset.builtin && (<button
                    onClick={(e) => { e.stopPropagation(); deletePreset(preset.id); }}
                    className={`${iconPad} text-wav-text-3 hover:text-wav-error hover:bg-wav-hover transition-colors flex-shrink-0`}
                    title="Delete preset"
                    aria-label="Delete preset"
                  >
                    <Minus weight="regular" className="w-3.5 h-3.5" />
                  </button>)}
                  </div>
                </div>
              ))}
            </div>
          );
        })
      )}
      {account}
      </>)}
    </div>
  );
};

export const PresetsPanel = React.memo(PresetsPanelInner);
