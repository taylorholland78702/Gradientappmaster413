import { useEffect, useRef } from 'react';
import { editedPart, IS_PLUGIN, onHostLook, savedHostLook, sendHostLook } from '../utils/pluginHost';
import type { PresetData } from './usePresets';

const EVERY_MS = 500;

/** In the plugin, the look is saved with the song: put back when it opens, and kept up to date while it is open. */
export function usePluginLook(p: { getLook: () => object; applyLook: (look: PresetData) => void }) {
  const latest = useRef(p);
  latest.current = p;
  useEffect(() => {
    if (!IS_PLUGIN) return;
    const put = (look: Record<string, unknown>) => latest.current.applyLook(look as PresetData);
    const saved = savedHostLook();
    if (saved) put(saved);
    const stopListening = onHostLook(look => { put(look); edited = null; });
    let sent = '', edited: string | null = null;
    const id = window.setInterval(() => {
      const look = latest.current.getLook(), json = JSON.stringify(look);
      if (json === sent) return;
      const now = editedPart(look);
      sendHostLook(json, edited !== null && now !== edited);
      sent = json; edited = now;
    }, EVERY_MS);
    return () => { window.clearInterval(id); stopListening(); };
  }, []);
}
