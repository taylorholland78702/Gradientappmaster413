import { useEffect, useState } from 'react';
import { CaretDown, Pause, Play, Waveform } from '@phosphor-icons/react';
import { TAB_AUDIO_ID } from '../constants/audioInput';
import { IS_PLUGIN } from '../utils/pluginHost';
import { formatTime, useTimeline } from '../utils/songTimeline';
import { choice, ChoiceChips, type ChoiceOption } from './choice';

export type SourceId = 'off' | 'mic' | 'song' | 'tab';

/** Where the sound comes from now. */
export const sourceNow = (s: { isMicActive: boolean; isTrackOn: boolean; deviceId: string }): SourceId =>
  s.isMicActive ? (s.deviceId === TAB_AUDIO_ID ? 'tab' : 'mic') : s.isTrackOn ? 'song' : 'off';

/** What can be chosen. Without a tab to listen to (phones, the plugin) there are two, and pressing the one that is on turns it off. */
export function sourceOptions(canShareTab: boolean, isPlugin: boolean): ChoiceOption<SourceId>[] {
  const mic = { id: 'mic' as const, label: isPlugin ? 'Track' : 'Mic', title: isPlugin ? 'Listen to the track this is on' : 'Listen through the microphone or another input' };
  const song = { id: 'song' as const, label: 'Song', title: 'Play a song from this device' };
  return canShareTab && !isPlugin
    ? [{ id: 'off', label: 'Off', title: 'Stop listening' }, mic, song, { id: 'tab', label: 'Tab', title: 'Listen to a browser tab or the whole screen' }]
    : [mic, song];
}

export interface AudioSourceProps {
  isMicActive: boolean;
  isTrackOn: boolean;
  songName: string | null;
  audioRef: { current: HTMLAudioElement | null };
  devices: MediaDeviceInfo[];
  deviceId: string;
  setDeviceId: (id: string) => void;
  listen: (deviceId?: string) => void;
  stop: () => void;
  playSong: () => void;
  chooseSong: () => void;
  toggleTimeline: () => void;
}

/** The song's own row: play it, see where it is, change it, open its timeline. */
function SongRow({ songName, audioRef, playSong, chooseSong, toggleTimeline }: AudioSourceProps) {
  const [now, setNow] = useState({ isPlaying: false, at: 0, length: 0 });
  const isOpen = useTimeline().isOpen;
  useEffect(() => {
    const read = () => {
      const a = audioRef.current;
      setNow(a ? { isPlaying: !a.paused, at: a.currentTime, length: Number.isFinite(a.duration) ? a.duration : 0 } : { isPlaying: false, at: 0, length: 0 });
    };
    read();
    const id = window.setInterval(read, 250);
    return () => window.clearInterval(id);
  }, [audioRef]);
  return (
    <div className="flex flex-col gap-1">
      {/* The open timeline has these. */}
      {!isOpen && <div className="flex items-center gap-2">
        <button
          type="button" onClick={() => { if (now.isPlaying) audioRef.current?.pause(); else playSong(); }} aria-label={now.isPlaying ? 'Pause the song' : 'Play the song'}
          className="wav-choice wav-tap w-8 shrink-0 justify-center bg-white text-black"
        >{now.isPlaying ? <Pause weight="fill" className="w-3 h-3" /> : <Play weight="fill" className="w-3 h-3" />}</button>
        <span className="flex-1 min-w-0 leading-tight">
          <span className="block truncate text-[10px] text-white">{(songName ?? '').replace(/\.[^.]+$/, '')}</span>
          <span className="block text-[9px] text-wav-text-2 tabular-nums">{formatTime(now.at)} / {formatTime(now.length)}</span>
        </span>
      </div>}
      <div className="flex gap-1">
        <button type="button" onClick={toggleTimeline} aria-pressed={isOpen} className={choice(isOpen, 'flex-1 flex items-center justify-center gap-1')} title="Looks and slider curves that follow the song (T)"><Waveform className="w-3.5 h-3.5" />Timeline</button>
        <button type="button" onClick={chooseSong} className={choice(false, 'flex-1')}>Change song</button>
      </div>
    </div>
  );
}

/** What the picture listens to, and what that source needs. */
export function AudioSource(p: AudioSourceProps) {
  const canShareTab = typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function';
  const options = sourceOptions(canShareTab, IS_PLUGIN), value = sourceNow(p);
  const pick = (id: SourceId) => {
    if (id === 'off') p.stop();
    else if (id === value) { if (options.length === 2) p.stop(); else if (id === 'tab') p.listen(TAB_AUDIO_ID); }
    else if (id === 'song') { if (p.songName) p.playSong(); else p.chooseSong(); }
    else if (id === 'tab') p.listen(TAB_AUDIO_ID);
    else {
      const device = p.deviceId === TAB_AUDIO_ID ? 'default' : p.deviceId;
      if (device !== p.deviceId) p.setDeviceId(device);
      p.listen(device);
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <ChoiceChips ariaLabel="What to listen to" options={options} value={value} onChange={pick} />
      {value === 'mic' && !IS_PLUGIN && p.devices.length > 1 && (
        <label className="relative block">
          <select
            aria-label="Audio input" value={p.deviceId} onChange={e => { p.setDeviceId(e.target.value); p.listen(e.target.value); }}
            className="wav-choice w-full appearance-none bg-wav-field pl-2 pr-6 text-[10px] text-white truncate"
          >
            {!p.devices.some(d => d.deviceId === p.deviceId) && <option value={p.deviceId}>Default input</option>}
            {p.devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${d.deviceId.slice(0, 6)}`}</option>)}
          </select>
          <CaretDown aria-hidden="true" className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-wav-text-2 pointer-events-none" />
        </label>
      )}
      {value === 'song' && <SongRow {...p} />}
      {value === 'off' && <p className="text-[10px] text-wav-text-2">Choose what the picture should move to.</p>}
    </div>
  );
}
