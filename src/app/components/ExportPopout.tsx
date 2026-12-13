import { ChoiceChips, choice } from './choice';
import { useGifLoop, GIF_LOOP_LENGTHS } from '../hooks/useGifLoop';
import { AudioMeter } from './AudioMeter';
import { PictureRate } from './PictureRate';
import { embedSnippet, type EmbedKind } from '../utils/shareExport';
import { AUDIO_OFFSETS_MS } from '../utils/videoEncoding';
import { wallpaperTarget, VIDEO_SIZES, VIDEO_TARGETS, TAKE_LENGTHS, INSTAGRAM_VIDEO, estimateTakeMegabytes, videoTargetById, type VideoSize, type VideoTargetId, type TakeLength } from '../constants/exportOptions';

// The "Save & share" popout: one Save PNG button (an 8K image shaped like this screen) and the embed snippets.
export function ExportPopout({
  isMobile, closePopover, copiedKey, copyText, currentPlayerUrl, saveWallpaper, videoSize, setVideoSize, videoTarget, setVideoTarget, takeLength, setTakeLength, audioOffset, setAudioOffset, audioHasSource, getAudioAnalyser,
}: {
  isMobile: boolean;
  closePopover: () => void;
  copiedKey: string | null; copyText: (key: string, text: string) => void; currentPlayerUrl: () => string;
  saveWallpaper: () => void;
  videoSize: VideoSize; setVideoSize: (v: VideoSize) => void;
  videoTarget: VideoTargetId; setVideoTarget: (v: VideoTargetId) => void;
  takeLength: TakeLength; setTakeLength: (v: TakeLength) => void;
  audioOffset: number; setAudioOffset: (v: number) => void;
  audioHasSource: boolean; getAudioAnalyser: () => AnalyserNode | null;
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
        {aimed && takeLength > 0 && (
          <p className="text-[10px] text-wav-text-3">About {estimateTakeMegabytes(takeLength)} MB for {takeLength} seconds with sound.</p>
        )}
      </div>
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
