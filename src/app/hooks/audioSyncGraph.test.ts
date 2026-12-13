import { describe, it, expect, vi } from 'vitest';
import { wireAnalysis, setDelayMs } from './audioSyncGraph';
import { AUDIO_SYNC_MAX_MS, getAudioSyncMs, setAudioSyncMs } from './useAudioSync';

function fakeNode(name: string) { return { name, connect: vi.fn() }; }
function fakeCtx() {
  const delay = { name: 'delay', connect: vi.fn(), delayTime: { value: -1, setTargetAtTime: vi.fn() } };
  return { ctx: { createDelay: vi.fn(() => delay), currentTime: 2 }, delay };
}

describe('audio sync graph', () => {
  it('sends analysis through the delay and sound straight to the output', () => {
    const { ctx, delay } = fakeCtx();
    const source = fakeNode('src'), analyser = fakeNode('an'), out = fakeNode('out');
    wireAnalysis(ctx, source, analyser, out, 120);
    expect(source.connect.mock.calls.map((c: unknown[]) => c[0])).toEqual([delay, out]); // source -> delay, source -> output (not via the delay)
    expect(delay.connect).toHaveBeenCalledWith(analyser);
    expect(delay.delayTime.value).toBeCloseTo(0.12, 6);
    expect(analyser.connect).not.toHaveBeenCalled(); // the analyser no longer feeds the speakers
  });
  it('does not connect an output for a live stream that should not be heard', () => {
    const { ctx, delay } = fakeCtx();
    const source = fakeNode('src');
    wireAnalysis(ctx, source, fakeNode('an'), null, 0);
    expect(source.connect.mock.calls.map((c: unknown[]) => c[0])).toEqual([delay]);
    expect(delay.delayTime.value).toBe(0);
  });
  it('makes room for the longest setting', () => {
    const { ctx } = fakeCtx();
    wireAnalysis(ctx, fakeNode('s'), fakeNode('a'), null, AUDIO_SYNC_MAX_MS);
    expect((ctx.createDelay.mock.calls as number[][])[0][0]).toBeGreaterThan(AUDIO_SYNC_MAX_MS / 1000);
  });
  it('glides to a new delay and tolerates there being none', () => {
    const { ctx, delay } = fakeCtx();
    setDelayMs(delay, ctx, 250);
    expect(delay.delayTime.setTargetAtTime).toHaveBeenCalledWith(0.25, 2, 0.05);
    expect(() => setDelayMs(null, ctx, 100)).not.toThrow();
    expect(() => setDelayMs(delay, null, 100)).not.toThrow();
  });
});

describe('Sync delay setting', () => {
  it('clamps, rounds and ignores junk', () => {
    expect(getAudioSyncMs()).toBe(0);
    setAudioSyncMs(180);
    expect(getAudioSyncMs()).toBe(180);
    setAudioSyncMs(9999);
    expect(getAudioSyncMs()).toBe(AUDIO_SYNC_MAX_MS);
    setAudioSyncMs(-40);
    expect(getAudioSyncMs()).toBe(0);
    setAudioSyncMs(Number.NaN);
    expect(getAudioSyncMs()).toBe(0);
    setAudioSyncMs(0);
  });
});
