import React, { useCallback, forwardRef, lazy, Suspense, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ColorTab, type ColorTabProps } from './ColorTab';
import { GradientsTab, type GradientsTabProps } from './GradientsTab';
import { EffectsTab, type EffectsTabProps } from './EffectsTab';
import type { LayersTabProps } from './LayersTab';
import type { PresetsPanelProps } from './PresetsPanel';
import type { AudioPanelState, AudioPanelActions } from './AudioPanel';
import { CaretLeft, Record, X } from '@phosphor-icons/react';
import { SHEET_HEADER, type SheetHeights } from '../utils/sheet';
import { useSheetDrag, useSlideAside } from '../hooks/useSheetDrag';
import { useIsSideways } from '../hooks/useIsSideways';
import { PICKER_ROW_HEIGHT } from './PicturePicker';
import { LearnProvider, useLearn, SOURCE_COLORS } from './LearnContext';
import { HoldButton } from './HoldButton';
import { canShuffleOne, ShuffleOneButton, type ShuffleOne } from './ShuffleOneButton';
import { LookHome, type LookHomeProps } from './LookHome';
import { FeaturesPanel } from './FeaturesPanel';
import { EffectTiles } from './EffectTiles';
import { openAudioMore, openPresetsOn } from '../utils/openOn';
import type { Feature, FeaturePlace } from '../constants/features';
import { pointTo } from '../utils/pointTo';
import { isLookRow, LOOK_ROWS, type TabId } from '../constants/lookRows';
import { choice } from './choice';
import { ReactionPanel } from './ReactionPanel';

const AudioPanel = lazy(() => import('./AudioPanel').then((m) => ({ default: m.AudioPanel })));
const LayersTab = lazy(() => import('./LayersTab').then((m) => ({ default: m.LayersTab })));
const PresetsPanel = lazy(() => import('./PresetsPanel').then((m) => ({ default: m.PresetsPanel })));


const TAB_LABELS: Record<TabId, string> = {
  look: 'Look',
  features: 'Every feature',
  gradients: 'Gradient',
  effects: 'Effects',
  layers: 'Layers',
  audio: 'Audio',
  color: 'Color',
  presets: 'Presets',
};

// Desktop drawer content is rendered at its normal (mobile-matching) size,
// then scaled up 30% as a whole via CSS transform — same technique and
// reasoning as ControlRail's DESKTOP_RAIL_SCALE: the outer (ref/scroll)
// container gets an explicit width equal to the scaled footprint since a
// transform doesn't otherwise affect how much layout space a sibling
// (the canvas area) sees it take up.
const DESKTOP_DRAWER_SCALE = 1.3;
const DESKTOP_DRAWER_CONTENT_W = 248;
// Exported so other popouts (e.g. the Auto Shuffle popover in
// InteractiveGradient.tsx) can match this exact width instead of using
// their own guessed number.
export const DESKTOP_DRAWER_SCALED_W = Math.round(DESKTOP_DRAWER_CONTENT_W * DESKTOP_DRAWER_SCALE);

export interface ControlDrawerProps {
  activeTab: TabId | null;
  isMobile: boolean;
  // Phones: the panel's three heights (see utils/sheet.ts), and closing it from the panel itself.
  sheet: SheetHeights;
  onClose: () => void;
  /** Opens another row of Look. */
  onOpenRow: (tab: TabId) => void;
  /** Goes to a feature that isn't in this panel: a popout, About, or something that simply happens. */
  onLeave: (place: FeaturePlace) => void;
  shuffleOne: ShuffleOne;
  // The union of every prop ColorTab/GradientsTab/EffectsTab/PresetsPanel need, passed through
  // unchanged from InteractiveGradient.tsx: each tab takes the names its own Props interface declares
  // and ignores the rest.
  tabProps: ColorTabProps & GradientsTabProps & EffectsTabProps & LayersTabProps & PresetsPanelProps & LookHomeProps;
  // AudioPanel takes pre-grouped state/actions objects rather than flat props.
  audioState: AudioPanelState;
  audioActions: AudioPanelActions;
}

// Shown under the title on every tab while a move is being recorded: say what to do, report what just happened, and offer a way out.
function RecordBanner() {
  const learn = useLearn();
  if (!learn || (!learn.recording && !learn.notice)) return null;
  return (
    <div className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-[10px] text-white" role="status" style={{ borderTop: `2px solid ${SOURCE_COLORS.move}` }}>
      <span className="min-w-0 truncate">{learn.notice ?? 'Hold a slider, move it, let go. It keeps repeating that'}</span>
      {learn.recording && <button onClick={() => learn.setRecording(false)} className="shrink-0 px-2 py-0.5 bg-white text-black font-bold">Done</button>}
    </div>
  );
}

// The dot in a panel's title: the next slider touched is recorded.
function RecordMoveButton({ isMobile }: { isMobile: boolean }) {
  const learn = useLearn();
  if (!learn) return null;
  const on = learn.recording;
  return (
    <button
      onClick={() => { learn.setOpen(null); learn.setRecording(!on); }} aria-pressed={on} aria-label="Record a slider move" title="Record a slider move: it repeats what you do to it"
      className={`absolute top-0 h-full flex items-center justify-center ${isMobile ? 'right-11 w-10' : 'right-0 w-10'} ${on ? 'wav-on' : 'text-white hover:bg-wav-hover'}`}
    ><Record weight={on ? 'fill' : 'regular'} className="w-4 h-4" /></button>
  );
}

/** From a page back to Look. */
function BackButton({ onBack }: { onBack: () => void }) {
  return <button type="button" onClick={onBack} aria-label="Back to Look" title="Back to Look" className="w-10 h-full flex items-center justify-center text-white hover:bg-wav-hover"><CaretLeft weight="bold" className="w-4 h-4" /></button>;
}

/**
 * The slide-out drawer replacing the old panel's tab content, which used to
 * render inline below the 3-row card and push it taller. A real docked
 * sidebar now (a flex sibling of the rail, both inside InteractiveGradient's
 * "dock" wrapper) rather than a floating overlay — opening it shrinks the
 * canvas area to share the frame instead of covering it, matching the
 * mockup's "Pinned" drawer behavior. Only closes via Escape (handled
 * globally, unchanged) or repressing its own tab's rail icon — no outside-
 * click dismiss and no close button.
 */
export const ControlDrawer = forwardRef<HTMLDivElement, ControlDrawerProps>(function ControlDrawer(
  { activeTab, isMobile, sheet, onClose, onOpenRow, onLeave, shuffleOne, tabProps, audioState, audioActions },
  forwardedRef
) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  // Gradient, Effects, Color and Layers are pages inside Look, and the list of features is behind it too: they have a way back.
  const isPage = isLookRow(activeTab) || activeTab === 'features';
  const isLook = !isMobile && isLookRow(activeTab);
  const part = LOOK_ROWS.find(r => r.id === activeTab)?.part;
  const title = activeTab ? TAB_LABELS[activeTab] : '';
  const bodyRef = useRef<HTMLDivElement>(null);
  // Desktop's Gradient and Effects show either the settings of what is on, or everything there is to pick from.
  const [isPicking, setIsPicking] = useState(false);
  const hasEffects = tabProps.activeEffects.length > 0;
  // "See all" asks for the pictures; anything else opens a page on its settings, or on the pictures when it has none.
  const wantsAll = useRef(false);
  useEffect(() => { setIsPicking(wantsAll.current || (activeTab === 'effects' && !hasEffects)); wantsAll.current = false; }, [activeTab]);
  // The pictures open on the group of the one that is on.
  useEffect(() => {
    const body = bodyRef.current, on = isPicking ? body?.querySelector('[data-picture-group]:has([aria-pressed="true"])') : null;
    body?.scrollTo({ top: on ? body.scrollTop + on.getBoundingClientRect().top - body.getBoundingClientRect().top : 0 });
  }, [activeTab, isPicking]);
  // The 1.3x scale below is a transform, which grows what you can scroll to but not
  // the wrapper's layout height — and the sticky title only stays pinned inside that
  // wrapper's layout box, so it let go partway down a long list. Adding the scaled
  // growth as bottom margin makes the wrapper as tall as it looks.
  const scaledRef = useRef<HTMLDivElement>(null);
  const [scaleGrowth, setScaleGrowth] = useState(0);
  // Phones only: where the Effects and Gradient tabs put the settings of what is on, pinned under the title so they are
  // on screen as soon as something is tapped instead of below the whole list.
  const [settingsSlot, setSettingsSlot] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = scaledRef.current;
    if (!el || isMobile || typeof ResizeObserver === 'undefined') { setScaleGrowth(0); return; }
    const ro = new ResizeObserver(() => setScaleGrowth(el.offsetHeight * (DESKTOP_DRAWER_SCALE - 1)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile, activeTab]);
  // Exposes the scrollable root so InteractiveGradient.tsx can attach its
  // existing manual touch-drag-scroll workaround (iOS Safari quirk — see
  // that effect's own comment) to whichever element actually scrolls now
  // that tab content lives here instead of inside the old shared panel.
  useImperativeHandle(forwardedRef, () => drawerRef.current as HTMLDivElement);

  const { size, setSize, handle } = useSheetDrag({ drawerRef, heights: sheet, tab: activeTab, onClose });
  const sizeRef = useRef(size);
  sizeRef.current = size;
  // Reset scroll position on every tab switch — closing/switching a tab
  // shrinks the content height, but the browser doesn't reset scroll on its
  // own, which could otherwise leave a shorter tab's content scrolled past
  // its own end. Same fix the old single shared panel scroll container had.
  useEffect(() => {
    // At full height on a phone the pictures place themselves (see PicturePicker).
    if (!(isMobile && sizeRef.current === 'full' && (activeTab === 'gradients' || activeTab === 'effects'))) drawerRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const [phonePanel, setPhonePanel] = useState<HTMLDivElement | null>(null);
  useSlideAside(phonePanel);
  // The smallest size is for the sliders. Where a row of looks comes first (VHS) none would be showing, so bring them up.
  useEffect(() => {
    if (size !== 'peek' || !settingsSlot) return;
    const box = settingsSlot.getBoundingClientRect();
    const rows = [...settingsSlot.querySelectorAll('[data-slider-row]')].map(r => r.getBoundingClientRect());
    if (rows.length && !rows.some(r => r.top >= box.top && r.bottom <= box.bottom)) settingsSlot.scrollTop += rows[0].top - box.top - 8;
  }, [size, settingsSlot]);
  // Gradients and Effects on a phone: the settings take whatever the group names and one row of pictures leave, so the pictures stay put
  // whatever is on. At full height the pictures take over, except sideways, where the two are side by side.
  const isSideways = useIsSideways();
  const isSettingsHidden = isMobile && size === 'full' && !isSideways;
  const besideHeader = `var(--sheet-h) - ${SHEET_HEADER}px`;
  const aboveRow = `${besideHeader} - ${PICKER_ROW_HEIGHT}px`;
  const pinnedStyle: React.CSSProperties | undefined = isSettingsHidden || isSideways ? undefined
    : { height: activeTab === 'gradients' || tabProps.activeEffects.length ? `max(min(${size === 'peek' ? 152 : 104}px, ${besideHeader}), ${aboveRow})` : `max(0px, ${aboveRow})` };
  const pickerProps = { settingsSlot, isPickerFull: size === 'full', isSettingsHidden, onAdjust: useCallback(() => setSize('half'), [setSize]) };
  const expand = useCallback(() => setSize('full'), [setSize]);
  const setDrawer = useCallback((el: HTMLDivElement | null) => { drawerRef.current = el; setPhonePanel(isMobile ? el : null); }, [isMobile]);

  // At full height a phone's Gradient and Effects are all pictures, so a row of Look opens them at half, on the settings. Going back puts
  // Look at the height it was.
  const lookSize = useRef(size);
  const openRow = (tab: TabId) => {
    if (activeTab === 'look') lookSize.current = size;
    if (isMobile && size === 'full' && (tab === 'gradients' || tab === 'effects')) setSize('half');
    onOpenRow(tab);
  };
  const back = () => { if (isMobile) setSize(lookSize.current); onOpenRow('look'); };
  const openAll = (row: 'gradients' | 'effects') => { wantsAll.current = true; lookSize.current = size; if (isMobile) setSize('full'); onOpenRow(row); };
  const effectTiles = { activeEffects: tabProps.activeEffects, setActiveEffects: tabProps.setActiveEffects, isMultiFxMode: tabProps.isMultiFxMode, onAdjust: () => openRow('effects') };
  // Where each feature is, and which control to point at once there.
  const go = ({ place, find }: Feature) => {
    if (place === 'allGradients') openAll('gradients');
    else if (place === 'allEffects') openAll('effects');
    else if (place === 'presetsSaved' || place === 'presetsLooks' || place === 'presetsCombine' || place === 'presetsShows') {
      openPresetsOn(place.slice('presets'.length).toLowerCase() as Parameters<typeof openPresetsOn>[0]);
      onOpenRow('presets');
    } else if (place === 'audioMore') { openAudioMore(); onOpenRow('audio'); }
    else if (place in TAB_LABELS) openRow(place as TabId);
    else onLeave(place);
    if (find) pointTo(find);
  };

  if (!activeTab) return null;

  // In-flow now (a flex child of the dock wrapper, next to the rail) rather
  // than a floating card positioned off the rail's measured rect. Corners
  // are only rounded on the edge that's actually exposed to the canvas —
  // the edge touching the rail stays square so the two read as one
  // continuous docked unit, not two stacked cards.
  return (
    <LearnProvider bindings={audioState.audioBindings} setBindings={audioActions.setAudioBindings}>
    <div
      ref={setDrawer}
      data-sheet-size={isMobile ? size : undefined}
      role="dialog"
      aria-label={`${title} panel`}
      style={isMobile ? { '--sheet-h': `${sheet[size]}px`, height: 'var(--sheet-h)', overflowAnchor: 'none' } as React.CSSProperties : { width: DESKTOP_DRAWER_SCALED_W }}
      className={
        isMobile
          ? 'wav-mobile wav-sheet flex-shrink-0 w-full pointer-events-auto bg-wav-surface rounded-none overflow-y-auto overflow-x-hidden'
          : `flex-shrink-0 h-full pointer-events-auto bg-wav-surface rounded-none overflow-x-hidden ${isLook ? 'flex flex-col overflow-y-hidden' : 'overflow-y-auto'}`
      }
    >
    {/* The title lives OUTSIDE the scaled wrapper: a sticky element inside a
        transformed one is positioned in unscaled coordinates, so it drifted off the
        top by 30% of however far you'd scrolled. Sized by hand to match what the
        scale would have made it. */}
    <div
      className={`shrink-0 flex items-center justify-center sticky top-0 border-b border-wav-line-strong z-10 bg-wav-surface`}
      style={isMobile ? { height: SHEET_HEADER, paddingTop: 8 } : { padding: `${6 * DESKTOP_DRAWER_SCALE}px ${12 * DESKTOP_DRAWER_SCALE}px` }}
    >
      <span className="text-white font-semibold" style={{ fontSize: isMobile ? 15 : 15 * DESKTOP_DRAWER_SCALE }}>{title}</span>
      {isMobile && (<>
        {/* The whole title bar is the handle: drag it, tap it, or use the arrow keys. touch-none keeps the panel's own
            touch scrolling (useDrawerTouchScroll) out of it. */}
        <button {...handle} aria-label={`Panel size: ${size}. Drag, or tap to change`} className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing">
          <span className="absolute top-1.5 left-1/2 -translate-x-1/2 w-11 h-1 rounded-full bg-wav-line-strong" />
        </button>
        <div className="absolute left-0 top-0 h-full flex items-center">
          {isPage && <BackButton onBack={back} />}
          {canShuffleOne(activeTab) && <ShuffleOneButton what={activeTab} shuffleOne={shuffleOne} className="w-10" />}
          {/* On the narrowest phones there is only room for one: Auto Shuffle has the same locks. */}
          {part && <HoldButton part={part} className="w-10 max-[359px]:hidden" />}
        </div>
        <button onClick={onClose} aria-label="Close panel" className="absolute right-0 top-0 w-11 h-full flex items-center justify-center text-white"><X weight="bold" className="w-4 h-4" /></button>
      </>)}
      {!isMobile && (<>
        <div className="absolute left-0 top-0 h-full flex">
          {isPage && <BackButton onBack={back} />}
          {isLookRow(activeTab) && canShuffleOne(activeTab) && <ShuffleOneButton what={activeTab} shuffleOne={shuffleOne} className="w-9" />}
          {part && <HoldButton part={part} className="w-9" />}
        </div>
        {activeTab === 'audio' && <div className="absolute right-0 top-0 h-full"><ShuffleOneButton what="audio" shuffleOne={shuffleOne} className="w-10" /></div>}
      </>)}
      {part && <RecordMoveButton isMobile={isMobile} />}
    </div>
    <div className="shrink-0 sticky z-10 bg-wav-surface" style={{ top: isMobile ? SHEET_HEADER : 30 * DESKTOP_DRAWER_SCALE }}><RecordBanner />
      {isMobile && (activeTab === 'effects' || activeTab === 'gradients') && (
        <div ref={setSettingsSlot} data-panel-scroll className="wav-sheet-settings wav-on-black overflow-y-auto overflow-x-hidden border-b border-wav-line-strong empty:border-0" style={pinnedStyle} />
      )}
    </div>
    {(() => { const body = (<>
    {/* Desktop-only 1.3x scale wrapper — see DESKTOP_DRAWER_SCALE comment
        above. Mobile renders this content directly at natural size. */}
    <div
      ref={scaledRef}
      className={isMobile ? '' : 'origin-top-left'}
      style={!isMobile ? { transform: `scale(${DESKTOP_DRAWER_SCALE})`, width: DESKTOP_DRAWER_CONTENT_W, marginBottom: scaleGrowth } : undefined}
    >
      {/* No close button on desktop — repressing the tab's own rail icon (a
          toggle, see ControlRail's tab buttons) closes a drawer there, so there's nothing here needing its own dismiss control.
          Compact fixed padding now (was a much taller box sized to match
          the wordmark's 3-line stack height for vertical-center alignment
          — traded away in favor of a drastically tighter header). */}
      <div className={isMobile && (activeTab === 'effects' || activeTab === 'gradients') ? '' : 'flex flex-col gap-[6px] px-1.5 pb-2'}>
        {activeTab === 'look' && <LookHome look={tabProps} shuffleOne={shuffleOne} isMobile={isMobile} onOpenRow={openRow} onOpenAll={openAll} onGo={go} />}
        {activeTab === 'features' && <FeaturesPanel onGo={go} />}
        {activeTab === 'color' && <EffectTiles finish="color" title="Color effects" {...effectTiles} />}
        {activeTab === 'color' && <ColorTab {...tabProps} />}
        {activeTab === 'gradients' && <GradientsTab {...tabProps} {...pickerProps} onExpand={expand} isMobile={isMobile} isPicking={isPicking} />}
        {activeTab === 'effects' && <EffectsTab {...tabProps} {...pickerProps} isPicking={isPicking} />}
        {activeTab === 'layers' && (
          <Suspense fallback={null}>
            <LayersTab {...tabProps} />
            <EffectTiles finish="layers" title="From Effects" {...effectTiles} />
          </Suspense>
        )}
        {activeTab === 'audio' && (
          <Suspense fallback={null}>
            <AudioPanel state={audioState} actions={audioActions} />
          </Suspense>
        )}
        {activeTab === 'presets' && (
          <Suspense fallback={null}>
            <PresetsPanel {...tabProps} />
          </Suspense>
        )}
      </div>
    </div>
    </>);
    if (!isLook) return body;
    const all = activeTab === 'gradients' ? 'All gradients' : activeTab === 'effects' ? 'All effects' : null;
    return (
      <>
        {all && (
          <div role="group" aria-label={`Settings, or ${all.toLowerCase()}`} className="shrink-0 grid grid-cols-2 gap-1 p-2" style={{ zoom: DESKTOP_DRAWER_SCALE }}>
            <button type="button" aria-pressed={!isPicking} onClick={() => setIsPicking(false)} className={choice(!isPicking, 'font-semibold')}>Adjust</button>
            <button type="button" aria-pressed={isPicking} onClick={() => setIsPicking(true)} className={choice(isPicking, 'font-semibold')}>{all}</button>
          </div>
        )}
        <div ref={bodyRef} className="min-h-0 overflow-y-auto overflow-x-hidden">{body}</div>
      </>
    ); })()}
    </div>
    <ReactionPanel isMobile={isMobile} drawerRef={drawerRef} onListen={() => audioActions.startMicVisualization(audioState.selectedAudioDeviceId)} onFile={audioActions.onAudioFileClick} />
    </LearnProvider>
  );
});