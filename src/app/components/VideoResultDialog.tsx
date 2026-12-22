import React from 'react';

export type VideoResult =
  | { kind: 'ready'; media?: 'video' | 'gif'; url: string; blob: Blob; name: string; note?: string }
  | { kind: 'error'; message: string };

// Shown when a take finishes on a phone (or fails anywhere). A tap here is what lets the browser save or share the file;
// a download started by script after a long encode is dropped on iOS.
export const VideoResultDialog: React.FC<{ result: VideoResult; onClose: () => void }> = ({ result, onClose }) => {
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
  <div
    role="dialog"
    aria-label={result.kind === 'ready' ? 'Save export' : 'Export failed'}
    className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3"
    style={{
      backgroundColor: 'rgba(0, 0, 0, 0.86)',
      // Clear of the notch and the home indicator.
      padding: ['top', 'right', 'bottom', 'left'].map(side => `calc(16px + env(safe-area-inset-${side}, 0px))`).join(' '),
    }}
    onClick={onClose}
  >
    {result.kind === 'ready' ? (
      <>
        {/* Only the picture may shrink (min-h-0): the text and buttons always keep their full size, so they stay on screen. */}
        {result.media === 'gif' ? (
          <img
            src={result.url}
            alt="Your GIF"
            className="max-w-full min-h-0 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <video
            src={result.url}
            controls
            playsInline
            loop
            muted
            autoPlay
            className="max-w-full min-h-0 object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        )}
        <p className="shrink-0 text-[13px] text-white text-center">
          {canShare
            ? <>{result.media === 'gif' ? 'Your GIF is ready.' : 'Your video is ready.'} Tap <span className="font-semibold">Save…</span>, then <span className="font-semibold">{result.media === 'gif' ? 'Save Image' : 'Save Video'}</span>.</>
            : <>{result.media === 'gif' ? 'Your GIF is ready.' : 'Your video is ready.'}</>}
        </p>
        {result.note && <p className="shrink-0 text-[12px] text-wav-text-2 text-center max-w-xs">{result.note}</p>}
        <div className="shrink-0 flex gap-2" onClick={(e) => e.stopPropagation()}>
          {canShare && (
            <button
              className="min-h-11 lg:min-h-0 px-4 py-2 text-[13px] font-semibold bg-wav-hover text-white"
              onClick={async () => {
                const file = new File([result.blob], result.name, { type: result.media === 'gif' ? 'image/gif' : 'video/mp4' });
                try { if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }); } catch { /* closed or unsupported */ }
              }}
            >Save…</button>
          )}
          <button
            className="min-h-11 lg:min-h-0 px-4 py-2 text-[13px] font-semibold bg-wav-hover text-white"
            onClick={() => {
              const link = document.createElement('a');
              link.href = result.url;
              link.download = result.name;
              link.click();
            }}
          >Download</button>
          <button className="min-h-11 lg:min-h-0 px-4 py-2 text-[13px] font-semibold bg-white text-black" onClick={onClose}>Done</button>
        </div>
      </>
    ) : (
      <>
        <p className="text-[13px] text-white text-center max-w-xs">{result.message}</p>
        <button className="min-h-11 lg:min-h-0 px-4 py-2 text-[13px] font-semibold bg-white text-black" onClick={(e) => { e.stopPropagation(); onClose(); }}>OK</button>
      </>
    )}
  </div>
  );
};
