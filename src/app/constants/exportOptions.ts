// Save PNG options. Size is the exported image's long edge; Aspect crops the
// center of what's on screen to that shape ('screen' keeps the window's own).
export type ExportSize = 'screen' | '1080' | '4k' | '8k';
export type ExportAspect = 'screen' | '1:1' | '4:5' | '16:9' | '9:16';
export const EXPORT_SIZES: { id: ExportSize; label: string; longEdge: number }[] = [
  { id: 'screen', label: 'Screen', longEdge: 0 },
  { id: '1080', label: '1080p', longEdge: 1920 },
  { id: '4k', label: '4K', longEdge: 3840 },
  { id: '8k', label: '8K', longEdge: 7680 },
];
export const EXPORT_ASPECTS: { id: ExportAspect; label: string; ratio: number }[] = [
  { id: 'screen', label: 'Screen', ratio: 0 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];
// Record Video writes 4K unless 8K is chosen (and the device can encode it): the long edge of the take, the artwork is
// re-rendered at that size.
export const VIDEO_LONG_EDGE = 3840;
export type VideoSize = '4k' | '8k';
export const VIDEO_SIZES: { id: VideoSize; label: string; longEdge: number }[] = [
  { id: '4k', label: '4K', longEdge: 3840 },
  { id: '8k', label: '8K', longEdge: 7680 },
];

// Canvas backing-store ceilings: one edge, and total pixels (about 36 MB of RGBA x4).
export const EXPORT_MAX_EDGE = 8192;
export const EXPORT_MAX_PIXELS = 40_000_000;

// "Wallpaper": the one PNG the app saves. It is shaped like this device's screen and its long edge is 8K (7680),
// scaled down only if it would pass the canvas ceilings above.
export const WALLPAPER_LONG_EDGE = 7680;
export function wallpaperTarget(screenWidth: number, screenHeight: number): { w: number; h: number } {
  const sw = Math.max(1, screenWidth), sh = Math.max(1, screenHeight);
  const k0 = WALLPAPER_LONG_EDGE / Math.max(sw, sh);
  let w = Math.max(1, Math.round(sw * k0));
  let h = Math.max(1, Math.round(sh * k0));
  const k = Math.min(1, EXPORT_MAX_EDGE / Math.max(w, h), Math.sqrt(EXPORT_MAX_PIXELS / (w * h)));
  if (k < 1) { w = Math.max(1, Math.floor(w * k)); h = Math.max(1, Math.floor(h * k)); }
  return { w, h };
}

// The centered region of a width x height source with the given shape (width / height), in the source's pixels.
export function centerCrop(srcW: number, srcH: number, ratio: number): { x: number; y: number; w: number; h: number } {
  let w = srcW, h = srcH;
  if (ratio > 0) { if (srcW / srcH > ratio) w = srcH * ratio; else h = srcW / ratio; }
  return { x: (srcW - w) / 2, y: (srcH - h) / 2, w, h };
}

// Instagram outputs for Record Video. Instagram re-encodes everything it is given and shows at most 1080 pixels across, so the
// useful sizes are exactly these: a square, a 4:5 portrait (the tallest feed shape) and a 9:16 tall frame for Reels, 1080 wide. Larger files only get
// scaled down again and lose detail to its recompression, which is hardest on the smooth gradients and fine grain this app makes.
export type VideoTargetId = 'screen' | 'ig-square' | 'ig-portrait' | 'reel';
export interface VideoTarget { id: VideoTargetId; label: string; w: number; h: number; title: string }
export const VIDEO_TARGETS: VideoTarget[] = [
  { id: 'screen', label: 'Screen', w: 0, h: 0, title: 'The shape of this window, recorded at 4K (8K on a computer that can)' },
  { id: 'ig-square', label: 'Square', w: 1080, h: 1080, title: 'Instagram square, 1080 x 1080 (1:1)' },
  { id: 'ig-portrait', label: '4:5', w: 1080, h: 1350, title: 'Instagram portrait, 1080 x 1350 (4:5), the tallest shape the feed shows uncropped' },
  { id: 'reel', label: '9:16', w: 1080, h: 1920, title: 'Reels, Stories and TikTok, 1080 x 1920 (9:16)' },
];
export const videoTargetById = (id: string | null | undefined): VideoTarget =>
  VIDEO_TARGETS.find(t => t.id === id) ?? VIDEO_TARGETS[0];

// What an Instagram take is encoded with: H.264 (High profile) in an MP4 at 30 fps, 12 Mbps video and 192 kbps AAC.
// 12 Mbps is a little over Instagram's own target, so its re-encode starts from a clean source without a huge upload;
// it works out at about 1.5 MB per second of video.
export const INSTAGRAM_VIDEO = { fps: 30, videoBitrate: 12_000_000, audioBitrate: 192_000 } as const;
export const estimateTakeMegabytes = (seconds: number, withAudio = true): number =>
  Math.round(((INSTAGRAM_VIDEO.videoBitrate + (withAudio ? INSTAGRAM_VIDEO.audioBitrate : 0)) * seconds) / 8 / 1_000_000);

// Auto-stop choices for a take started from the Save popout (0 = until you press Record again).
export const TAKE_LENGTHS = [0, 15, 30, 60, 90] as const;
export type TakeLength = typeof TAKE_LENGTHS[number];

// The render multiplier at which the centered crop of a cssW x cssH canvas, shaped w x h, is at least w x h pixels, so the
// crop is only ever scaled down into the output and never up.
export function targetMultiplier(cssW: number, cssH: number, w: number, h: number): number {
  const crop = centerCrop(cssW, cssH, w / h);
  return Math.max(w / crop.w, h / crop.h);
}
