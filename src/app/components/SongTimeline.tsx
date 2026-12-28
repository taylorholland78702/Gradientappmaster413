import type React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowCounterClockwise, MagnifyingGlassMinus, MagnifyingGlassPlus, Pause, Play, Plus, Trash, X } from '@phosphor-icons/react';
import { PICTURE_GRADIENTS } from '../constants/pictureGradients';
import { resolveModulationKey } from '../constants/modulatableParams';
import { bindingLabel } from '../constants/modulationTree';
import { READY_LOOKS } from '../constants/readyLooks';
import { songNow } from '../hooks/useSongTimeline';
import type { SavedPreset } from '../hooks/usePresets';
import { hasClipToKeep, keepCurrentClip, lookUsesPicture } from '../utils/clipStore';
import {
  MAX_CURVES, MAX_LOOKS, changeLook, curveAt, curveRange, drawOver, editTimeline, formatTime, lookIndexAt, moveLook, movePoint, newId, putLook, putPoint,
  removeLook, setCurve, showTimeline, undoTimeline, useTimeline, type CurvePoint, type SongLook, type Timeline,
} from '../utils/songTimeline';
import { AudioParamPicker } from './AudioParamPicker';
import { PresetPicture } from './PresetPicture';
import { SliderRow } from './SliderRow';
import { ChoiceChips } from './choice';

export interface SongTimelineProps {
  isMobile: boolean;
  /** Where the panels beside it end. */
  left: number;
  audioRef: { current: HTMLAudioElement | null };
  /** Makes the picture follow the track instead of the microphone. */
  listenToTrack: () => boolean;
  isRecording: boolean;
  isEncoding: boolean;
  startTrackTake: () => void;
  stopRecording: () => void;
  gradientType: string;
  activeEffects: readonly string[];
  presets: SavedPreset[];
  getCurrentLook: () => unknown;
  takePictureNow: () => string | undefined;
  onFile: () => void;
  onClose: () => void;
}

const RULER = 24, WAVE = 116, ZOOMS = [1, 2, 4, 8, 16];
/** How close, in pixels, counts as on it. */
const NEAR = 12;
type NewLook = Omit<SongLook, 'id' | 'at'>;
type Tool = 'draw' | 'points';
const BTN = 'wav-choice px-2.5 text-[12px] text-white bg-wav-field hover:bg-wav-hover disabled:opacity-40 inline-flex items-center justify-center gap-1.5 whitespace-nowrap';

/** The space between time labels, so they never crowd. */
const labelStep = (secPerPx: number) => [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find(s => s / secPerPx >= 64) ?? 1200;

function drawWave(canvas: HTMLCanvasElement, w: number, from: number, secPerPx: number, song: { peaks: number[]; changes: number[]; duration: number }, line: Timeline, curveId: string | null, tool: Tool) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), h = RULER + WAVE;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const xOf = (t: number) => (t - from) / secPerPx, yOf = (v: number) => RULER + 6 + (1 - v) * (WAVE - 12);
  // Time
  const step = labelStep(secPerPx);
  ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'middle';
  for (let t = Math.floor(from / step) * step; t <= Math.min(song.duration, from + w * secPerPx); t += step) {
    const x = Math.round(xOf(t));
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, 0, 1, h);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillText(formatTime(t), x + 5, RULER / 2);
  }
  // Loudness: one bar every 3 pixels, the loudest moment in it.
  const n = song.peaks.length, mid = RULER + WAVE / 2;
  ctx.fillStyle = curveId ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.45)';
  for (let x = 0; n && x < w; x += 3) {
    const a = Math.floor((from + x * secPerPx) / song.duration * n), b = Math.max(a + 1, Math.floor((from + (x + 3) * secPerPx) / song.duration * n));
    if (a >= n) break;
    let top = 0;
    for (let i = a; i < Math.min(n, b); i++) top = Math.max(top, song.peaks[i]);
    const bar = Math.max(1, top * (WAVE / 2 - 8));
    ctx.fillRect(x, mid - bar, 2, bar * 2);
  }
  // Where the song seems to change
  ctx.fillStyle = '#fff';
  for (const c of song.changes) { const x = xOf(c); ctx.beginPath(); ctx.moveTo(x - 4, RULER - 6); ctx.lineTo(x + 4, RULER - 6); ctx.lineTo(x, RULER); ctx.fill(); }
  // Curves, the chosen one last
  for (const c of [...line.curves].sort((a, b) => Number(a.id === curveId) - Number(b.id === curveId))) {
    const isOn = c.id === curveId;
    if (!c.points.length) continue;
    ctx.beginPath();
    ctx.moveTo(0, yOf(curveAt(c.points, from)!));
    for (const [t, v] of c.points) { const x = xOf(t); if (x > 0 && x < w) ctx.lineTo(x, yOf(v)); }
    const end = Math.min(w, xOf(song.duration));
    ctx.lineTo(end, yOf(curveAt(c.points, from + end * secPerPx)!));
    ctx.lineJoin = 'round'; ctx.lineWidth = isOn ? 2 : 1; ctx.strokeStyle = isOn ? '#fff' : 'rgba(255,255,255,0.4)';
    ctx.stroke();
    if (isOn && tool === 'points') for (const [t, v] of c.points) {
      const x = xOf(t);
      if (x < -6 || x > w + 6) continue;
      ctx.beginPath(); ctx.arc(x, yOf(v), 4.5, 0, Math.PI * 2); ctx.fillStyle = '#0e0e11'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

function LookPicture({ look, className }: { look: SongLook | NewLook; className: string }) {
  if (look.pic) return <span aria-hidden="true" className={`block shrink-0 bg-wav-field ${className}`} style={{ backgroundImage: `url(${look.pic})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />;
  return <PresetPicture id={look.from ?? ''} data={look.data} className={className} />;
}

/** Every look that can go on the timeline: what is on screen, the saved ones, the ready-made ones. */
function LookPicker({ presets, onScreen, onPick }: { presets: SavedPreset[]; onScreen: () => void; onPick: (look: NewLook) => void }) {
  const groups = [
    { label: 'Your presets', looks: [...presets].sort((a, b) => a.name.localeCompare(b.name)).map(p => ({ name: p.name, data: p.data as unknown, from: p.id, ...(p.clip ? { clip: p.clip } : {}) })) },
    ...READY_LOOKS.map(g => ({ label: g.label, looks: g.looks.map(l => ({ name: l.name, data: l.data as unknown, from: l.id, builtin: true })) })),
  ].filter(g => g.looks.length);
  return (<>
    <button type="button" className="wav-choice w-full text-[13px] font-bold bg-white text-black" onClick={onScreen}>Use what’s on screen</button>
    {groups.map(g => (
      <section key={g.label} aria-label={g.label}>
        <h3 className="pt-4 pb-2 text-[13px] font-bold">{g.label}</h3>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))' }}>
          {g.looks.map(l => (
            <button key={l.from} type="button" className="block text-left min-w-0 hover:bg-wav-hover" onClick={() => onPick(l)}>
              <LookPicture look={l} className="w-full" />
              <span className="block truncate py-0.5 text-[12px] leading-4">{l.name}</span>
            </button>
          ))}
        </div>
      </section>
    ))}
  </>);
}

/** The loaded song along the bottom of the picture: which look plays when, and curves that move sliders with it. */
export default function SongTimeline(p: SongTimelineProps) {
  const { isMobile, left, audioRef, isRecording, isEncoding, onClose } = p;
  const { song, line, past } = useTimeline();
  const [isPlaying, setIsPlaying] = useState(false);
  const [at, setAt] = useState(() => audioRef.current?.currentTime ?? 0);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [scroll, setScroll] = useState(0);
  const [lookId, setLookId] = useState<string | null>(null);
  const [curveId, setCurveId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>('draw');
  const [panel, setPanel] = useState<'add' | 'change' | 'curve' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // How tall this is, for what has to stay above it (ShuffleDock).
  useEffect(() => {
    const el = rootRef.current, { style } = document.documentElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => style.setProperty('--wav-timeline-h', `${el.offsetHeight}px`));
    watch.observe(el);
    return () => { watch.disconnect(); style.removeProperty('--wav-timeline-h'); };
  }, []);
  const scroller = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const duration = song?.duration ?? 0;
  const secPerPx = width ? duration / (width * zoom) : 1;
  const look = line.looks.find(l => l.id === lookId), curve = line.curves.find(c => c.id === curveId);
  const busy = isRecording || isEncoding;

  // ── The track ─────────────────────────────────────────────────────────────
  const seek = useCallback((t: number) => {
    const audio = audioRef.current;
    if (!audio || busy) return;
    audio.currentTime = Math.min(Math.max(0, t), Math.max(0, duration - 0.05));
    setAt(audio.currentTime);
  }, [audioRef, busy, duration]);
  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || busy) return;
    if (!audio.paused) { audio.pause(); return; }
    p.listenToTrack();
    void audio.play().catch(() => { /* asked again by the next press */ });
  }, [audioRef, busy, p.listenToTrack]);

  // The line that shows the place moves with the picture, without redrawing the rest.
  const view = useRef({ secPerPx, width, isPlaying: false });
  view.current.secPerPx = secPerPx; view.current.width = width;
  useEffect(() => {
    let raf = 0, told = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const audio = audioRef.current;
      if (!audio) return;
      const t = audio.currentTime, x = t / view.current.secPerPx, box = scroller.current;
      if (headRef.current) headRef.current.style.transform = `translateX(${x}px)`;
      setIsPlaying(!audio.paused);
      // Keeps up with the song when zoomed in.
      if (!audio.paused && box && (x < box.scrollLeft || x > box.scrollLeft + view.current.width - 40)) box.scrollLeft = x - 40;
      if (now - told > 150) { told = now; setAt(t); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audioRef]);

  // ── Drawing it ────────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const measure = () => setWidth(box.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [!!song]);
  useEffect(() => {
    if (canvasRef.current && song && width) drawWave(canvasRef.current, width, scroll * secPerPx, secPerPx, song, line, curveId, tool);
  }, [song, line, width, scroll, secPerPx, curveId, tool]);
  const zoomTo = (next: number) => {
    // The playhead stays where it is on screen, if it is on screen.
    const box = scroller.current, x = at / secPerPx - (box?.scrollLeft ?? 0), keep = x >= 0 && x <= width ? x : width / 2;
    const t = ((box?.scrollLeft ?? 0) + keep) * secPerPx;
    setZoom(next);
    requestAnimationFrame(() => { if (box) box.scrollLeft = t * (width * next) / duration - keep; });
  };

  // ── Pointer on the waveform ───────────────────────────────────────────────
  const drag = useRef<{ kind: 'seek' | 'draw' | 'point'; before: Timeline; stroke: CurvePoint[]; i: number; startX: number; startY: number; moved: boolean } | null>(null);
  const place = (e: React.PointerEvent): { t: number; v: number; x: number; y: number } => {
    const box = canvasRef.current!.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    return { x, y, t: Math.min(duration, Math.max(0, (x + (scroller.current?.scrollLeft ?? 0)) * secPerPx)), v: Math.min(1, Math.max(0, 1 - (y - RULER - 6) / (WAVE - 12))) };
  };
  const snap = (t: number) => song!.changes.find(c => Math.abs(c - t) / secPerPx < 8) ?? t;
  const onDown = (e: React.PointerEvent) => {
    if (busy || e.button !== 0 || !song) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y, t, v } = place(e), base = { before: line, stroke: [[t, v]] as CurvePoint[], i: -1, startX: x, startY: y, moved: false };
    if (y < RULER || !curve) { drag.current = { ...base, kind: 'seek' }; seek(snap(t)); return; }
    if (tool === 'draw') { drag.current = { ...base, kind: 'draw' }; return; }
    const far = (c: CurvePoint) => Math.hypot((c[0] - t) / secPerPx, (c[1] - v) * (WAVE - 12));
    let i = curve.points.reduce((best, c, k) => (far(c) < NEAR * (isMobile ? 1.6 : 1) && (best < 0 || far(c) < far(curve.points[best])) ? k : best), -1);
    let points = curve.points;
    if (i < 0) { points = putPoint(points, t, v); i = points.findIndex(c => Math.abs(c[0] - t) < 0.002); showTimeline(setCurve(line, curve.id, points)); base.moved = true; }
    drag.current = { ...base, stroke: points, kind: 'point', i };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const { x, y, t, v } = place(e);
    if (!d.moved && Math.hypot(x - d.startX, y - d.startY) < 3) return;
    d.moved = true;
    if (d.kind === 'seek') seek(snap(t));
    else if (!curve) return;
    else if (d.kind === 'draw') {
      d.stroke.push([t, v]);
      showTimeline(setCurve(d.before, curve.id, drawOver(d.before.curves.find(c => c.id === curve.id)?.points ?? [], d.stroke, duration)));
    } else showTimeline(setCurve(d.before, curve.id, movePoint(d.stroke, d.i, t, v, duration)));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.kind === 'seek' || !curve) return;
    if (d.moved) { editTimeline(setCurve(line, curve.id, curve.points), { before: d.before }); return; }
    // A press that never moved: with Draw it goes to that moment, on a point it takes the point away.
    if (d.kind === 'draw') seek(d.stroke[0][0]);
    else if (d.stroke.length > 1) editTimeline(setCurve(d.before, curve.id, d.stroke.filter((_, k) => k !== d.i)), { before: d.before });
  };

  // ── Looks ─────────────────────────────────────────────────────────────────
  const put = (what: NewLook, isOnScreen: boolean) => {
    const id = newId();
    if (panel === 'change' && look) {
      editTimeline(changeLook(line, look.id, what));
      songNow.lookId = isOnScreen ? look.id : null;
    } else {
      if (isOnScreen) songNow.lookId = id;
      editTimeline(putLook(line, { ...what, id, at: 0 }, at));
      setLookId(id); setCurveId(null);
    }
    setPanel(null);
  };
  const putOnScreen = async () => {
    const data = p.getCurrentLook(), pic = p.takePictureNow();
    const clip = hasClipToKeep() && lookUsesPicture(data, PICTURE_GRADIENTS) ? await keepCurrentClip() : undefined;
    const names = new Set(line.looks.map(l => l.name));
    let n = line.looks.length + 1;
    while (names.has(`Look ${n}`)) n++;
    put({ name: panel === 'change' && look ? look.name : `Look ${n}`, data, ...(pic ? { pic } : {}), ...(clip ? { clip } : {}) }, true);
  };
  // A different look for every part of the song.
  const fill = () => {
    if (!song) return;
    const parts = song.changes.length ? song.changes : duration > 32 ? [1, 2, 3].map(k => Math.round(duration * k / 4)) : [];
    const pool = READY_LOOKS.flatMap(g => g.looks);
    const looks = [0, ...parts].map((start): SongLook => {
      const l = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      return { id: newId(), at: start, name: l.name, data: l.data, from: l.id, builtin: true };
    });
    editTimeline({ ...line, looks });
  };
  const chooseLook = (l: SongLook, end: number) => {
    setLookId(l.id === lookId ? null : l.id); setCurveId(null); setPanel(null);
    if (at < l.at || at >= end) seek(l.at);
  };
  const edge = useRef<{ id: string; before: Timeline } | null>(null);
  const onEdge = (e: React.PointerEvent, id: string) => {
    if (busy) return;
    e.stopPropagation();
    if (e.type === 'pointerdown') { e.currentTarget.setPointerCapture(e.pointerId); edge.current = { id, before: line }; return; }
    if (!edge.current) return;
    if (e.type === 'pointermove') showTimeline(moveLook(edge.current.before, id, snap(place(e).t), duration));
    else { editTimeline(line, { before: edge.current.before }); edge.current = null; }
  };

  // ── Curves ────────────────────────────────────────────────────────────────
  const addCurve = (param: string) => {
    setPanel(null); setLookId(null);
    const known = line.curves.find(c => c.param === param);
    if (known) { setCurveId(known.id); return; }
    const { min, max } = curveRange(param), now = Number((p.getCurrentLook() as Record<string, unknown>)[resolveModulationKey(param)]);
    // It starts flat, where the slider is now.
    const v = Number.isFinite(now) ? Math.min(1, Math.max(0, (now - min) / (max - min))) : 0.5, id = newId();
    editTimeline({ ...line, curves: [...line.curves, { id, param, points: [[0, Number(v.toFixed(3))]] }] });
    setCurveId(id);
  };
  const removeChosen = () => {
    if (look) { editTimeline(removeLook(line, look.id)); setLookId(null); }
    else if (curve) { editTimeline({ ...line, curves: line.curves.filter(c => c.id !== curve.id) }); setCurveId(null); }
  };

  // ── Keys ──────────────────────────────────────────────────────────────────
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) { if (e.key === 'Escape') setPanel(null); return; }
    const isUndo = (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z';
    if ((e.metaKey || e.ctrlKey) && !isUndo) return;
    if (isUndo) { if (!past.length || busy) return; undoTimeline(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') seek(at + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
    else if ((e.key === 'Delete' || e.key === 'Backspace') && (look || curve) && !busy) removeChosen();
    else if (e.key === 'Escape') { if (panel) setPanel(null); else if (look || curve) { setLookId(null); setCurveId(null); } else if (!busy) onClose(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  // Space plays the song for as long as the timeline is open.
  const toggleRef = useRef(toggle); toggleRef.current = toggle;
  useEffect(() => {
    const onSpace = (e: KeyboardEvent) => {
      if (e.key !== ' ' || !(e.target instanceof HTMLElement) || e.target.closest('input, textarea, button, [contenteditable]')) return;
      e.preventDefault(); e.stopImmediatePropagation(); toggleRef.current();
    };
    window.addEventListener('keydown', onSpace, true);
    return () => window.removeEventListener('keydown', onSpace, true);
  }, []);
  // A panel that opens above must be out of the way when the song changes under it.
  useEffect(() => { setPanel(null); setLookId(null); setCurveId(null); setZoom(1); }, [song?.key]);

  const icon = 'w-4 h-4';
  const range = curve && curveRange(curve.param);
  const scaled = isMobile ? undefined : { zoom: 1.25 };
  const lookNow = line.looks[lookIndexAt(line.looks, at)];
  return (
    <div
      ref={rootRef} role="dialog" aria-label="Song timeline" tabIndex={-1} onKeyDown={onKeyDown}
      className={`${isMobile ? 'wav-mobile ' : ''}fixed right-0 bottom-0 z-[45] bg-wav-surface border-t border-wav-line-strong text-white outline-none select-none`}
      style={{ left, paddingBottom: 'env(safe-area-inset-bottom, 0px)', '--ctl-h': isMobile ? '44px' : '32px' } as React.CSSProperties}
    >
      {panel && (
        <div
          className="absolute bottom-full right-0 left-0 overflow-y-auto overscroll-contain bg-wav-surface border-t border-r border-wav-line-strong p-3"
          style={{ maxHeight: 'min(46vh, 420px)', maxWidth: panel === 'curve' ? 420 : 720 }}
        >
          <div className="flex items-center justify-between pb-2 -mt-1">
            <h2 className="text-[14px] font-semibold">{panel === 'curve' ? 'Which slider should follow a curve?' : panel === 'change' ? `Change ${look?.name ?? 'the look'}` : line.looks.length ? `New look at ${formatTime(at)}` : 'The look that starts the song'}</h2>
            <button type="button" aria-label="Close the list" onClick={() => setPanel(null)} className="w-9 h-9 -mr-2 flex items-center justify-center hover:bg-wav-hover"><X weight="bold" className={icon} /></button>
          </div>
          {panel === 'curve'
            ? <div style={scaled}><AudioParamPicker value="" onChange={addCurve} gradientType={p.gradientType} activeEffects={p.activeEffects} startOpen /></div>
            : <LookPicker presets={p.presets} onScreen={() => { void putOnScreen(); }} onPick={l => put(l, false)} />}
        </div>
      )}

      <div className="flex items-center gap-1.5 px-3 py-2">
        {song && <button type="button" className={`${BTN} shrink-0`} aria-label={isPlaying ? 'Pause' : 'Play'} disabled={busy} onClick={toggle}>{isPlaying ? <Pause weight="fill" className={icon} /> : <Play weight="fill" className={icon} />}</button>}
        <div className="flex-1 min-w-0 px-1.5 leading-tight">
          <p className="text-[13px] font-semibold truncate">{song ? song.name.replace(/\.[^.]+$/, '') : 'Song timeline'}</p>
          {song && <p className="text-[12px] text-wav-text-2 tabular-nums truncate">{isRecording ? 'Recording ' : ''}{formatTime(at)} / {formatTime(duration)}{lookNow && !isMobile ? ` · ${lookNow.name}` : ''}</p>}
        </div>
        {song && (<>
          <button type="button" className={BTN} aria-label="Undo" title="Undo the last change to the timeline" disabled={!past.length || busy} onClick={undoTimeline}><ArrowCounterClockwise className={icon} /></button>
          {!isMobile && <button type="button" className={BTN} aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => zoomTo(ZOOMS[ZOOMS.indexOf(zoom) - 1])}><MagnifyingGlassMinus className={icon} /></button>}
          <button type="button" className={BTN} aria-label="Zoom in" title={isMobile ? 'Zoom in, then back out' : undefined} disabled={!isMobile && zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => zoomTo(ZOOMS[(ZOOMS.indexOf(zoom) + 1) % ZOOMS.length])}><MagnifyingGlassPlus className={icon} />{isMobile && zoom > 1 && `${zoom}×`}</button>
          <button
            type="button" className="wav-choice px-3 text-[12px] font-bold bg-white text-black whitespace-nowrap disabled:opacity-40" disabled={isEncoding}
            title="Plays the song from the start and records it with its sound. It takes as long as the song."
            onClick={() => { if (isRecording) { p.stopRecording(); audioRef.current?.pause(); } else { setPanel(null); p.startTrackTake(); } }}
          >{isEncoding ? 'Finishing…' : isRecording ? 'Stop' : isMobile ? 'Record' : 'Record video'}</button>
        </>)}
        <button type="button" aria-label="Close the timeline" disabled={busy} onClick={onClose} className="w-9 h-9 shrink-0 -mr-1.5 flex items-center justify-center hover:bg-wav-hover disabled:opacity-40"><X weight="bold" className={icon} /></button>
      </div>

      {!song ? (
        <div className="flex flex-col items-center gap-3 px-6 pt-4 pb-8 text-center">
          <p className="max-w-[46ch] text-[13px] text-wav-text-2">Load a song, choose which look plays when, and draw curves that move the sliders along with it. The song stays on this device.</p>
          <button type="button" className="wav-choice px-4 text-[13px] font-bold bg-white text-black" onClick={p.onFile}>Choose a song</button>
        </div>
      ) : (<>
        <div className={busy ? 'pointer-events-none' : ''} onPointerDown={() => rootRef.current?.focus({ preventScroll: true })}>
          <div ref={scroller} className="relative overflow-x-auto overflow-y-hidden overscroll-x-contain border-y border-wav-line" onScroll={e => setScroll(e.currentTarget.scrollLeft)}>
            <div className="relative" style={{ width: `${zoom * 100}%` }}>
              <canvas
                ref={canvasRef} role="slider" tabIndex={0} aria-label="Place in the song" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(at)} aria-valuetext={formatTime(at)}
                className={`block sticky left-0 outline-none ${curve ? 'cursor-crosshair' : 'cursor-pointer'}`} style={{ width, height: RULER + WAVE, touchAction: 'none' }}
                onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
              />
              <div role="group" aria-label="Looks" className="relative border-t border-wav-line" style={{ height: 48 }}>
                {line.looks.map((l, i) => {
                  const end = line.looks[i + 1]?.at ?? duration, isOn = l.id === lookId;
                  return (
                    <div key={l.id} className="absolute inset-y-0 overflow-clip border-r border-wav-surface" style={{ left: `${l.at / duration * 100}%`, width: `${(end - l.at) / duration * 100}%` }}>
                      <button
                        type="button" aria-pressed={isOn} aria-label={`${l.name}, ${formatTime(l.at)} to ${formatTime(end)}`} onClick={() => chooseLook(l, end)}
                        className={`block w-full h-full text-left ${isOn ? 'wav-on' : 'bg-wav-field hover:bg-wav-hover'}`}
                      >
                        {/* Stays in sight while its part is scrolled past. */}
                        <span className="sticky left-0 inline-flex items-center gap-2 max-w-full h-full pr-2">
                          <LookPicture look={l} className="h-full" />
                          <span className="min-w-0 truncate text-[12px]">{l.name}</span>
                        </span>
                      </button>
                      {i > 0 && (
                        <span
                          aria-hidden="true" title="Drag to change when it starts" className="absolute inset-y-0 left-0 cursor-ew-resize flex items-center" style={{ width: isMobile ? 22 : 12, touchAction: 'none' }}
                          onPointerDown={e => onEdge(e, l.id)} onPointerMove={e => onEdge(e, l.id)} onPointerUp={e => onEdge(e, l.id)} onPointerCancel={e => onEdge(e, l.id)}
                        ><span className="w-[3px] h-full bg-white" /></span>
                      )}
                    </div>
                  );
                })}
                {!line.looks.length && (
                  <div className="sticky left-0 h-full flex items-center gap-2 px-3" style={{ width }}>
                    <button type="button" className={BTN} onClick={fill} title="Puts a ready-made look on each part of the song. Change any of them after.">Fill it for me</button>
                    <span className="min-w-0 truncate text-[12px] text-wav-text-2">{isMobile ? 'or add looks yourself' : 'A look for each part of the song, or add them yourself'}</span>
                  </div>
                )}
              </div>
              <div ref={headRef} aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-px bg-wav-recording pointer-events-none"><span className="absolute top-0 -left-[4px] w-[9px] h-[9px] bg-wav-recording" /></div>
            </div>
          </div>
        </div>

        <div className={`flex flex-wrap items-center gap-1.5 px-3 py-2 min-h-[48px] ${busy ? 'opacity-40 pointer-events-none' : ''}`}>
          <button type="button" className={BTN} aria-expanded={panel === 'add'} disabled={line.looks.length >= MAX_LOOKS} onClick={() => setPanel(panel === 'add' ? null : 'add')}><Plus weight="bold" className="w-3 h-3" />Look</button>
          <button type="button" className={BTN} aria-expanded={panel === 'curve'} disabled={line.curves.length >= MAX_CURVES} onClick={() => setPanel(panel === 'curve' ? null : 'curve')}><Plus weight="bold" className="w-3 h-3" />Curve</button>
          {line.curves.length > 0 && <span aria-hidden="true" className="w-px h-5 mx-1 bg-wav-line-strong" />}
          {line.curves.map(c => (
            <button key={c.id} type="button" aria-pressed={c.id === curveId} onClick={() => { setCurveId(c.id === curveId ? null : c.id); setLookId(null); setPanel(null); }} className={`wav-choice text-[12px] whitespace-nowrap ${c.id === curveId ? 'wav-on' : 'bg-wav-field text-wav-text-2 hover:bg-wav-hover'}`} style={{ paddingInline: 10 }}>{bindingLabel(c.param)}</button>
          ))}
          {(look || curve) && <span className={isMobile ? 'basis-full' : 'flex-1'} />}
          {look && (<>
            <span className="text-[12px] text-wav-text-2 tabular-nums px-1 truncate max-w-[40vw]">{look.name}, from {formatTime(look.at)}</span>
            <button type="button" className={BTN} onClick={() => setPanel(panel === 'change' ? null : 'change')}>Change</button>
            <button type="button" className={BTN} aria-label={`Remove ${look.name}`} title="Remove (Delete)" onClick={removeChosen}><Trash className={icon} /></button>
          </>)}
          {curve && range && (<>
            <div style={scaled} className={isMobile ? 'flex-1 min-w-[180px]' : 'w-[230px]'}>
              <SliderRow
                label={`At ${formatTime(at)}`} title="The curve's place at the red line. Moving it puts a point there." min={range.min} max={range.max} step={(range.max - range.min) / 100}
                value={range.min + (range.max - range.min) * (curveAt(curve.points, at) ?? 0)}
                onChange={v => editTimeline(setCurve(line, curve.id, putPoint(curve.points, at, (v - range.min) / (range.max - range.min))), { what: `at ${curve.id}` })}
              />
            </div>
            <div className={isMobile ? 'w-[112px]' : 'w-[130px]'}><ChoiceChips<Tool> ariaLabel="How to change the curve" value={tool} onChange={setTool} options={[{ id: 'draw', label: 'Draw', title: 'Draw the line by hand' }, { id: 'points', label: 'Points', title: 'Press to add a point, drag to move it, press it to remove it' }]} /></div>
            <button type="button" className={BTN} aria-label={`Remove the ${bindingLabel(curve.param)} curve`} title="Remove (Delete)" onClick={removeChosen}><Trash className={icon} /></button>
          </>)}
        </div>
      </>)}
    </div>
  );
}
