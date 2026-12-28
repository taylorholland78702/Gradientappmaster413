import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { useAutoShuffle } from './useAutoShuffle';
import { setSwitchTransition, SNAP_MAX_WAIT_MS } from './useSwitchTransition';

function setup(over: { bassOnsetTick?: number; isAudioActive?: boolean } = {}) {
  localStorage.setItem('autoShuffleIntervalSec', '7');
  const evolveWithFactor = vi.fn();
  const base = {
    evolveWithFactor, bassOnsetTick: 0, isAudioActive: true, ...over,
  };
  const h = renderHook(useAutoShuffle as never, base as never) as ReturnType<typeof renderHook<never, ReturnType<typeof useAutoShuffle>>>;
  return { h, evolveWithFactor, base };
}

describe('Auto Shuffle with the Snap style', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); setSwitchTransition('fade'); localStorage.clear(); });

  it('runs a due shuffle straight away with Fade, even with sound', () => {
    setSwitchTransition('fade');
    const { h, evolveWithFactor } = setup();
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    expect(evolveWithFactor).toHaveBeenCalledTimes(1);
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(evolveWithFactor).toHaveBeenCalledTimes(2);
    h.unmount();
  });

  it('holds a due shuffle for the next kick with Snap, then runs it once', () => {
    setSwitchTransition('snap');
    const { h, evolveWithFactor, base } = setup();
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    expect(evolveWithFactor).toHaveBeenCalledTimes(1);
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(evolveWithFactor).toHaveBeenCalledTimes(1); // due, waiting for a kick
    h.rerender({ ...base, bassOnsetTick: 1 } as never);
    expect(evolveWithFactor).toHaveBeenCalledTimes(2); // landed on the kick
    h.act(() => { vi.advanceTimersByTime(SNAP_MAX_WAIT_MS + 100); });
    expect(evolveWithFactor).toHaveBeenCalledTimes(2); // the fallback timer was cancelled: no double run
    h.unmount();
  });

  it('does not wait forever when no kick comes', () => {
    setSwitchTransition('snap');
    const { h, evolveWithFactor } = setup();
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(evolveWithFactor).toHaveBeenCalledTimes(1);
    h.act(() => { vi.advanceTimersByTime(SNAP_MAX_WAIT_MS); });
    expect(evolveWithFactor).toHaveBeenCalledTimes(2);
    h.unmount();
  });

  it('runs on time with Snap when there is no sound to follow', () => {
    setSwitchTransition('snap');
    const { h, evolveWithFactor } = setup({ isAudioActive: false });
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(evolveWithFactor).toHaveBeenCalledTimes(2);
    h.unmount();
  });
});
