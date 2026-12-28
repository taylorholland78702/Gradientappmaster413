import { useCallback, useEffect, useRef, type SetStateAction } from 'react';
import { IS_DISPLAY_MODE } from '../constants/displayMode';
import { IS_PLUGIN } from '../utils/pluginHost';

// "Go fullscreen": the whole page goes fullscreen and the controls hide, in one step. Doing it again, or pressing Esc, brings the
// controls back. The page element (not the canvas box) is made fullscreen so the popouts, which render at the page level, still work.
// Where the browser has no fullscreen (iPhone Safari), it just hides the controls, which is still the clean view.
export interface UseFullscreenModeParams {
  setIsControlsVisible: (value: SetStateAction<boolean>) => void;
  isControlsVisible: boolean;
}

const fullscreenElement = (): Element | null => document.fullscreenElement ?? (document as unknown as { webkitFullscreenElement?: Element | null }).webkitFullscreenElement ?? null;

export function useFullscreenMode({ setIsControlsVisible, isControlsVisible }: UseFullscreenModeParams): () => void {
  // True while the controls are hidden by this mode, so leaving it (Esc or the toggle) shows them again and nothing else.
  const hidByMode = useRef(false);
  // Pressing and holding the picture (or H) can bring the controls back without going through this mode. With no real
  // fullscreen to leave (iPhone), that has already ended it, so the next press must enter again.
  const visibleRef = useRef(isControlsVisible);
  visibleRef.current = isControlsVisible;

  useEffect(() => {
    const onChange = () => {
      if (!fullscreenElement() && hidByMode.current) {
        hidByMode.current = false;
        setIsControlsVisible(true);
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, [setIsControlsVisible]);

  return useCallback(() => {
    if (IS_DISPLAY_MODE) return;
    const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
    if (fullscreenElement() || (hidByMode.current && !visibleRef.current)) {
      // Leave: the fullscreenchange listener shows the controls; with no fullscreen to leave (iPhone) show them here.
      const leaving = fullscreenElement();
      if (leaving) { try { void (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.()); } catch { /* already out */ } }
      else { hidByMode.current = false; setIsControlsVisible(true); }
      return;
    }
    hidByMode.current = true;
    setIsControlsVisible(false);
    // Inside a plugin's window there is no screen to fill: the clean view fills the window.
    if (IS_PLUGIN) return;
    try {
      const p = root.requestFullscreen?.() ?? root.webkitRequestFullscreen?.();
      // Refused (a browser policy or a blocked frame): the controls stay hidden, which is the clean view; the toggle shows them again.
      if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => { /* stay in the hidden-controls view */ });
    } catch { /* same as above */ }
  }, [setIsControlsVisible]);
}
