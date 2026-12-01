import { useSyncExternalStore } from 'react';
import { TabGrid } from './choice';
import { LAYER_LAYOUTS, hasTabPicture, onTabLayerChange, setTabLayerLayout, tabLayer, type LayerLayout } from '../utils/tabLayer';

// The Audio panel's "Tab picture" row: show the shared tab (for example the app making the sound) as a layer over the artwork.
// Picking a layout opens the browser's share picker straight away, because the picture only comes with a share that asked for it.
export function TabPictureControls() {
  const layout = useSyncExternalStore(onTabLayerChange, () => tabLayer.layout);
  const hasPicture = useSyncExternalStore(onTabLayerChange, hasTabPicture);
  const choose = (l: LayerLayout) => {
    setTabLayerLayout(l);
    if (l !== 'off' && !hasTabPicture()) tabLayer.share?.();
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] text-wav-text-2 font-medium" title="Show the shared tab as a layer over the artwork, and in recordings">Tab picture</span>
      <TabGrid ariaLabel="Tab picture" value={layout} onChange={(v: LayerLayout) => choose(v)} options={LAYER_LAYOUTS.map(o => ({ id: o.id, label: o.label, title: o.title }))} />
      {layout !== 'off' && !hasPicture && (
        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => tabLayer.share?.()}
            className="w-full px-2 py-1.5 text-[10px] text-white bg-wav-field hover:bg-wav-hover border border-wav-line transition-all"
            title="Opens the browser's share picker. Choose the tab and tick Share tab audio."
          >
            Share a tab…
          </button>
          <p className="text-[10px] text-wav-text-3">Pick the tab (for example Gossamer) and tick Share tab audio. Its picture and sound come in together.</p>
        </div>
      )}
      {layout !== 'off' && hasPicture && (
        <p className="text-[10px] text-wav-text-3">{layout === 'split' ? 'Showing the shared tab. Split needs the 4:5 shape (Save & share, Record shape); other shapes show Inset.' : 'Showing the shared tab.'}</p>
      )}
    </div>
  );
}
