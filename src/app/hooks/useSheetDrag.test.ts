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

it('steps aside for a dial or pad once it is dragged, not when it is tapped', () => {
  const el = document.createElement('div');
  el.innerHTML = '<div data-drag-row><label>Angle</label><div role="slider"></div></div><button>Other</button>';
  document.body.appendChild(el);
  const hook = renderHook(useSlideAside, el as never);
  const row = el.querySelector<HTMLElement>('[data-drag-row]')!, dial = el.querySelector('[role=slider]')!;
  const fire = (t: Element, n: string, x = 0) => t.dispatchEvent(new MouseEvent(n, { bubbles: true, clientX: x }));
  fire(dial, 'pointermove', 40); expect(el.dataset.sliding).toBeUndefined(); // hovering
  fire(dial, 'pointerdown'); fire(dial, 'pointermove', 2); expect(el.dataset.sliding).toBeUndefined(); // a tap wobbles
  fire(dial, 'pointermove', 9); expect(el.dataset.sliding).toBe(''); expect(row.dataset.slidingRow).toBe('');
  fire(dial, 'pointerup', 9); expect(el.dataset.sliding).toBeUndefined(); expect(row.dataset.slidingRow).toBeUndefined();
  fire(row.querySelector('label')!, 'pointerdown'); fire(row, 'pointermove', 30); expect(el.dataset.sliding).toBeUndefined();
  fire(el.querySelector('button')!, 'pointerdown'); fire(el, 'pointermove', 30); expect(el.dataset.sliding).toBeUndefined();
  hook.unmount();
});
