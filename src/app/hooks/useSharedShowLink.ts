import { useEffect } from 'react';
import { showFromParam } from '../utils/showShare';
import { importShow, getShow } from './useShows';
import { notify } from '../utils/notify';

// Opens a ?show= link once on mount: the show is added to this device's list (Presets, Shows) and the parameter is removed from the
// address bar so a reload does not add it again. It is never played by itself.
export function useSharedShowLink(): void {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('show');
    if (!encoded) return;
    try {
      const id = importShow(showFromParam(encoded));
      const show = getShow(id);
      notify(show ? `Added the show "${show.name}" (${show.steps.length} looks). Find it in Presets, Shows.` : 'That show link could not be added');
    } catch { notify('That show link could not be opened'); }
    params.delete('show');
    const q = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${q ? `?${q}` : ''}`);
  }, []);
}
