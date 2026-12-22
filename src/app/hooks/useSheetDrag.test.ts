import { expect, it } from 'vitest';
import { renderHook } from '../testUtils/renderHook';
import { useSlideAside } from './useSheetDrag';

it('steps aside only while a slider row is really being moved', () => {
  const el = document.createElement('div');
  el.innerHTML = '<div data-slider-row><input type="range"></div><input type="range" id="loose">';
  document.body.appendChild(el);
  const hook = renderHook(useSlideAside, el as never);
  const row = el.querySelector<HTMLElement>('[data-slider-row]')!;
  const fire = (t: Element | Window, n: string) => t.dispatchEvent(new Event(n, { bubbles: true }));
  const input = row.querySelector('input')!;
  fire(input, 'input'); expect(el.dataset.sliding).toBeUndefined(); // from the keyboard
  fire(input, 'touchstart'); expect(el.dataset.sliding).toBeUndefined();
  fire(input, 'input'); expect(el.dataset.sliding).toBe(''); expect(row.dataset.slidingRow).toBe('');
  fire(window, 'touchend'); expect(el.dataset.sliding).toBeUndefined(); expect(row.dataset.slidingRow).toBeUndefined();
  fire(el.querySelector('#loose')!, 'touchstart'); fire(el.querySelector('#loose')!, 'input'); expect(el.dataset.sliding).toBeUndefined();
  hook.unmount();
});
