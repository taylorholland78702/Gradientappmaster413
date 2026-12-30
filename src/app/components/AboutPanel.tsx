import { IS_PLUGIN } from '../utils/pluginHost';
import { Fragment, type RefObject } from 'react';
import { CaretRight, Eye, EyeSlash, ArrowUUpLeft, ArrowUUpRight, ArrowsClockwise, Shuffle, Gradient, MagicWand, SpeakerHigh, Palette, Camera, Gif, FloppyDisk, Circle, Play, Stop, Rewind, FastForward, ArrowClockwise, ArrowsOut, LockSimple, Infinity as InfinityIcon } from '@phosphor-icons/react';
import { Kbd } from './Kbd';
import { InstallRow } from './InstallRow';
import { DeviceSettings } from './DeviceSettings';
import { Switch, SwitchTrack } from './Switch';
import { TOUCH_GESTURES, KEY_GESTURES } from '../constants/gestureGuide';
import { motionSensorsSupported } from '../utils/motionPermission';

export function AboutPanel({
  isMobile, railRect, dialogRef, onClose, onOpenFeatures,
  shakeEnabled, tiltEnabled, toggleMotion, motionDenied, reduceFlash, setReduceFlash,
}: {
  isMobile: boolean;
  railRect: { top: number; left: number; right: number; bottom: number; width: number; height: number } | null;
  dialogRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  /** The list of everything the app does. */
  onOpenFeatures: () => void;
  reduceFlash: boolean; setReduceFlash: (on: boolean) => void;
  shakeEnabled: boolean; tiltEnabled: boolean; toggleMotion: (kind: 'shake' | 'tilt') => void; motionDenied: boolean;
}) {
  return (
    <div className="absolute inset-0 pointer-events-none z-50">
      {/* Click-away layer. It covers the picture but not the rail (the toolbar), so a rail button pressed while About is open
          works at once; opening a tab or popout closes About by itself. */}
      <div
        className="absolute pointer-events-auto"
        style={isMobile
          ? { left: 0, right: 0, top: 0, bottom: railRect ? Math.max(0, window.innerHeight - railRect.top) : 0 }
          : { top: 0, bottom: 0, right: 0, left: railRect ? railRect.right : 0 }}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="About wāv"
        className={
          isMobile
            ? 'wav-mobile absolute pointer-events-auto bg-wav-surface rounded-none max-w-sm max-h-[80vh] overflow-y-auto text-white shadow-2xl w-[calc(100%-3rem)] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 outline-none'
            : 'absolute pointer-events-auto bg-wav-surface rounded-none max-w-sm overflow-y-auto text-white shadow-2xl outline-none'
        }
        style={isMobile ? undefined : (railRect
          ? { left: railRect.right, top: railRect.top, height: window.innerHeight - railRect.top }
          : { top: 16, left: 16 })}
      >
        {/* Same title bar as the drawers and popouts. */}
        <div
          className="sticky top-0 z-10 flex items-center justify-center bg-wav-surface border-b border-wav-line-strong"
          style={isMobile ? { padding: '6px 12px' } : { padding: '7.8px 15.6px' }}
        >
          <span className="text-white font-semibold" style={{ fontSize: isMobile ? 15 : 19.5 }}>About</span>
        </div>
        <div className="p-8 pt-6">
        <button type="button" onClick={onOpenFeatures} className="wav-tap w-full min-h-9 mb-6 flex items-center justify-between gap-2 px-3 bg-wav-field border border-wav-line text-[13px] font-semibold text-white hover:bg-wav-hover">
          <span>Every feature, and where it is</span><CaretRight aria-hidden="true" className="w-4 h-4 shrink-0" />
        </button>
        <div className="flex flex-col gap-4 text-sm text-wav-text-2 leading-relaxed">
          <p><strong>wāv</strong> is a gradient-based, user-friendly art creation environment with audio visualization capabilities.</p>
          <p><strong>wāv</strong> artwork can dynamically react, creating a mesmerizing display of colors, patterns, and shapes that synchronize with the music.</p>
          <p><strong>wāv</strong> uses advanced algorithms to analyze the audio signal and generate visuals that respond to the beat, rhythm, and character of the music.</p>
          <p>Whether performing live music or theater, planning an art installation, or simply enjoying your favorite tunes at home, <strong>wāv</strong> can transform your audio experience into a spectacle.</p>
        </div>

        <div className="flex flex-col gap-8 text-sm text-wav-text-2 leading-relaxed mt-8">
          <DeviceSettings reduceFlash={reduceFlash} setReduceFlash={setReduceFlash} />

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">{isMobile ? 'Bottom bar' : 'Rail'}</p>
            {isMobile
              ? <p>Shuffle is the white button in the middle. Look finds anything you type, and has the gradient, effects, color and layers behind one press each. Save makes images, videos and GIFs; while it records, it is the stop button. The <strong>wāv</strong> mark just above the bar has recent looks, Auto Shuffle, Fullscreen and Gestures.</p>
              : <p>Shuffle and Auto Shuffle are at the top. The camera button saves images and records video and GIFs; while it records, it is the stop button. Click the <strong>wāv</strong> mark for this About screen.</p>}
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">{isMobile ? 'Buttons' : 'Main actions'}</p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Shuffle weight="regular" className="w-4 h-4 shrink-0" /> Shuffle — remix everything at once: gradient, colors, and effects</span><Kbd label="Shift+W" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><InfinityIcon weight="regular" className="w-4 h-4 shrink-0" /> Auto Shuffle — a new look on a timer</span><Kbd label="⌥⇧W" /></p>
            <p className="flex items-center gap-2"><LockSimple weight="regular" className="w-4 h-4 shrink-0" /> Lock, beside Gradient, Effects and Color — Shuffle leaves that part alone. The Shuffle next to it changes only that part</p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Camera weight="regular" className="w-4 h-4 shrink-0" /> Save PNG — save the current frame as an 8K image shaped like your screen; the button opens the save and embed options, S saves right away</span><Kbd label="S" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Circle weight="regular" className="w-4 h-4 shrink-0" /> Record — start or stop a 4K video of the live animation</span><Kbd label="V" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Gif weight="regular" className="w-4 h-4 shrink-0" /> GIF — start/stop recording an animated GIF</span><Kbd label="Shift+S" /></p>
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">Keyboard only</p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Play weight="regular" className="w-4 h-4 shrink-0" /><Stop weight="regular" className="w-4 h-4 shrink-0 -ml-1" /> Pause / play — hold the whole picture still, sound reactions included, and carry on from there</span><Kbd label="Space" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Rewind weight="regular" className="w-4 h-4 shrink-0" /><FastForward weight="regular" className="w-4 h-4 shrink-0 -ml-1" /> Slower / faster — adjust playback speed</span><Kbd label="[ / ]" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><ArrowClockwise weight="regular" className="w-4 h-4 shrink-0" /> Reverse — flip the rotation direction</span><Kbd label="D" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Eye weight="regular" className="w-4 h-4 shrink-0" /> Hide or show the control rail</span><Kbd label="H" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><ArrowsOut weight="regular" className="w-4 h-4 shrink-0" /> Fullscreen — fill the screen with the controls hidden; Esc or the same key brings them back</span><Kbd label="Shift+H" /></p>
            {!IS_PLUGIN && <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><EyeSlash weight="regular" className="w-4 h-4 shrink-0" /> Copy Display link — open it for live/projector output with no UI</span><Kbd label="Shift+P" /></p>}
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">Tabs</p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Gradient weight="regular" className="w-4 h-4 shrink-0" /> Gradient — choose the base pattern and tune its sliders</span><Kbd label="G" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><MagicWand weight="regular" className="w-4 h-4 shrink-0" /> Effects — layer on effects; toggle Multi to stack several at once</span><Kbd label="F" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><SpeakerHigh weight="regular" className="w-4 h-4 shrink-0" /> Audio — connect a microphone or audio file so the artwork reacts to sound</span><Kbd label="A" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><Palette weight="regular" className="w-4 h-4 shrink-0" /> Color — pick, generate or extract a color palette</span><Kbd label="C" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><FloppyDisk weight="regular" className="w-4 h-4 shrink-0" /> Presets — your saved looks, ready-made looks, blends of two looks, and shows</span><Kbd label="P" /></p>
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">Touch gestures</p>
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              {TOUCH_GESTURES.map(([k, v]) => (
                <Fragment key={k}>
                  <span className="text-white font-medium whitespace-nowrap">{k}</span>
                  <span>{v}</span>
                </Fragment>
              ))}
            </div>
            <p className="text-xs text-wav-text-3">Flicks are quick, mostly horizontal swipes; slower sideways drags do nothing.</p>
            {motionSensorsSupported() && (
              <div className="flex flex-col gap-2 pt-1">
                <p className="text-white font-medium">Motion</p>
                {([
                  { kind: 'shake' as const, label: 'Shake to Shuffle', on: shakeEnabled },
                  { kind: 'tilt' as const, label: 'Tilt to rotate', on: tiltEnabled },
                ]).map(m => (
                  <div key={m.kind} className="flex items-center justify-between gap-2">
                    <span>{m.label}</span>
                    <Switch on={m.on} onChange={() => toggleMotion(m.kind)} label={m.label} />
                  </div>
                ))}
                {motionDenied && <p className="text-xs text-wav-error">Motion access was blocked. Allow it in your browser settings, then try again.</p>}
                <p className="text-xs text-wav-text-3">Phones only. iPhones ask permission the first time. Tilt measures from how you hold the phone when you turn it on.</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">Arrows and keys</p>
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
              {KEY_GESTURES.map(([k, v]) => (
                <Fragment key={k}>
                  <span className="flex"><Kbd label={k} /></span>
                  <span>{v}</span>
                </Fragment>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">Randomizing</p>
            <p>Six ways to randomize, from smallest to biggest change:</p>
            <p className="flex items-center justify-between gap-2"><span><span className="text-white font-semibold">Nudge</span> — a small drift in color, angle, and zoom. Never changes the gradient type or which effects are active.</span><Kbd label="W" /></p>
            <p className="flex items-center justify-between gap-2"><span><span className="text-white font-semibold">Shuffle Colors</span> — a new palette from the library. Everything else stays put.</span><Kbd label="Shift+C" /></p>
            <p className="flex items-center justify-between gap-2"><span><span className="text-white font-semibold">Shuffle Effects</span> — reshuffles which effects are active and their sliders. Gradient type and colors stay put.</span><Kbd label="Shift+F" /></p>
            <p className="flex items-center justify-between gap-2"><span><span className="text-white font-semibold">Shuffle Gradient</span> — reshuffles the gradient type and its sliders. Effects and colors stay put.</span><Kbd label="Shift+G" /></p>
            <p className="flex items-center justify-between gap-2"><span><span className="text-white font-semibold">Shuffle Audio Controls</span> — reshuffles sensitivity, band multipliers, beat-sync toggles, and Modulation bindings (scoped to the current gradient and active effects). Gradient, effects, and colors stay put.</span><Kbd label="Shift+A" /></p>
            <p className="flex items-center justify-between gap-2"><span><span className="text-white font-semibold">Remix</span> — click Shuffle to randomize everything at once: gradient, colors, and effects.</span><Kbd label="Shift+W" /></p>
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-semibold text-white">More shortcuts</p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><ArrowUUpLeft weight="regular" className="w-4 h-4 shrink-0" /><ArrowUUpRight weight="regular" className="w-4 h-4 shrink-0 -ml-1" /> Undo / redo — step backward or forward</span><Kbd label="⌘Z / ⌘⇧Z" /></p>
            <p className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><ArrowsClockwise weight="regular" className="w-4 h-4 shrink-0" /> Reset to defaults</span><Kbd label="Shift+R" /></p>
            <p className="flex items-center justify-between gap-2"><span>On a touch screen: swipe left to Shuffle, right to Undo</span><Kbd label="← →" /></p>
            <p className="flex items-center justify-between gap-2"><span>Toggle Multi-FX mode</span><Kbd label="M" /></p>
            <p className="flex items-center justify-between gap-2"><span>Next / previous Look for the current gradient</span><Kbd label="L" /></p>
            <p className="flex items-center justify-between gap-2"><span>Close the active tab / this panel</span><Kbd label="Esc" /></p>
            <p className="flex items-center justify-between gap-2"><span>Toggle this cheat sheet</span><Kbd label="?" /></p>
            <p className="text-xs text-wav-text-3">Shortcuts are disabled while a text field is focused.</p>
          </div>

          <InstallRow />
        </div>
        </div>
      </div>
    </div>
  );
}
