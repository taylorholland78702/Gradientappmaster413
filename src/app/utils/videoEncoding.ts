import { EXPORT_MAX_EDGE, INSTAGRAM_VIDEO } from '../constants/exportOptions';

export const VIDEO_FPS = 30;

// The encoder settings to try, best first. Up to 4K it is H.264: High profile at level 5.2 on desktop, and phones usually
// cannot encode that in real time, so the lower rungs trade bitrate (and, through pickVideoMultiplier, resolution) for
// something the device can do. Above 4K H.264 stops (its levels top out around 4096 wide), so 8K asks for HEVC.
// Bitrate follows the frame size (bits per pixel per frame) instead of one flat number, with the old flat rates as a floor,
// so a 4K take gets about 60 Mbps and an 8K one about 120. Gradients and grain are what compress worst, so the budget
// is generous; the 8K frame size itself is the encoder's ceiling (HEVC level 6.2 stops at about 35.6 million pixels).
const MAX_BITRATE = 150_000_000;
const bitrateFor = (width: number, height: number, framerate: number, bitsPerPixel: number, floor = 0) =>
  Math.min(MAX_BITRATE, Math.max(floor, Math.round(width * height * framerate * bitsPerPixel)));

export function videoEncoderCandidates(width: number, height: number, framerate: number): VideoEncoderConfig[] {
  const big = Math.max(width, height) > 4096;
  const base = big
    ? [
        { codec: 'hvc1.1.6.L186.B0', bitrate: bitrateFor(width, height, framerate, 0.12), hardwareAcceleration: 'prefer-hardware' as const },
        { codec: 'hvc1.1.6.L183.B0', bitrate: bitrateFor(width, height, framerate, 0.09), hardwareAcceleration: 'no-preference' as const },
      ]
    : [
        { codec: 'avc1.640034', bitrate: bitrateFor(width, height, framerate, 0.24, 20_000_000), hardwareAcceleration: 'prefer-hardware' as const },
        { codec: 'avc1.4d0033', bitrate: bitrateFor(width, height, framerate, 0.14, 12_000_000), hardwareAcceleration: 'no-preference' as const },
        { codec: 'avc1.4d0028', bitrate: bitrateFor(width, height, framerate, 0.08, 8_000_000), hardwareAcceleration: 'no-preference' as const },
      ];
  // Each rung is offered twice: asking for MP4-style output (which carries the stream description the muxer needs)
  // first, then without the field for encoders that reject it.
  const format = big ? { hevc: { format: 'hevc' as const } } : { avc: { format: 'avc' as const } };
  return base.flatMap(b => [
    { ...b, width, height, framerate, ...format } as VideoEncoderConfig,
    { ...b, width, height, framerate } as VideoEncoderConfig,
  ]);
}

// Which codec family a config produced, for the muxer's video track.
export const videoCodecKind = (codec: string): 'avc' | 'hevc' => (/^(hvc1|hev1)/.test(codec) ? 'hevc' : 'avc');

// A phone goes up to 4K and steps down from there to what its encoder really takes (8K is desktop only).
export const PHONE_VIDEO_MAX_EDGE = 3840;
// What a take asks for unless 8K is chosen.
export const VIDEO_STANDARD_EDGE = 3840;
export const VIDEO_MAX_EDGE = 7680;

export const VIDEO_EDGE_LADDER = [7680, 3840, 2560, 1920, 1280];

// The render multiplier that puts the canvas's long edge at `longEdge`, nudged until both sides come out even
// (H.264 needs even dimensions).
export function evenVideoScale(cssW: number, cssH: number, longEdge: number): number {
  const long = Math.max(cssW, cssH);
  let mult = Math.min(longEdge / long, EXPORT_MAX_EDGE / long);
  for (let k = 0; k < 60; k++, mult += 0.0007) {
    if (Math.floor(cssW * mult) % 2 === 0 && Math.floor(cssH * mult) % 2 === 0) break;
  }
  return mult;
}

// Picks the largest ladder size whose output the encoder supports. `supports` is asked about the real output size.
// With no way to ask (no WebCodecs: the software fallback is far slower) it stays small.
export async function pickVideoMultiplier(
  cssW: number, cssH: number,
  supports: ((w: number, h: number) => Promise<boolean>) | null,
  maxEdge = VIDEO_STANDARD_EDGE,
): Promise<number> {
  if (!supports) return evenVideoScale(cssW, cssH, VIDEO_EDGE_LADDER[VIDEO_EDGE_LADDER.length - 1]);
  for (const edge of VIDEO_EDGE_LADDER.filter(e => e <= maxEdge)) {
    const mult = evenVideoScale(cssW, cssH, edge);
    let ok = false;
    try { ok = await supports(Math.floor(cssW * mult), Math.floor(cssH * mult)); } catch { ok = false; }
    if (ok) return mult;
  }
  return evenVideoScale(cssW, cssH, VIDEO_EDGE_LADDER[VIDEO_EDGE_LADDER.length - 1]);
}

// Where the recorder looks for the output shape of the take in progress. null records the whole canvas as before. Set by the
// Save popout's Record button, cleared when the take ends.
export const recordTarget: { current: { w: number; h: number } | null } = { current: null };

// Intro / outro fade for a "Track to video" take: the picture (and the sound) rise from black over inSec and fall to black over
// the last outSec of totalSec. All zero (the usual) means no fade. Set while such a take runs, cleared when it ends.
// `clock` reads how far the track has played, so the picture fade follows the music rather than the recorder's own start;
// `gain` is the sound's fade control, ramped by startFadeRamp the moment the track starts playing.
export const recordFade: { inSec: number; outSec: number; totalSec: number; clock: (() => number) | null; gain: GainNode | null } =
  { inSec: 0, outSec: 0, totalSec: 0, clock: null, gain: null };
export const clearRecordFade = (): void => { recordFade.inSec = 0; recordFade.outSec = 0; recordFade.totalSec = 0; recordFade.clock = null; recordFade.gain = null; };
/** Schedules the sound's fade-in and fade-out, counting from `ctxTime` on the gain's audio clock. */
export function startFadeRamp(ctxTime: number): void {
  const g = recordFade.gain;
  if (!g) return;
  const { inSec, outSec, totalSec } = recordFade;
  g.gain.cancelScheduledValues(ctxTime);
  g.gain.setValueAtTime(inSec > 0 ? 0 : 1, ctxTime);
  if (inSec > 0) g.gain.linearRampToValueAtTime(1, ctxTime + inSec);
  if (outSec > 0) {
    g.gain.setValueAtTime(1, ctxTime + Math.max(inSec, totalSec - outSec));
    g.gain.linearRampToValueAtTime(0, ctxTime + totalSec);
  }
}
export const FADE_CHOICES = [0, 1, 2, 3] as const;
/** How visible the take is at `t` seconds in, 0 (black) to 1 (clear). */
export function fadeLevel(t: number, inSec: number, outSec: number, totalSec: number): number {
  let v = 1;
  if (inSec > 0) v = Math.min(v, t / inSec);
  if (outSec > 0 && totalSec > 0) v = Math.min(v, (totalSec - t) / outSec);
  return Math.max(0, Math.min(1, v));
}

// H.264 for Instagram at exactly w x h: High profile level 4.2 first (hardware where there is any), then Main at a slightly lower
// rate for encoders that will not do High. Each is offered with and without the MP4 stream-description field, as above.
export function instagramEncoderCandidates(width: number, height: number): VideoEncoderConfig[] {
  const fps = INSTAGRAM_VIDEO.fps;
  const base = [
    { codec: 'avc1.64002a', bitrate: INSTAGRAM_VIDEO.videoBitrate, hardwareAcceleration: 'prefer-hardware' as const },
    { codec: 'avc1.64002a', bitrate: INSTAGRAM_VIDEO.videoBitrate, hardwareAcceleration: 'no-preference' as const },
    { codec: 'avc1.4d0028', bitrate: Math.round(INSTAGRAM_VIDEO.videoBitrate * 0.85), hardwareAcceleration: 'no-preference' as const },
  ];
  return base.flatMap(b => [
    { ...b, width, height, framerate: fps, avc: { format: 'avc' as const } } as VideoEncoderConfig,
    { ...b, width, height, framerate: fps } as VideoEncoderConfig,
  ]);
}

// Audio sync. The picture follows the sound a moment late (the analyser listens to a window of sound, smooths it, and the frame
// is drawn after that), so in a recording the visual hit lands after the beat. The fix is to delay the soundtrack in the file
// by that much. Positive = soundtrack later, negative = earlier. Set from the Save popout; read when the take is muxed.
export const AUDIO_OFFSETS_MS = [-100, 0, 100, 200, 300] as const;
export const recordAudioOffset: { ms: number } = { ms: 0 };

/** How to shift `total` audio frames by offsetMs: leading silence to add (later) or leading frames to drop (earlier). */
export function audioShiftPlan(total: number, sampleRate: number, offsetMs: number): { pad: number; skip: number; outFrames: number } {
  const n = Math.round((Math.abs(offsetMs) / 1000) * sampleRate);
  const pad = offsetMs > 0 ? n : 0;
  const skip = offsetMs < 0 ? Math.min(n, total) : 0;
  return { pad, skip, outFrames: Math.max(0, total + pad - skip) };
}
