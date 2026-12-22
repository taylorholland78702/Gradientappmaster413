import { expect, it } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { useFullscreenMode } from './useFullscreenMode';

// jsdom has no fullscreen, like Safari on an iPhone.
it('enters again after the controls were brought back by a long press', () => {
  let visible = true;
  const props = () => ({ isControlsVisible: visible, setIsControlsVisible: (v: unknown) => { visible = typeof v === 'function' ? v(visible) : v as boolean; } });
  const hook = renderHook(useFullscreenMode, props() as never);
  const toggle = () => { hook.act(() => hook.current()); hook.rerender(props() as never); };
  toggle(); expect(visible).toBe(false);
  toggle(); expect(visible).toBe(true);
  toggle(); expect(visible).toBe(false);
  visible = true; hook.rerender(props() as never); // the long press
  toggle(); expect(visible).toBe(false);
  hook.unmount();
});
