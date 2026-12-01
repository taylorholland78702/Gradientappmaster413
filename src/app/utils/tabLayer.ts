import { centerCrop } from '../constants/exportOptions';
import { recordTarget } from './videoEncoding';

// The tab picture: while listening to a browser tab (for example a second app that makes the sound), the picture of that tab
// can be shown as a layer over the artwork, and so appears in a recorded clip too. This module holds the shared state and draws
// the layer; the hook that opens the share picker feeds it a video stream, and the Audio panel chooses the layout.
//   overlay  the tab's picture is added over the artwork (screen blend), so bright lines on black glow over it
//   split    the artwork becomes a square on top and the tab fills the rest (needs a tall shape such as 4:5)
//   inset    the tab sits in a small window in the lower right corner
export type LayerLayout = 'off' | 'overlay' | 'split' | 'inset';
export const LAYER_LAYOUTS: { id: LayerLayout; label: string; title: string }[] = [
  { id: 'off', label: 'Off', title: 'Use only the sound of the shared tab' },
  { id: 'overlay', label: 'Overlay', title: 'Show the tab over the artwork, glowing where it is bright' },
  { id: 'split', label: 'Split', title: 'Artwork on top, the tab below (needs the 4:5 shape)' },
  { id: 'inset', label: 'Inset', title: 'The tab in a small window in the corner' },
];

export const tabLayer: {
  layout: LayerLayout;
  ratio: number;                       // width / height of the recorded shape (0 = the whole window), set from the Record shape
  video: HTMLVideoElement | null;
  active: boolean;                     // a layout is chosen and a picture is arriving
  share: null | (() => void);          // opens the browser's share picker again (set by the audio hook)
} = { layout: 'off', ratio: 0, video: null, active: false, share: null };

const listeners = new Set<() => void>();
export const onTabLayerChange = (fn: () => void): (() => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const refresh = () => { tabLayer.active = tabLayer.layout !== 'off' && !!tabLayer.video; listeners.forEach(fn => fn()); };

export const hasTabPicture = (): boolean => !!tabLayer.video;
export function setTabLayerLayout(layout: LayerLayout): void { tabLayer.layout = layout; refresh(); }
export function setTabLayerRatio(ratio: number): void { tabLayer.ratio = ratio > 0 ? ratio : 0; }

export function attachTabLayerVideo(stream: MediaStream): void {
  detachTabLayerVideo();
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.autoplay = true;
  v.srcObject = stream;
  void v.play().catch(() => { /* starts when the first frame arrives */ });
  tabLayer.video = v;
  refresh();
}

export function detachTabLayerVideo(): void {
  const v = tabLayer.video;
  tabLayer.video = null;
  if (v) {
    const s = v.srcObject as MediaStream | null;
    s?.getTracks().forEach(t => t.stop());
    v.srcObject = null;
  }
  refresh();
}

let snap: HTMLCanvasElement | null = null;

// Draws the layer onto the finished frame. W and H are the drawing size in the canvas's own units (the canvas may hold more
// pixels than that). The layout is placed inside the part of the frame a recording will keep, so what shows here is what the
// clip has.
export function drawTabLayer(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, W: number, H: number): void {
  const v = tabLayer.video, layout = tabLayer.layout;
  if (layout === 'off' || !v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) return;
  const t = recordTarget.current;
  const R = centerCrop(W, H, t ? t.w / t.h : tabLayer.ratio);
  // draw the picture to fill a box, cropping the sides or the top as needed
  const cover = (dx: number, dy: number, dw: number, dh: number) => {
    const s = Math.max(dw / v.videoWidth, dh / v.videoHeight), sw = dw / s, sh = dh / s;
    ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, dx, dy, dw, dh);
  };
  ctx.save();
  if (layout === 'overlay') {
    ctx.globalCompositeOperation = 'screen';
    cover(R.x, R.y, R.w, R.h);
  } else if (layout === 'split' && R.h > R.w * 1.05) {
    const k = canvas.width / W;
    if (!snap) snap = document.createElement('canvas');
    if (snap.width !== canvas.width || snap.height !== canvas.height) { snap.width = canvas.width; snap.height = canvas.height; }
    const sctx = snap.getContext('2d');
    if (sctx) {
      sctx.clearRect(0, 0, snap.width, snap.height);
      sctx.drawImage(canvas, 0, 0);
      ctx.fillStyle = '#05060a';
      ctx.fillRect(R.x, R.y, R.w, R.h);
      ctx.drawImage(snap, R.x * k, (R.y + (R.h - R.w) / 2) * k, R.w * k, R.w * k, R.x, R.y, R.w, R.w);
      cover(R.x, R.y + R.w, R.w, R.h - R.w);
    }
  } else {
    // inset, and the fallback for Split when the shape is not tall enough
    const s = R.w * 0.34, m = R.w * 0.04, x = R.x + R.w - s - m, y = R.y + R.h - s - m;
    ctx.fillStyle = '#05060a';
    ctx.fillRect(x, y, s, s);
    cover(x, y, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, R.w / 700);
    ctx.strokeRect(x, y, s, s);
  }
  ctx.restore();
}

if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __tabLayer?: unknown }).__tabLayer = { tabLayer, attachTabLayerVideo, setTabLayerLayout };
