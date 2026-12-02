import type { ComponentProps, RefObject } from 'react';
import type { ReactNode } from 'react';
import { Camera, Gauge, Infinity as InfinityIcon, SquaresFour } from '@phosphor-icons/react';
import { PopoverPortal, type PopoverAnchor } from './PopoverPortal';
import { ExportPopout } from './ExportPopout';
import { AutoShufflePopout } from './AutoShufflePopout';
import { IntensityPopout } from './IntensityPopout';

type ExportProps = Omit<ComponentProps<typeof ExportPopout>, 'isMobile' | 'closePopover'>;

// The rail's popouts (Auto Shuffle, Shuffle intensity, Save & share) rendered through one portal, so opening one from
// either rail layout never produces two copies. Moved out of InteractiveGradient unchanged.
export function RailPopouts({ mode, anchor, popoverRef, isMobile, setAnchor, exportProps, autoShuffleProps, intensityProps, variationControls }: {
  mode: 'autoShuffle' | 'export' | 'intensity' | 'variations';
  anchor: PopoverAnchor | null;
  popoverRef: RefObject<HTMLDivElement>;
  isMobile: boolean;
  setAnchor: (anchor: PopoverAnchor | null) => void;
  exportProps: ExportProps;
  autoShuffleProps: ComponentProps<typeof AutoShufflePopout>;
  intensityProps: ComponentProps<typeof IntensityPopout>;
  variationControls: ReactNode;
}) {
  if (!anchor) return null;
  const closePopover = () => setAnchor(null);
  const iconCls = 'w-4 h-4 shrink-0';
  const popout = {
    export: {
      title: 'Save & share',
      icon: <Camera weight="regular" className={iconCls} />,
      body: <ExportPopout isMobile={isMobile} closePopover={closePopover} {...exportProps} />,
    },
    autoShuffle: {
      title: 'Auto Shuffle',
      icon: <InfinityIcon weight="regular" className={iconCls} />,
      body: <AutoShufflePopout {...autoShuffleProps} />,
    },
    intensity: {
      title: 'Shuffle intensity',
      icon: <Gauge weight="regular" className={iconCls} />,
      body: <IntensityPopout {...intensityProps} />,
    },
    variations: {
      title: 'Variations',
      icon: <SquaresFour weight="regular" className={iconCls} />,
      body: variationControls,
    },
  }[mode];
  return (
    <PopoverPortal anchor={anchor} popoverRef={popoverRef} isMobile={isMobile} title={popout.title} icon={popout.icon}>
      {popout.body}
    </PopoverPortal>
  );
}
