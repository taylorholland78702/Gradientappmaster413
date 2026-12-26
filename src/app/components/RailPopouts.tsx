import type { ComponentProps, RefObject } from 'react';
import { Camera, DotsThree, Funnel, Gauge, HandSwipeLeft, Infinity as InfinityIcon } from '@phosphor-icons/react';
import { PopoverPortal, type PopoverAnchor } from './PopoverPortal';
import { ExportPopout } from './ExportPopout';
import { AutoShufflePopout } from './AutoShufflePopout';
import { IntensityPopout } from './IntensityPopout';
import { RefinePopout } from './RefinePopout';
import { GesturesPopout, MorePopout, type MorePopoutProps } from './MorePopout';
import type { PopoverMode } from '../hooks/usePopoutAnchor';

type ExportProps = Omit<ComponentProps<typeof ExportPopout>, 'isMobile' | 'closePopover'>;

// The rail's popouts (Auto Shuffle, Shuffle intensity, Save & share) rendered through one portal, so opening one from
// either rail layout never produces two copies. Moved out of InteractiveGradient unchanged.
export function RailPopouts({ mode, anchor, popoverRef, isMobile, setAnchor, exportProps, autoShuffleProps, intensityProps, refineProps, moreProps }: {
  mode: PopoverMode;
  anchor: PopoverAnchor | null;
  popoverRef: RefObject<HTMLDivElement>;
  isMobile: boolean;
  setAnchor: (anchor: PopoverAnchor | null) => void;
  exportProps: ExportProps;
  autoShuffleProps: ComponentProps<typeof AutoShufflePopout>;
  intensityProps: ComponentProps<typeof IntensityPopout>;
  refineProps: ComponentProps<typeof RefinePopout>;
  moreProps: MorePopoutProps;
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
      title: 'Intensity',
      icon: <Gauge weight="regular" className={iconCls} />,
      body: <IntensityPopout {...intensityProps} />,
    },
    refine: {
      title: 'Refine',
      icon: <Funnel weight="regular" className={iconCls} />,
      body: <RefinePopout {...refineProps} />,
    },
    more: {
      title: 'More',
      icon: <DotsThree weight="bold" className={iconCls} />,
      body: <MorePopout {...moreProps} />,
    },
    gestures: {
      title: 'Gestures',
      icon: <HandSwipeLeft weight="regular" className={iconCls} />,
      body: <GesturesPopout />,
    },
  }[mode];
  return (
    <PopoverPortal key={mode} anchor={anchor} popoverRef={popoverRef} isMobile={isMobile} title={popout.title} icon={popout.icon} onClose={closePopover}>
      {popout.body}
    </PopoverPortal>
  );
}
