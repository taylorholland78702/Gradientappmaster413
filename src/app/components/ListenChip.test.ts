import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setListen, stopListen } from '../utils/listen/listenState';
import { ListenChip } from './ListenChip';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { stopListen(); vi.useRealTimers(); });

it('speaks up only with something to say, and once', () => {
  const box = document.createElement('div'), root = createRoot(box);
  const hears = (phase: 'music' | 'unsure', heard = '') => act(() => setListen({ phase, heard, under: 'slow and tender' }));
  act(() => root.render(createElement(ListenChip, { onOpen: () => {}, left: 0, bottom: 0 })));
  hears('unsure');
  expect(box.textContent).toBe('');
  hears('music', 'Strings');
  expect(box.textContent).toContain('Strings');
  hears('unsure');
  expect(box.textContent).toBe('');
  hears('music', 'Strings');
  expect(box.textContent).toBe('');
  hears('music', 'Jazz');
  expect(box.textContent).toContain('Jazz');
  act(() => { vi.advanceTimersByTime(5100); });
  expect(box.textContent).toBe('');
  act(() => root.unmount());
});
