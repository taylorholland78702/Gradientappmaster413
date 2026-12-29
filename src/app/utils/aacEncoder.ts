import type { Muxer, ArrayBufferTarget } from 'mp4-muxer';

// Puts sound into an MP4 on browsers that have no AAC encoder of their own (Safari and the Mac's web view before version 26, Firefox).
// The encoder is about 1 MB, so it is only fetched when a take needs it. It ships with the app, so it works without a connection.
const load = async () => {
  const [bunny, aac] = await Promise.all([import('mediabunny'), import('@mediabunny/aac-encoder')]);
  aac.registerAacEncoder();
  return bunny;
};
let loading: ReturnType<typeof load> | null = null;
const loaded = () => (loading ??= load().catch((err) => { loading = null; throw err; }));

export const canLoadAacEncoder = (): Promise<boolean> => loaded().then(() => true, () => false);

/** Encodes planar pieces of sound, in order, into the muxer's audio track. */
export async function encodeAac(pieces: Iterable<{ planar: Float32Array; frames: number; at: number }>, sampleRate: number, channels: number, bitrate: number, muxer: Muxer<ArrayBufferTarget>): Promise<void> {
  const { Output, Mp4OutputFormat, NullTarget, AudioSampleSource, AudioSample } = await loaded();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'fragmented' }), target: new NullTarget() });
  const source = new AudioSampleSource({
    codec: 'aac', bitrate,
    onEncodedPacket: (p, meta) => muxer.addAudioChunkRaw(p.data, p.type, Math.max(0, Math.round(p.timestamp * 1e6)), Math.round(p.duration * 1e6), meta),
  });
  output.addAudioTrack(source);
  await output.start();
  for (const { planar, at } of pieces) {
    const sample = new AudioSample({ format: 'f32-planar', sampleRate, numberOfChannels: channels, timestamp: at / sampleRate, data: planar });
    await source.add(sample);
    sample.close();
  }
  await output.finalize();
}
