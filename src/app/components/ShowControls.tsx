import { useEffect, useState } from 'react';

const STAYS_MS = 2500;

/** The way back to the controls in the plugin, where the music program may keep Esc and H for itself. Appears when the pointer moves. */
export function ShowControls({ onShow }: { onShow: () => void }) {
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    let id = 0;
    const seen = () => { setIsSeen(true); window.clearTimeout(id); id = window.setTimeout(() => setIsSeen(false), STAYS_MS); };
    const keys = (e: KeyboardEvent) => { if (e.key === 'Escape') onShow(); };
    window.addEventListener('pointermove', seen);
    window.addEventListener('keydown', keys);
    return () => { window.clearTimeout(id); window.removeEventListener('pointermove', seen); window.removeEventListener('keydown', keys); };
  }, [onShow]);
  return (
    <button
      type="button"
      onClick={onShow}
      className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 text-[11px] font-semibold bg-white text-black rounded transition-opacity focus-visible:opacity-100 ${isSeen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
    >Show controls</button>
  );
}
