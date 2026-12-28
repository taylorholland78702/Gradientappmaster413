import { useState, useEffect, useRef } from 'react';
import { shuffleLearning } from '../utils/shuffleLearning';
import { getFirebase } from '../../firebase';
import { notify } from '../utils/notify';
import { releaseLayerFiles } from '../utils/layerFiles';
import { asClipRef, hasClipToKeep, keepCurrentClip, lookUsesPicture, releaseClip, type ClipRef } from '../utils/clipStore';
import { PICTURE_GRADIENTS } from '../constants/pictureGradients';
import { ANON, editSync, mergePresets, readSync } from '../utils/presetSync';
import { removePicture, setPicture } from '../utils/lookPictures';
import { lookSignature } from '../constants/readyLooks';
import type { Snapshot } from './snapshotTypes';

// Firestore is loaded lazily — presets already work fully offline via
// localStorage below, so nothing in this file needs the ~470KB Firebase SDK
// on first paint. Loaded once and reused; a failed load (offline) is tried
// again next time.
async function loadFirestore() {
  const [{ db, auth }, mod] = await Promise.all([getFirebase(), import('firebase/firestore')]);
  return { db, auth, ...mod };
}
let firestoreOnce: ReturnType<typeof loadFirestore> | null = null;
const firestore = () => (firestoreOnce ??= loadFirestore().catch(err => { firestoreOnce = null; throw err; }));

export interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

// A preset is now a full app-state snapshot (the same shape produced by
// InteractiveGradient's buildSnapshot/applySnapshot, used for undo/redo) —
// every gradient/effect parameter, not just the ~20 fields from before most
// of the app's sliders existed. Left loose here since this hook doesn't need
// to know the exact shape, only that it's a JSON-serializable object.
export type PresetData = Snapshot;

export interface SavedPreset {
  // Stable identity, independent of array position — the Firestore doc ID.
  // Presets saved before this field existed get one assigned on first load
  // (see the migration in the load effect below).
  id: string;
  name: string;
  data: PresetData;
  // Free-text folder tag for grouping in the Presets panel. Presets saved
  // before this field existed simply have no folder and show under
  // "Uncategorized" — no migration needed since it's optional.
  folder?: string;
  // The picture or video it was saved with. Only a reference: the file stays on this device (utils/clipStore.ts).
  clip?: ClipRef;
}

// applySnapshot's own `??`/`||` fallbacks only cover a field being missing
// (null/undefined) — they let a field that's *present but garbage* (NaN,
// Infinity, from a hand-edited or partially-corrupted preset) straight
// through, which can throw later during React's render pass or the canvas
// draw loop, well outside loadPreset's own try/catch below (that call stack
// has already returned by the time the throw happens). Stripping non-finite
// numbers here — before they ever reach applySnapshot — turns them back
// into "missing", so the existing fallbacks handle them the normal way.
function sanitizePresetData(data: unknown): unknown {
  if (Array.isArray(data)) return data.map(sanitizePresetData);
  if (data === null || typeof data !== 'object') return data;
  const out: PresetData = {};
  for (const [key, value] of Object.entries(data as PresetData)) {
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    out[key] = sanitizePresetData(value);
  }
  return out;
}

export interface UsePresetsParams {
  getCurrentState: () => PresetData;
  applyPresetData: (data: PresetData) => void;
  // A small picture of what is on screen, or null when there is none to take.
  takePicture?: () => string | null;
  // The signed-in Firebase Auth uid (anonymous or permanent) to load/save
  // presets under — owned by useAuth, not this hook. Changes when the user
  // signs in/links a permanent account or signs out, at which point this
  // hook re-fetches presets for the new uid.
  uid: string | null;
}

const genId = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// localStorage has a hard ~5-10MB per-origin quota shared with everything
// else this app stores there (rated results, etc.), and full-state preset
// snapshots add up. Every write used to be unguarded — a QuotaExceededError
// threw silently after React state had already been updated, so the UI kept
// showing the preset as "saved" while the persisted copy silently never
// wrote, and it vanished on next reload. This surfaces that failure instead
// of hiding it.
function safeSetLocalStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.error(`Failed to persist ${key} to localStorage:`, err);
    notify(
      "Couldn't save — your browser's local storage is full. " +
      'Try deleting a few old presets (or rated results) and saving again.'
    );
    return false;
  }
}

function safeGetLocalStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function usePresets(params: UsePresetsParams) {
  const { getCurrentState, applyPresetData, takePicture, uid } = params;

  // State
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  // The list as it is now, for work that had to wait (a clip being stored, the cloud answering). Changed only through commitPresets.
  const savedPresetsRef = useRef(savedPresets);
  const commitPresets = (list: SavedPreset[]) => {
    savedPresetsRef.current = list;
    setSavedPresets(list);
    safeSetLocalStorage('gradientPresets', JSON.stringify(list));
  };
  // When each preset was last changed here, counted in changes. Tells an answer from the cloud that is already out of date.
  const changeCount = useRef(0);
  const changedAt = useRef(new Map<string, number>());
  const markChanged = (id: string) => { const n = ++changeCount.current; changedAt.current.set(id, n); return n; };
  const [syncRound, setSyncRound] = useState(0);
  // Keyed by stable preset id, not array position — the array's order isn't
  // guaranteed stable (see the load effect below: localStorage's order and
  // Firestore's order can differ, and Firestore's async fetch can replace
  // the array between when a row renders and when a button on it is
  // clicked). An index captured in a click handler's closure could end up
  // pointing at a different preset than the one the user actually clicked;
  // this bit us for real once already (a preset was deleted by accident).
  const [renamingPresetId, setRenamingPresetId] = useState<string | null>(null);
  const [renamingPresetValue, setRenamingPresetValue] = useState('');
  const [isPresetsDropdownOpen, setIsPresetsDropdownOpen] = useState(false);
  // Incremented (never just toggled — a click while the panel is already
  // open and the field already showing still needs to re-trigger it) each
  // time something wants to jump straight to the "new preset name" input
  // instead of just opening the Presets tab, e.g. the collapsed header's "+"
  // button. PresetsPanel watches this via an effect.
  const [openNewPresetSignal, setOpenNewPresetSignal] = useState(0);
  // Explicit list of folder names — kept separate from the folder tags on
  // individual presets so an empty folder (just created, or emptied out by
  // moving its last preset elsewhere) still shows up and can be renamed or
  // deleted rather than silently disappearing.
  const [folderNames, setFolderNames] = useState<string[]>([]);

  // Load presets — localStorage first (reliable), then Firebase (sync).
  // Presets from before `id` existed get one assigned here so every
  // subsequent save/delete/rename can target its own doc directly instead
  // of the old "wipe the whole collection and rewrite it by array index"
  // approach, which raced with itself once there were enough presets that
  // the rewrite took long enough for another action to land mid-flight.
  //
  // Re-runs whenever `uid` changes — not just on mount — since sign-in/
  // sign-out/account-linking (see useAuth) switches which Firestore
  // collection presets live under without remounting this hook.
  const loadedLocal = useRef(false);
  useEffect(() => {
    const migrate = (list: SavedPreset[]): SavedPreset[] =>
      list.map(p => (p.id ? p : { ...p, id: genId() }));

    // Once only: after that the list on screen is the newest there is (storage may have been too full to take the last save).
    const local = loadedLocal.current ? null : safeGetLocalStorage('gradientPresets');
    if (local) {
      try {
        commitPresets(migrate(JSON.parse(local)));
      } catch (err) {
        // Was dev-only console.warn — in production, a corrupted
        // gradientPresets entry (partial write, manual localStorage edit,
        // an extension) made every saved preset vanish with zero
        // indication anything went wrong. Surfacing it doesn't recover the
        // data, but at least tells the user what happened instead of just
        // "my presets are all gone" with no explanation.
        console.error('Failed to parse stored gradientPresets:', err);
        notify(
          "Couldn't load your saved presets — the saved data looks corrupted. " +
          "They haven't been deleted, but can't be read right now."
        );
      }
    }
    const localFolders = loadedLocal.current ? null : safeGetLocalStorage('gradientPresetFolders');
    if (localFolders) {
      try { setFolderNames(JSON.parse(localFolders)); } catch (err) {
        if (import.meta.env.DEV) console.warn('Failed to parse stored gradientPresetFolders:', err);
      }
    }
    loadedLocal.current = true;

    if (!uid) return;
    let cancelled = false;

    (async () => {
      const { db, auth, collection, doc, getDoc, getDocsFromServer } = await firestore();
      const before = changeCount.current;
      // From the server, never from the SDK's own memory: offline that answers with an empty or partial list.
      const snap = await getDocsFromServer(collection(db, 'users', uid, 'presets'));
      if (cancelled || auth.currentUser?.uid !== uid) return;
      const cloud = migrate(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SavedPreset));
      const me = auth.currentUser.isAnonymous ? ANON : uid;
      const { presets, send, remove } = mergePresets({
        local: savedPresetsRef.current, cloud, sync: readSync(), me,
        changed: id => (changedAt.current.get(id) ?? 0) > before,
      });
      editSync(s => { cloud.forEach(p => { s.owner[p.id] = me; }); });
      commitPresets(presets);
      send.forEach(p => { void sendPreset(p); });
      remove.forEach(id => { void removeFromCloud(id); });

      const folderDoc = await getDoc(doc(db, 'users', uid, 'meta', 'presetFolders'));
      const fromFirestoreFolders: string[] = folderDoc.exists() ? (folderDoc.data().names ?? []) : [];
      setFolderNames(prev => {
        // Union with whatever's already showing (localStorage) rather than
        // replacing outright, same reasoning as the presets merge above.
        const merged = [...new Set([...prev, ...fromFirestoreFolders])];
        safeSetLocalStorage('gradientPresetFolders', JSON.stringify(merged));
        return merged;
      });
    })().catch(err => { console.warn('Presets were not synced this time:', err); });
    return () => { cancelled = true; };
  }, [uid, syncRound]);

  // Back online: send what is waiting, and fetch what was missed.
  useEffect(() => {
    const again = () => setSyncRound(n => n + 1);
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, []);

  // Writes one preset to the cloud. Only that doc — no read-modify-write of the whole collection, so saves, renames and deletes in
  // flight together can't undo each other. Until the cloud confirms it, the preset stays marked as unsent and the next load tries again.
  // Never awaited by the caller: offline, the answer may not come at all.
  const sendPreset = async (preset: SavedPreset) => {
    const at = markChanged(preset.id);
    editSync(s => { s.pending[preset.id] = true; delete s.deleted[preset.id]; });
    try {
      const { db, auth, collection, doc, setDoc } = await firestore();
      const user = auth.currentUser;
      if (!user) return;
      const me = user.isAnonymous ? ANON : user.uid;
      const owner = readSync().owner[preset.id];
      // Another account's preset, changed while signed out of it: it waits for that account.
      if (owner && owner !== me && owner !== ANON) return;
      // Firestore rejects `undefined` field values, so those keys are left out.
      const payload = Object.fromEntries(Object.entries(preset).filter(([, v]) => v !== undefined));
      await setDoc(doc(collection(db, 'users', user.uid, 'presets'), preset.id), payload);
      editSync(s => {
        // A newer change is still on its way, or it was deleted meanwhile.
        if (changedAt.current.get(preset.id) !== at) return;
        s.owner[preset.id] = me; delete s.pending[preset.id];
      });
    } catch (err) { console.warn('Preset not sent to the cloud yet:', err); }
  };
  const removeFromCloud = async (id: string) => {
    const at = markChanged(id);
    try {
      const { db, auth, collection, doc, deleteDoc } = await firestore();
      const user = auth.currentUser;
      if (!user) return;
      const owner = readSync().deleted[id];
      if (owner && owner !== ANON && owner !== user.uid) return;
      await deleteDoc(doc(collection(db, 'users', user.uid, 'presets'), id));
      if (changedAt.current.get(id) === at) editSync(s => { delete s.deleted[id]; delete s.owner[id]; });
    } catch (err) { console.warn('Preset not removed from the cloud yet:', err); }
  };

  // Any folder tag present on a preset but missing from the explicit
  // folderNames list (e.g. data saved before folder management existed)
  // should still show up as a manageable folder rather than a dangling tag.
  const allFolderNames = [...new Set([
    ...folderNames,
    ...savedPresets.map(p => p.folder).filter((f): f is string => !!f),
  ])];

  const persistFolderNames = async (names: string[]) => {
    setFolderNames(names);
    safeSetLocalStorage('gradientPresetFolders', JSON.stringify(names));
    const { db, auth, doc, setDoc } = await firestore();
    if (auth.currentUser) {
      await setDoc(doc(db, 'users', auth.currentUser.uid, 'meta', 'presetFolders'), { names });
    }
  };

  // Save preset
  const savePreset = async () => {
    if (!presetName.trim()) {
      notify('Please enter a preset name');
      return;
    }
    await savePresetWithName(presetName.trim());
    setPresetName('');
    setIsPresetModalOpen(false);
  };

  const savePresetWithName = async (name: string) => {
    if (!name.trim()) return;
    // Saving a look is the strongest sign it was wanted.
    shuffleLearning.like(1);
    const data = getCurrentState();
    const picture = takePicture?.();
    const clip = hasClipToKeep() && lookUsesPicture(data, PICTURE_GRADIENTS) ? await keepCurrentClip() : undefined;
    const preset: SavedPreset = { id: genId(), name: name.trim(), data, ...(clip ? { clip } : {}) };
    const newPresets = [...savedPresetsRef.current, preset];
    if (picture) setPicture(preset.id, { url: picture, of: lookSignature(data) });
    commitPresets(newPresets);
    void sendPreset(preset);
  };

  // Load preset. applyPresetData had no error handling — a malformed
  // preset.data (corrupted localStorage, a preset saved before a field was
  // removed/renamed) could throw synchronously and fall through to the
  // top-level ErrorBoundary, which silently remounts for 300ms with no
  // message; if the offending preset was still selected after remounting,
  // that could repeat indefinitely with no way for the user to know what's
  // wrong. Catching it here means a bad preset just fails to load instead.
  const loadPreset = (preset: SavedPreset) => {
    try {
      applyPresetData(sanitizePresetData(preset.data) as PresetData);
    } catch (err) {
      console.error('Failed to load preset:', err);
      notify(`Couldn't load "${preset.name}" — this preset's data looks corrupted.`);
      return;
    }
    setIsPresetModalOpen(false);
  };

  // Delete preset — keyed by stable id, not array position (see the note
  // by renamingPresetId above for why position isn't safe to use here).
  // Firestore's deleteDoc has no undo, so this is a hard confirm, not a
  // dismissible toast — a real preset was lost to a bug that triggered
  // this path without any user-visible delete click, so the confirmation
  // is the actual safety net now, not just UX friction.
  const deletePreset = async (id: string) => {
    const target = savedPresetsRef.current.find(p => p.id === id);
    if (!target) return;
    if (!window.confirm(`Delete preset "${target.name}"? This can't be undone.`)) return;
    const newPresets = savedPresetsRef.current.filter(p => p.id !== id);
    commitPresets(newPresets);
    void releaseClip(asClipRef(target.clip));
    releaseLayerFiles(target.data);
    removePicture(id);
    // Deleting another account's preset while signed out of it only takes it off this device. Its own cloud copy is left alone.
    const owner = readSync().owner[id] ?? '';
    const foreign = !!uid && !!owner && owner !== ANON && owner !== uid;
    markChanged(id);
    editSync(s => { delete s.pending[id]; if (foreign) delete s.owner[id]; else s.deleted[id] = owner; });
    if (!foreign) void removeFromCloud(id);
  };

  // Rename preset
  const renamePreset = async (id: string, newName: string) => {
    if (!newName.trim()) return;
    const target = savedPresetsRef.current.find(p => p.id === id);
    if (!target) return;
    const updated = { ...target, name: newName.trim() };
    const newPresets = savedPresetsRef.current.map(p => p.id === id ? updated : p);
    commitPresets(newPresets);
    void sendPreset(updated);
  };

  // Update preset
  const updatePreset = async (id: string) => {
    const before = savedPresetsRef.current.find(p => p.id === id);
    if (!before) return;
    const data = getCurrentState();
    const picture = takePicture?.();
    const oldClip = asClipRef(before.clip);
    const clip = (hasClipToKeep() || oldClip) && lookUsesPicture(data, PICTURE_GRADIENTS) ? await keepCurrentClip(oldClip) : undefined;
    // Storing a clip takes a moment: work from the list as it is now, in case the preset was renamed or deleted meanwhile.
    const existing = savedPresetsRef.current.find(p => p.id === id);
    if (!existing) { void releaseClip(clip); return; }
    if (picture) setPicture(id, { url: picture, of: lookSignature(data) });
    const { clip: _old, ...rest } = existing;
    const updated: SavedPreset = { ...rest, data, ...(clip ? { clip } : {}) };
    const newPresets = savedPresetsRef.current.map(p => p.id === id ? updated : p);
    commitPresets(newPresets);
    if (oldClip && oldClip.id !== clip?.id) void releaseClip(oldClip);
    releaseLayerFiles(before.data);
    void sendPreset(updated);
  };

  // Move preset into a folder (empty/whitespace-only clears it back to Uncategorized)
  const movePresetToFolder = async (id: string, folder: string) => {
    const existing = savedPresetsRef.current.find(p => p.id === id);
    if (!existing) return;
    const trimmed = folder.trim();
    const updated: SavedPreset = { ...existing, folder: trimmed || undefined };
    const newPresets = savedPresetsRef.current.map(p => p.id === id ? updated : p);
    commitPresets(newPresets);
    void sendPreset(updated);
    if (trimmed && !folderNames.includes(trimmed)) {
      await persistFolderNames([...folderNames, trimmed]);
    }
  };

  // Create an empty folder — shows up in the panel immediately, before any
  // preset is moved into it.
  const addFolder = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || allFolderNames.includes(trimmed)) return;
    await persistFolderNames([...folderNames, trimmed]);
  };

  // Rename a folder — relabels the folder itself and every preset tagged
  // with it. Id-based, like every other preset write here, so a mid-flight
  // reorder can't cause it to touch the wrong preset.
  const renameFolder = async (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    const affected = savedPresetsRef.current.filter(p => p.folder === oldName);
    const newPresets = savedPresetsRef.current.map(p => p.folder === oldName ? { ...p, folder: trimmed } : p);
    commitPresets(newPresets);
    affected.forEach(p => { void sendPreset({ ...p, folder: trimmed }); });
    await persistFolderNames(folderNames.filter(f => f !== oldName).concat(trimmed));
  };

  // Delete a folder — this only ever clears the folder tag on its presets
  // (they land back in Uncategorized), never the presets themselves. After
  // the earlier incident where an indexing bug deleted real presets, this
  // function deliberately has no code path that can call deletePreset or
  // deleteDoc on a presets/* document.
  const deleteFolder = async (name: string) => {
    if (!window.confirm(`Delete folder "${name}"? Its presets will move to Uncategorized — they won't be deleted.`)) return;
    const affected = savedPresetsRef.current.filter(p => p.folder === name);
    const newPresets = savedPresetsRef.current.map(p => {
      if (p.folder !== name) return p;
      const { folder, ...rest } = p;
      return rest;
    });
    commitPresets(newPresets);
    affected.forEach(({ folder: _folder, ...rest }) => { void sendPreset(rest); });
    await persistFolderNames(folderNames.filter(f => f !== name));
  };

  return {
    // State
    isPresetModalOpen, setIsPresetModalOpen,
    presetName, setPresetName,
    savedPresets,
    renamingPresetId, setRenamingPresetId,
    renamingPresetValue, setRenamingPresetValue,
    isPresetsDropdownOpen, setIsPresetsDropdownOpen,
    openNewPresetSignal, setOpenNewPresetSignal,
    folderNames: allFolderNames,
    // Functions
    savePreset,
    savePresetWithName,
    loadPreset,
    deletePreset,
    renamePreset,
    updatePreset,
    movePresetToFolder,
    addFolder,
    renameFolder,
    deleteFolder,
  };
}
