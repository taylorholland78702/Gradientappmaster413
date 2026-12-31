import { useEffect, useRef, type MutableRefObject } from 'react';
import { readSetting, writeSetting, type LookSettings } from '../components/SimpleSliders';
import { GRADIENT_LOOKS, type GradientLook } from '../constants/gradientLooks';
import { EFFECT_LABELS } from '../constants/effectRegistry';
import type { ColorRGB, EffectType, GradientType } from '../constants/gradientEffects';
import { audioMotion, MOTION_LEVELS, motionSettings, setMotionSettings, type MotionLevel } from '../utils/audioMotion';
import { adjustColorArrayLength, blendRgb } from '../utils/color';
import { dialControls, type DialControls } from '../utils/dials';
import { isPicturePaused } from '../utils/pictureClock';
import { randomBindings } from '../utils/randomBindings';
import { isDullFrame, measureFrame } from '../utils/frameQuality';
import { paletteStats } from '../utils/paletteStats';
import { nudgeHue } from '../utils/shuffleLook';
import { getHolds } from '../utils/shuffleHolds';
import { shuffleLearning } from '../utils/shuffleLearning';
import type { BlendEffects } from '../utils/blendLooks';
import { chooseEffect, chooseGradient, choosePalette, colorsWhy, effectCount, gradientWhy } from '../utils/listen/choose';
import { createEvolver, createFades } from '../utils/listen/evolve';
import { createHearing, driveWord, feelOf, type Heard } from '../utils/listen/hear';
import type { EarAsk, EarSays } from '../utils/listen/earWorker';
import { clearLive, getListen, heldByHand, isListening, listenAsks, listenLive, listenSwitch, setListen, ROAMS, stopListen, TRAVELS, useIsListening } from '../utils/listen/listenState';
import { createTap } from '../utils/listen/tap';
import type { AudioBinding } from './state/useAudioBindingsState';
import { isFlashReduced } from './useReduceFlash';

export interface ListenDeps {
  settings: LookSettings & { setGradientType: (g: GradientType) => void; setTargetColors: (c: ColorRGB[]) => void; getGradientDisplayName: (g: GradientType) => string };
  analyserRef: MutableRefObject<AnalyserNode | null>;
  /** Something is being listened to. */
  hasSound: boolean;
  setActiveEffects: (updater: (prev: EffectType[]) => EffectType[]) => void;
  setBlendEffects: (updater: (prev: BlendEffects) => BlendEffects) => void;
  setAudioBindings: (b: AudioBinding[]) => void;
  applyLookValues: (look: GradientLook, colors?: ColorRGB[]) => void;
  vcrPlaybackSpeedRef: MutableRefObject<number>;
  animValuesRef: MutableRefObject<{ liveSpeeds: Record<string, number> }>;
  drawParamsDirtyRef: MutableRefObject<boolean>;
  canvasRef: MutableRefObject<HTMLCanvasElement | null>;
  /** Everything else that changes the look by itself makes way. */
  beforeStart: () => void;
}

/** Heard for this long before it picks a look, so a door closing doesn't. */
const FIRST_SEC = 4;
/** With How far near its top, a new part this long after the last change may bring another gradient. */
const GRADIENT_SEC = 75;
const EFFECT_SEC = 14, COLOR_SEC = 9, COLOR_STEP_MS = 400, SPEED = 'vcrPlaybackSpeed';
const levelFor = (drive: number): MotionLevel => (drive < 0.32 ? 'gentle' : drive < 0.62 ? 'normal' : 'strong');
const keepLast = (set: Set<string>, id: string, most = 8) => { set.delete(id); set.add(id); if (set.size > most) set.delete([...set][0]); };

/** Listen: hears what is playing and keeps the look moving with it, by gliding the real sliders, fading effects in and out one at a time
 *  and drifting the colors. Another song, or one that turns into something else, gets a whole new look, which dissolves in. */
export function useListen(deps: ListenDeps): void {
  const latest = useRef(deps);
  latest.current = deps;
  const isOn = useIsListening();
  useEffect(() => {
    if (!isOn) return;
    clearLive();
    latest.current.beforeStart();
    latest.current.settings.saveCurrentState();
    const levelBefore = motionSettings.level;
    const hearing = createHearing(), evolver = createEvolver(), fades = createFades(), tap = createTap();
    const recent = { gradient: new Set<string>(), effect: new Set<string>(), palette: new Set<string>() };
    const liked = (kind: 'gradient' | 'effect' | 'palette', id: string) => shuffleLearning.weight(kind, id);
    let heard: Heard | null = null, song = -1, part = 0, hasLook = false, isReady = false, lookAt = 0, effectAt = 0, clock = 0;
    let colors: { from: ColorRGB[]; to: ColorRGB[]; at: number; putAt: number } | null = null, palette = '';
    let asks = listenAsks.another, offFor = 0, dullFor = 0;

    const worker = new Worker(new URL('../utils/listen/earWorker.ts', import.meta.url), { type: 'module' });
    worker.onerror = () => setListen({ phase: 'failed' });
    worker.onmessage = (e: MessageEvent<EarSays>) => {
      const m = e.data;
      if ('loaded' in m) setListen({ loaded: m.loaded });
      else if ('failed' in m) setListen({ phase: 'failed' });
      else if ('ready' in m) { isReady = true; setListen({ phase: 'starting' }); }
      else hear(hearing.push(m.note, audioMotion.confidence > 0.35 ? audioMotion.bpm : 0));
    };

    const sendColors = (to: ColorRGB[]) => { colors = { from: latest.current.settings.targetColors.map(c => ({ ...c })), to: adjustColorArrayLength(to, latest.current.settings.targetColors.length), at: clock, putAt: 0 }; };
    const setReactions = (h: Heard, withBindings: boolean, gradient: string, effects: readonly string[]) => {
      if (getListen().keepsReactions) return;
      setMotionSettings({ level: levelFor(h.drive) });
      if (withBindings) latest.current.setAudioBindings(randomBindings(gradient, effects).slice(0, effectCount(h.drive)).map(b => ({ ...b, amount: Number((b.amount * (0.35 + h.drive * 0.5)).toFixed(2)) })));
    };

    /** `isAnother`: another song, or one that has turned into something else. Then nothing of the last look stays but what is locked. */
    function newLook(h: Heard, isAnother = false) {
      const { settings: s, setActiveEffects, applyLookValues } = latest.current, holds = getHolds();
      const away = isAnother ? { gradient: s.gradientType, colors: colors?.to ?? s.targetColors, effects: s.activeEffects } : undefined;
      const gradient = holds.has('gradient') ? s.gradientType : chooseGradient(h, { liked, recent: recent.gradient, away });
      const kept = holds.has('colors');
      if (!kept) { const p = choosePalette(h, gradient, { liked, recent: recent.palette, away }); palette = p.name; keepLast(recent.palette, p.name, 14); sendColors(p.colors); }
      if (gradient !== s.gradientType) {
        // It dissolves into the new one instead of cutting to it, so what is on now can go with the old picture.
        listenSwitch.isSlow = true;
        const looks = GRADIENT_LOOKS[gradient] ?? [], look = looks[Math.floor(Math.random() * looks.length)];
        s.setGradientType(gradient);
        if (look) applyLookValues(look, kept ? s.targetColors : colors!.to);
        if (!kept) colors = null;
        if (!holds.has('effects')) {
          fades.clear();
          // The dissolve covers everything at once, so another song gets its whole stack with it.
          const fresh: EffectType[] = [];
          for (let i = isAnother ? effectCount(h.drive) : 1; i > 0; i--) {
            const next = chooseEffect(h, fresh, kept, isFlashReduced(), { liked, recent: recent.effect, away });
            if (next) { fresh.push(next); keepLast(recent.effect, next); }
          }
          setActiveEffects(() => fresh);
          setReactions(h, true, gradient, fresh);
        } else setReactions(h, true, gradient, s.activeEffects);
      } else {
        // The gradient is kept, so the effects change over under it.
        if (isAnother && !holds.has('effects')) { for (const e of s.activeEffects) fades.out(e); bringIn(h, away); } else if (!holds.has('effects')) nextEffect(h, true);
        setReactions(h, isAnother, gradient, s.activeEffects);
      }
      keepLast(recent.gradient, gradient);
      hasLook = true; lookAt = clock; effectAt = clock;
    }
    function bringIn(h: Heard, away?: { gradient: string; colors: ColorRGB[]; effects: EffectType[] }) {
      const { settings: s, setActiveEffects } = latest.current;
      const next = chooseEffect(h, away ? [] : s.activeEffects, getHolds().has('colors'), isFlashReduced(), { liked, recent: recent.effect, away });
      if (!next) return;
      keepLast(recent.effect, next);
      fades.in(next);
      // Nothing of it shows until its first step.
      listenLive.weights = { ...listenLive.weights, [next]: 0 }; listenLive.on = true;
      setActiveEffects(prev => [...prev, next]);
    }
    function nextEffect(h: Heard, isPart: boolean) {
      const { settings: s } = latest.current, holds = getHolds();
      if (fades.busy || holds.has('effects')) return;
      const on = s.activeEffects, want = effectCount(h.drive);
      effectAt = clock;
      const isSwap = on.length === want && isPart && getListen().howFar >= TRAVELS;
      if (on.length > want || (isSwap && on.length)) fades.out(on[0]);
      if (on.length < want || isSwap) bringIn(h);
    }

    function hear(h: Heard) {
      heard = h;
      const { isStaying, howFar } = getListen(), isMusic = h.kind === 'music' || h.kind === 'unsure';
      if (isMusic && !isStaying) {
        const isPart = h.part !== part;
        if (h.heard >= FIRST_SEC && (!hasLook || h.song !== song)) { const isAnother = hasLook; song = h.song; part = h.part; newLook(h, isAnother); }
        else if (hasLook && isPart) {
          part = h.part;
          if (howFar >= ROAMS && clock - lookAt > GRADIENT_SEC) newLook(h);
          else {
            if (!getHolds().has('colors')) {
              const target = latest.current.settings.targetColors;
              if (howFar < TRAVELS || Math.random() < 0.4) sendColors(nudgeHue(target, (Math.random() < 0.5 ? -1 : 1) * (howFar < TRAVELS ? 12 : 28)));
              else { const p = choosePalette(h, latest.current.settings.gradientType, { liked, recent: recent.palette }); palette = p.name; keepLast(recent.palette, p.name, 14); sendColors(p.colors); }
            }
            nextEffect(h, true);
            setReactions(h, false, '', []);
          }
        } else if (hasLook && clock - effectAt > EFFECT_SEC) nextEffect(h, false);
        // Stronger or gentler for a while, not for one loud note.
        offFor = hasLook && levelFor(h.drive) !== motionSettings.level ? offFor + 1 : 0;
        if (offFor > 5) { offFor = 0; setReactions(h, false, '', []); }
      }
      if (hasLook && isMusic && !isStaying) rescue(h);
      if (!isReady) return;
      const bpm = audioMotion.confidence > 0.35 ? `${Math.round(audioMotion.bpm)} bpm` : 'no steady beat';
      setListen({
        phase: !hasLook && isMusic ? 'starting' : h.kind === 'quiet' ? 'quiet' : h.kind,
        heard: h.name, under: `${feelOf(h)} · ${bpm}`,
      });
      describe();
    }
    /** A picture gone flat, black, white or grey for a few seconds: the last effect goes, or the gradient if there is none to blame. */
    function rescue(h: Heard) {
      const canvas = latest.current.canvasRef.current, frame = canvas && measureFrame(canvas);
      if (!frame || fades.busy || clock - lookAt < 5) return;
      const s = latest.current.settings, isGrey = frame.features.colourfulness < 0.06 && (paletteStats(s.targetColors)?.saturation ?? 0) > 0.35;
      dullFor = isGrey || isDullFrame(frame.stats, s.gradientType) ? dullFor + 1 : 0;
      if (dullFor < 3) return;
      dullFor = 0;
      const on = s.activeEffects, holds = getHolds();
      if (on.length && !holds.has('effects')) { fades.out(on[on.length - 1]); effectAt = clock; }
      else if (!holds.has('gradient')) newLook(h);
    }
    function describe() {
      const { settings: s } = latest.current, h = heard, on = s.activeEffects.filter(e => !fades.isGoing(e));
      if (!h || !hasLook) return;
      const level = MOTION_LEVELS.find(l => l.id === motionSettings.level)!;
      setListen({
        gradient: { name: s.getGradientDisplayName(s.gradientType), why: gradientWhy(s.gradientType) },
        colors: { name: palette || 'Your colors', why: colorsWhy(s.targetColors) },
        effects: { name: on.map(e => EFFECT_LABELS[e]).join(', ') || 'None', why: h.drive < 0.34 ? 'room to breathe' : h.drive < 0.62 ? 'a bit more texture' : 'plenty going on' },
        reactions: { name: level.label, why: `for something ${driveWord(h.drive)}` },
      });
    }

    let askedAt = 0;
    const poll = window.setInterval(() => {
      const { analyserRef, hasSound } = latest.current;
      tap.read(hasSound ? analyserRef.current : null);
      if (!isReady || getListen().phase === 'failed') return;
      if (!hasSound) { setListen({ phase: 'silent' }); return; }
      if (getListen().phase === 'silent') setListen({ phase: 'starting' });
      const now = Date.now();
      if (isPicturePaused() || now - askedAt < 980) return;
      const got = tap.last(analyserRef.current);
      if (!got) return;
      askedAt = now;
      const ask: EarAsk = got;
      worker.postMessage(ask, [got.wave.buffer]);
    }, 200);

    let raf = 0, last = performance.now(), key = '', controls: DialControls | null = null, saidAt = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
      last = t;
      if (isPicturePaused()) return;
      clock += dt;
      const { settings: s, vcrPlaybackSpeedRef, animValuesRef, drawParamsDirtyRef, setActiveEffects } = latest.current, state = getListen(), holds = getHolds();
      if (asks !== listenAsks.another) {
        asks = listenAsks.another;
        if (heard && hasLook) {
          const name = s.getGradientDisplayName(s.gradientType);
          shuffleLearning.note('down', { gradient: s.gradientType, effects: s.activeEffects, mood: '', palette: palette || undefined }, 2);
          setListen({ isStaying: false, learned: `Fewer looks like ${name} from now on` });
          newLook(heard, true);
        }
        return;
      }
      if (!hasLook) return;
      const { gradientType, activeEffects, particlesMode, shapesMode, windmillMode, blurType, paletteMode } = s;
      const isOf = `${gradientType}|${activeEffects}|${particlesMode}|${shapesMode}|${windmillMode}|${blurType}|${paletteMode}`;
      if (isOf !== key || !controls) { key = isOf; controls = dialControls(gradientType, activeEffects, { particlesMode, shapesMode, windmillMode, blurType, paletteMode }); }
      const place = new Map(Object.entries(controls).flatMap(([dial, list]) => list.map(c => [c.key, { dial, isEffect: list.length > 0 && activeEffects.some(e => EFFECT_LABELS[e] === c.owner) }] as const)));
      const isFrozen = (k: string) => {
        const at = place.get(k);
        return state.isStaying || (at?.dial === 'motion' && holds.has('speed')) || (at?.dial === 'range' && holds.has('colors')) || holds.has(at?.isEffect ? 'effects' : 'gradient');
      };
      const base = Object.fromEntries([...place.keys()].map(k => [k, readSetting(s, k)]));
      const step = evolver.step(dt, gradientType, controls, base, heard, state.howFar, heldByHand, isFrozen);
      const fade = fades.step(state.isStaying ? 0 : dt, activeEffects);
      if (fade.gone.length) setActiveEffects(prev => prev.filter(e => !fade.gone.includes(e)));
      listenLive.values = step.values; listenLive.dials = step.dials; listenLive.weights = fade.weights; listenLive.on = true;
      vcrPlaybackSpeedRef.current = step.values[SPEED] ?? base[SPEED] ?? vcrPlaybackSpeedRef.current;
      animValuesRef.current.liveSpeeds.playbackSpeed = vcrPlaybackSpeedRef.current;
      drawParamsDirtyRef.current = true;
      if (colors && !state.isStaying && t - colors.putAt > COLOR_STEP_MS) {
        const c = colors, x = Math.min(1, (clock - c.at) / COLOR_SEC), e = x * x * (3 - 2 * x);
        c.putAt = t;
        if (holds.has('colors') || c.from.length !== s.targetColors.length) colors = null;
        else { s.setTargetColors(c.from.map((a, i) => blendRgb(a, c.to[i], e))); if (x >= 1) colors = null; }
      }
      if (t - saidAt > 900) { saidAt = t; setListen({ moving: state.isStaying ? [] : step.moving }); describe(); }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf); window.clearInterval(poll); worker.terminate(); tap.close();
      // The settings catch up with what is on screen, so turning it off changes nothing.
      const { settings: s, setBlendEffects, setActiveEffects } = latest.current, { values, weights } = listenLive;
      for (const k in values) writeSetting(s, k, values[k]);
      const faint = Object.keys(weights).filter(e => weights[e] <= 0.05), partly = Object.fromEntries(Object.entries(weights).filter(([, w]) => w > 0.05 && w < 1));
      if (faint.length) setActiveEffects(prev => prev.filter(e => !faint.includes(e)));
      if (Object.keys(partly).length) setBlendEffects(prev => ({ ...prev, ...partly }));
      setMotionSettings({ level: levelBefore });
      window.setTimeout(() => { if (!isListening()) clearLive(); }, 150);
    };
  }, [isOn]);
  useEffect(() => () => stopListen(), []);
}
