import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { useAutoShuffle } from './useAutoShuffle';
import { setSwitchTransition, SNAP_MAX_WAIT_MS } from './useSwitchTransition';

function setup(over: { bassOnsetTick?: number; isAudioActive?: boolean } = {}) {
  localStorage.setItem('autoShuffleScope', 'gradient');
  localStorage.setItem('autoShuffleIntervalSec', '7');
  const shuffleGradientType = vi.fn();
  const base = {
    shuffleGradientType, randomizeEffects: vi.fn(), randomColor: vi.fn(), saveCurrentState: vi.fn(), setTargetColors: vi.fn(),
    gradientColorsRef: { current: [] }, evolveWithFactor: vi.fn(), bassOnsetTick: 0, isAudioActive: true, ...over,
  };
  const h = renderHook(useAutoShuffle as never, base as never) as ReturnType<typeof renderHook<never, ReturnType<typeof useAutoShuffle>>>;
  return { h, shuffleGradientType, base };
}

describe('Auto Shuffle with the Snap style', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); setSwitchTransition('fade'); localStorage.clear(); });

  it('runs a due shuffle straight away with Fade, even with sound', () => {
    setSwitchTransition('fade');
    const { h, shuffleGradientType } = setup();
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    expect(shuffleGradientType).toHaveBeenCalledTimes(1);
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(shuffleGradientType).toHaveBeenCalledTimes(2);
    h.unmount();
  });

  it('holds a due shuffle for the next kick with Snap, then runs it once', () => {
    setSwitchTransition('snap');
    const { h, shuffleGradientType, base } = setup();
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    expect(shuffleGradientType).toHaveBeenCalledTimes(1);
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(shuffleGradientType).toHaveBeenCalledTimes(1); // due, waiting for a kick
    h.rerender({ ...base, bassOnsetTick: 1 } as never);
    expect(shuffleGradientType).toHaveBeenCalledTimes(2); // landed on the kick
    h.act(() => { vi.advanceTimersByTime(SNAP_MAX_WAIT_MS + 100); });
    expect(shuffleGradientType).toHaveBeenCalledTimes(2); // the fallback timer was cancelled: no double run
    h.unmount();
  });

  it('does not wait forever when no kick comes', () => {
    setSwitchTransition('snap');
    const { h, shuffleGradientType } = setup();
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(shuffleGradientType).toHaveBeenCalledTimes(1);
    h.act(() => { vi.advanceTimersByTime(SNAP_MAX_WAIT_MS); });
    expect(shuffleGradientType).toHaveBeenCalledTimes(2);
    h.unmount();
  });

  it('runs on time with Snap when there is no sound to follow', () => {
    setSwitchTransition('snap');
    const { h, shuffleGradientType } = setup({ isAudioActive: false });
    h.act(() => h.current.setIsAutoShuffleOn(() => true));
    h.act(() => { vi.advanceTimersByTime(7000); });
    expect(shuffleGradientType).toHaveBeenCalledTimes(2);
    h.unmount();
  });
});
