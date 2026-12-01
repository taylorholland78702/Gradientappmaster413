import { useSyncExternalStore } from 'react';
import { TabGrid } from './choice';
import { LAYER_LAYOUTS, hasTabPicture, onTabLayerChange, setTabLayerLayout, tabLayer, type LayerLayout } from '../utils/tabLayer';

// The Audio panel's "Tab picture" row: show the shared tab (for example the app making the sound) as a layer over the artwork.
export function TabPictureControls({ tabInput }: { tabInput: boolean }) {
  const layout = useSyncExternalStore(onTabLayerChange, () => tabLayer.layout);
  const hasPicture = useSyncExternalStore(onTabLayerChange, hasTabPicture);
  const choose = (l: LayerLayout) => {
    setTabLayerLayout(l);
    // the picture only comes with a share that asked for it, so ask again when the tab is already the input
    if (l !== 'off' && !hasTabPicture() && tabInput) tabLayer.share?.();
  };
  const hint = layout === 'off' ? ''
    : hasPicture ? (layout === 'split' ? 'Split needs the 4:5 shape (Save & share, Record shape); other shapes show Inset.' : 'Showing the shared tab.')
    : tabInput ? 'Share the tab again and it will appear.'
    : 'Set Input to Tab or screen audio, then pick the tab. Its picture will appear here.';
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] text-wav-text-2 font-medium" title="Show the shared tab as a layer over the artwork, and in recordings">Tab picture</span>
      <TabGrid ariaLabel="Tab picture" value={layout} onChange={(v: LayerLayout) => choose(v)} options={LAYER_LAYOUTS.map(o => ({ id: o.id, label: o.label, title: o.title }))} />
      {hint && <p className="text-[10px] text-wav-text-3">{hint}</p>}
    </div>
  );
}
