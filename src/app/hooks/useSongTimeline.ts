import { isPicturePaused } from '../utils/pictureClock';
import { useCallback, useEffect, useRef, type MutableRefObject } from 'react';
import { curveValues, getTimeline, lookIndexAt, songLive, type SongLook } from '../utils/songTimeline';

/** The look the timeline last put on screen, so it is only put there once. Null: put the right one there at the next chance. */
export const songNow: { lookId: string | null } = { lookId: null };
/** How long a look needs to be fully on screen, past any fade, before a recording starts on it. */
const SETTLE_MS = 900;

/** Plays the song timeline: follows the loaded track, puts each look on screen when its part begins and moves the curves' sliders. */
export function useSongTimeline({ audioRef, applyLook, drawParamsDirtyRef, isRecording }: {
  audioRef: { current: HTMLAudioElement | null };
  applyLook: (look: SongLook) => void;
  drawParamsDirtyRef: MutableRefObject<boolean>;
  isRecording: boolean;
}) {
  const now = useRef({ applyLook, isRecording });
  now.current = { applyLook, isRecording };
  const isPreparing = useRef(false);

  useEffect(() => {
    let raf = 0, wasOn = false, wasOpen = false, shown = '';
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (isPicturePaused()) return;
      const { song, line, isOpen } = getTimeline(), audio = audioRef.current;
      const isOn = !!song && !!audio && (isOpen || !audio.paused || now.current.isRecording || isPreparing.current);
      const t = audio?.currentTime ?? 0;
      if (isOn) {
        const look = line.looks[lookIndexAt(line.looks, t)];
        // Opening the timeline leaves the picture alone; playing with it closed starts from the look that belongs there.
        if (isOpen && !wasOpen && audio.paused) songNow.lookId = look?.id ?? null;
        else if (!wasOn) songNow.lookId = null;
        if (look && look.id !== songNow.lookId) { songNow.lookId = look.id; now.current.applyLook(look); }
      }
      const values = isOn ? curveValues(line.curves, t) : {}, key = JSON.stringify(values);
      songLive.values = values;
      songLive.on = isOn && key !== '{}';
      if (key !== shown) { shown = key; drawParamsDirtyRef.current = true; }
      wasOn = isOn; wasOpen = isOpen;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); songLive.on = false; songLive.values = {}; };
  }, [audioRef, drawParamsDirtyRef]);

  /** Before the whole track is recorded: the first look is put on screen and given time to arrive. The track waits at its start. */
  const prepareTrack = useCallback(async () => {
    const { line } = getTimeline();
    if (!line.looks.length && !line.curves.length) return;
    isPreparing.current = true;
    songNow.lookId = null;
    await new Promise(r => setTimeout(r, SETTLE_MS));
  }, []);
  const trackStarted = useCallback(() => { isPreparing.current = false; }, []);
  return { prepareTrack, trackStarted };
}
