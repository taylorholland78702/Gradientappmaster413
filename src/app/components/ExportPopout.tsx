import { ChoiceChips, choice } from './choice';
import { usePoster } from '../hooks/usePoster';
import { POSTER_LAYOUTS, POSTER_TYPES, POSTER_SHAPES } from '../utils/poster';
import { FADE_CHOICES } from '../utils/videoEncoding';
import { useGifLoop, GIF_LOOP_LENGTHS } from '../hooks/useGifLoop';
import { AudioMeter } from './AudioMeter';
import { PictureRate } from './PictureRate';
import { cssBlock, svgFile, lottieJson, tokensJson, handoffShape, type HandoffLook } from '../utils/handoff';
import { embedSnippet, type EmbedKind } from '../utils/shareExport';
import { AUDIO_OFFSETS_MS } from '../utils/videoEncoding';
import { wallpaperTarget, VIDEO_SIZES, VIDEO_TARGETS, TAKE_LENGTHS, INSTAGRAM_VIDEO, estimateTakeMegabytes, videoTargetById, type VideoSize, type VideoTargetId, type TakeLength } from '../constants/exportOptions';

// The "Save & share" popout: one Save PNG button (an 8K image shaped like this screen) and the embed snippets.
export function ExportPopout({
  isMobile, closePopover, copiedKey, copyText, currentPlayerUrl, getHandoffLook, saveWallpaper, videoSize, setVideoSize, videoTarget, setVideoTarget, takeLength, setTakeLength, audioOffset, setAudioOffset, fadeIn, setFadeIn, fadeOut, setFadeOut, startTrackTake, hasTrackFile, savePoster, audioHasSource, getAudioAnalyser, recordVideo, toggleGifRecording,
}: {
  isMobile: boolean;
  closePopover: () => void;
  copiedKey: string | null; copyText: (key: string, text: string) => void; currentPlayerUrl: () => string; getHandoffLook: () => HandoffLook;
  saveWallpaper: () => void;
  videoSize: VideoSize; setVideoSize: (v: VideoSize) => void;
  videoTarget: VideoTargetId; setVideoTarget: (v: VideoTargetId) => void;
  takeLength: TakeLength; setTakeLength: (v: TakeLength) => void;
  audioOffset: number; setAudioOffset: (v: number) => void;
  fadeIn: number; setFadeIn: (v: number) => void; fadeOut: number; setFadeOut: (v: number) => void;
  startTrackTake: () => Promise<void>; hasTrackFile: boolean; savePoster: (w: number, h: number) => void;
  audioHasSource: boolean; getAudioAnalyser: () => AnalyserNode | null;
  recordVideo: () => void; toggleGifRecording: () => void;
}) {
  const png = wallpaperTarget(window.screen.width, window.screen.height);
  const target = videoTargetById(videoTarget);
  const aimed = target.id !== 'screen';
  return (<>
      <button
        onClick={() => { saveWallpaper(); closePopover(); }}
        title={`An 8K PNG shaped like this screen (${png.w}×${png.h})`}
        className="wav-choice text-[11px] font-semibold transition-all bg-white text-black"
      >Save PNG</button>
      {/* The desktop rail has its own Record buttons; on a phone both start here and stop from the capture button. */}
      {isMobile && (
        <div className="grid grid-cols-2 gap-1">
          <button onClick={() => { closePopover(); recordVideo(); }} className={choice(false, 'font-semibold')}>Record video</button>
          <button onClick={() => { closePopover(); toggleGifRecording(); }} className={choice(false, 'font-semibold')}>Record GIF</button>
        </div>
      )}
      {!isMobile && <p className="text-[10px] text-wav-text-3">The S key saves it too.</p>}
      <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
        <span className="text-[10px] text-wav-text-2" title="The shape and size of the Record button's video">Record shape</span>
        <ChoiceChips
          ariaLabel="Record shape"
          options={VIDEO_TARGETS.map(o => ({ id: o.id, label: o.label, title: o.title }))}
          value={videoTarget}
          onChange={setVideoTarget}
        />
        {aimed && (
          <p className="text-[10px] text-wav-text-3">
            {target.w} × {target.h} · H.264 · {INSTAGRAM_VIDEO.videoBitrate / 1_000_000} Mbps · 30 fps. The middle of the picture is what is recorded.
          </p>
        )}
        <PictureRate />
        <AudioMeter hasSource={audioHasSource} getAnalyser={getAudioAnalyser} />
        <span className="text-[10px] text-wav-text-2 pt-1" title="Stops the take by itself so every clip is the same length">Stop after</span>
        <ChoiceChips
          ariaLabel="Stop after"
          options={TAKE_LENGTHS.map(n => ({ id: n, label: n === 0 ? 'Manual' : `${n}s`, title: n === 0 ? 'Records until you press Record again' : `Stops by itself after ${n} seconds` }))}
          value={takeLength}
          onChange={setTakeLength}
        />
        <span className="text-[10px] text-wav-text-2 pt-1" title="Delays the sound in the file so it lines up with the picture. The picture follows the sound a moment late, so a little delay makes beats land on the hit">Audio sync</span>
        <ChoiceChips
          ariaLabel="Audio sync"
          options={AUDIO_OFFSETS_MS.map(n => ({ id: n, label: n === 0 ? '0' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`, title: n === 0 ? 'Sound and picture as recorded' : `${n > 0 ? 'Sound later' : 'Sound earlier'} by ${Math.abs(n)} ms` }))}
          value={audioOffset}
          onChange={setAudioOffset}
        />
        {hasTrackFile && (<>
          <span className="text-[10px] text-wav-text-2 pt-1" title="Records the loaded track from its first second to its last, fading in and out, and stops when it ends">Track to video</span>
          <ChoiceChips
            ariaLabel="Intro fade"
            options={FADE_CHOICES.map(n => ({ id: n, label: n === 0 ? 'In: none' : `In ${n}s`, title: n === 0 ? 'Starts at full picture and sound' : `Picture and sound rise from black over ${n} seconds` }))}
            value={fadeIn}
            onChange={setFadeIn}
          />
          <ChoiceChips
            ariaLabel="Outro fade"
            options={FADE_CHOICES.map(n => ({ id: n, label: n === 0 ? 'Out: none' : `Out ${n}s`, title: n === 0 ? 'Ends at full picture and sound' : `Picture and sound fall to black over the last ${n} seconds` }))}
            value={fadeOut}
            onChange={setFadeOut}
          />
          <button
            type="button"
            onClick={() => { void startTrackTake(); }}
            title="Plays the loaded track from the start and records it to the end, using the shape set above"
            className="wav-choice text-[11px] font-semibold transition-all bg-white text-black"
          >Record whole track</button>
          <p className="text-[10px] text-wav-text-3">Plays in real time, so it takes as long as the track. Keep this tab open and visible.</p>
        </>)}
        {aimed && takeLength > 0 && (
          <p className="text-[10px] text-wav-text-3">About {estimateTakeMegabytes(takeLength)} MB for {takeLength} seconds with sound.</p>
        )}
      </div>
      <PosterRow savePoster={savePoster} />
      <GifLoopRow />
      {!isMobile && <LiveOutputRow copiedKey={copiedKey} copyText={copyText} />}
      {!isMobile && !aimed && (
        <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
          <span className="text-[10px] text-wav-text-2" title="How big the Record button's video is">Video size</span>
          <ChoiceChips
            ariaLabel="Video size"
            options={VIDEO_SIZES.map(o => ({ id: o.id, label: o.label, title: o.id === '8k' ? 'Needs a computer that can encode 8K (HEVC); otherwise it records at 4K. Slower to render and a much bigger file.' : 'Up to 4K, with a high bitrate' }))}
            value={videoSize}
            onChange={setVideoSize}
          />
        </div>
      )}
      <HandoffRow getLook={getHandoffLook} copiedKey={copiedKey} copyText={copyText} />
      <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
        <span className="text-[10px] text-wav-text-2" title="A snippet that shows this look, live, on any web page">Embed on a website</span>
        <div className="flex gap-1">
          {([['box', 'Box 16:9'], ['background', 'Background']] as [EmbedKind, string][]).map(([kind, label]) => (
            <button
              key={kind}
              onClick={() => copyText(`embed-${kind}`, embedSnippet(currentPlayerUrl(), kind))}
              title={kind === 'box' ? 'A responsive 16:9 frame' : 'Pinned behind the whole page'}
              className={choice(copiedKey === `embed-${kind}`, 'flex-1')}
            >{copiedKey === `embed-${kind}` ? 'Copied' : label}</button>
          ))}
        </div>
      </div>
  </>);
}

// GIF length: record by hand, or a fixed length whose end is blended into its start so it repeats without a jump.
function GifLoopRow() {
  const [loop, setLoop] = useGifLoop();
  return (
    <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
      <span className="text-[10px] text-wav-text-2" title="How the Record GIF button ends a clip">GIF loop</span>
      <ChoiceChips
        ariaLabel="GIF loop"
        options={GIF_LOOP_LENGTHS.map(n => ({ id: n, label: n === 0 ? 'Manual' : `${n}s`, title: n === 0 ? 'Records until you press Record GIF again' : `Records ${n} seconds, then blends the end into the start so the clip loops without a jump` }))}
        value={loop}
        onChange={setLoop}
      />
      {loop > 0 && <p className="text-[10px] text-wav-text-3">Stops by itself and loops cleanly. Turn the sound off for the cleanest result.</p>}
    </div>
  );
}

// A second window that mirrors this one with no controls, for a projector or a capture app (OBS, a virtual camera).
const liveOutputUrl = () => `${window.location.origin}${window.location.pathname}?display=1`;
function LiveOutputRow({ copiedKey, copyText }: { copiedKey: string | null; copyText: (key: string, text: string) => void }) {
  return (
    <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
      <span className="text-[10px] text-wav-text-2" title="A clean second window that follows this one live">Live output</span>
      <div className="flex gap-1">
        <button
          onClick={() => { window.open(liveOutputUrl(), 'wavLiveOutput', 'popup,width=1280,height=720'); }}
          title="Opens a window with no controls that follows everything you change here"
          className={choice(false, 'flex-1')}
        >Open window</button>
        <button
          onClick={() => copyText('live-output', liveOutputUrl())}
          title="Copy the link to open it on another screen"
          className={choice(copiedKey === 'live-output', 'flex-1')}
        >{copiedKey === 'live-output' ? 'Copied' : 'Copy link'}</button>
      </div>
      <p className="text-[10px] text-wav-text-3">Double-click it for full screen. To stream, capture that window in OBS or your video-call app.</p>
    </div>
  );
}

// Design handoff: this look's palette and shape as CSS, SVG, Lottie or tokens, for dropping into a design tool or a site.
const saveText = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
};
function HandoffRow({ getLook, copiedKey, copyText }: { getLook: () => HandoffLook; copiedKey: string | null; copyText: (key: string, text: string) => void }) {
  const shape = handoffShape(getLook().gradientType);
  const hint = shape === 'conic' ? 'a sweep (Lottie shows it as a turning ramp)' : shape === 'radial' ? 'a glow from the middle' : 'a ramp at this angle';
  return (
    <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
      <span className="text-[10px] text-wav-text-2" title="This look's colours and overall shape, for a design tool or a website">Design handoff</span>
      <div className="grid grid-cols-2 gap-1">
        <button onClick={() => copyText('handoff-css', cssBlock(getLook()))} title="CSS custom properties and the gradient" className={choice(copiedKey === 'handoff-css', 'min-w-0')}>{copiedKey === 'handoff-css' ? 'Copied' : 'Copy CSS'}</button>
        <button onClick={() => copyText('handoff-tokens', tokensJson(getLook()))} title="The palette as design tokens (JSON)" className={choice(copiedKey === 'handoff-tokens', 'min-w-0')}>{copiedKey === 'handoff-tokens' ? 'Copied' : 'Copy tokens'}</button>
        <button onClick={() => saveText('wav-gradient.svg', svgFile(getLook()), 'image/svg+xml')} title="A 1920 × 1080 vector file" className={choice(false, 'min-w-0')}>Save SVG</button>
        <button onClick={() => saveText('wav-gradient.json', lottieJson(getLook()), 'application/json')} title="A 4 second looping Lottie animation" className={choice(false, 'min-w-0')}>Save Lottie</button>
      </div>
      <p className="text-[10px] text-wav-text-3">Colours and shape only: {hint}. The live pattern is drawn by the app and cannot be written out.</p>
    </div>
  );
}

// Poster mode: the look as a still print with a headline and a line under it, at a print-friendly size and shape.
function PosterRow({ savePoster }: { savePoster: (w: number, h: number) => void }) {
  const [poster, setPoster] = usePoster();
  const shape = POSTER_SHAPES.find(x => x.id === poster.shape) ?? POSTER_SHAPES[0];
  const field = 'w-full text-[11px] text-white bg-wav-field border border-wav-line rounded px-2 py-1 outline-none focus:border-white';
  return (
    <div className="flex flex-col gap-1 pt-1 border-t border-wav-line">
      <span className="text-[10px] text-wav-text-2" title="Saves the look as a still print with type set over it">Poster</span>
      <input aria-label="Poster headline" className={field} placeholder="Headline" maxLength={80} value={poster.headline} onChange={(e) => setPoster({ headline: e.target.value })} />
      <input aria-label="Poster line" className={field} placeholder="A line under it (date, place, credits)" maxLength={160} value={poster.subline} onChange={(e) => setPoster({ subline: e.target.value })} />
      <ChoiceChips ariaLabel="Poster layout" options={POSTER_LAYOUTS.map(o => ({ id: o.id, label: o.label, title: o.id === 'off' ? 'No type: just the picture at this shape' : `Type at the ${o.label.toLowerCase()}` }))} value={poster.layout} onChange={(v) => setPoster({ layout: v })} />
      <ChoiceChips ariaLabel="Poster type" options={POSTER_TYPES.map(o => ({ id: o.id, label: o.label }))} value={poster.type} onChange={(v) => setPoster({ type: v })} />
      <ChoiceChips ariaLabel="Poster shape" options={POSTER_SHAPES.map(o => ({ id: o.id, label: o.label, title: `${o.w} x ${o.h}` }))} value={poster.shape} onChange={(v) => setPoster({ shape: v })} />
      <button
        type="button"
        onClick={() => savePoster(shape.w, shape.h)}
        title={`Saves a ${shape.w} x ${shape.h} PNG of the look with this type over it`}
        className="wav-choice text-[11px] font-semibold transition-all bg-white text-black"
      >Save poster</button>
    </div>
  );
}
