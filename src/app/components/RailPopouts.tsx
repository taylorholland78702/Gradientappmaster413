import type { ComponentProps, RefObject } from 'react';
import { Camera, DotsThree, HandSwipeLeft, Infinity as InfinityIcon } from '@phosphor-icons/react';
import { PopoverPortal, type PopoverAnchor } from './PopoverPortal';
import { ExportPopout } from './ExportPopout';
import { AutoShufflePopout } from './AutoShufflePopout';
import { GesturesPopout, MorePopout, type MorePopoutProps } from './MorePopout';
import type { PopoverMode } from '../hooks/usePopoutAnchor';

type ExportProps = Omit<ComponentProps<typeof ExportPopout>, 'isMobile' | 'closePopover'>;

// The rail's popouts (Auto Shuffle, Save & share) rendered through one portal, so opening one from
// either rail layout never produces two copies. Moved out of InteractiveGradient unchanged.
export function RailPopouts({ mode, anchor, popoverRef, isMobile, setAnchor, exportProps, autoShuffleProps, moreProps }: {
  mode: PopoverMode;
  anchor: PopoverAnchor | null;
  popoverRef: RefObject<HTMLDivElement>;
  isMobile: boolean;
  setAnchor: (anchor: PopoverAnchor | null) => void;
  exportProps: ExportProps;
  autoShuffleProps: ComponentProps<typeof AutoShufflePopout>;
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
