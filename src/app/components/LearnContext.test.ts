import { describe, it, expect } from 'vitest';
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../testUtils/renderHook';
import { LearnProvider, useLearn, bindingColor, bindingLabel } from './LearnContext';
import type { AudioBinding } from '../hooks/state/useAudioBindingsState';

function mount() {
  const out: { learn: ReturnType<typeof useLearn>; bindings: AudioBinding[] } = { learn: null, bindings: [] };
  const Child = () => { out.learn = useLearn(); return null; };
  const Host = () => {
    const [b, setB] = useState<AudioBinding[]>([]);
    out.bindings = b;
    return createElement(LearnProvider, { bindings: b, setBindings: setB, children: createElement(Child) });
  };
  const el = document.createElement('div');
  const root = createRoot(el);
  act(() => root.render(createElement(Host)));
  return { out, unmount: () => act(() => root.unmount()) };
}

describe('what moves a slider', () => {
  it('keeps one recorded move per slider, and recording ends with it', () => {
    const { out, unmount } = mount();
    const move = { seconds: 2, end: 'loop' as const, offset: 0, lo: 0, hi: 1, whole: false, places: [0, 1, 0, 1] };
    act(() => out.learn!.setRecording(true));
    act(() => out.learn!.addMove('hue', move));
    act(() => out.learn!.addMove('hue', { ...move, seconds: 3 }));
    expect(out.bindings.map(b => b.band.slice(0, 7))).toEqual(['move:3:']);
    expect(out.learn!.recording).toBe(false);
    act(() => out.learn!.stopMove('hue'));
    expect(out.bindings).toHaveLength(0);
    unmount();
  });

  it('Escape closes the reaction panel and nothing behind it', () => {
    const { out, unmount } = mount();
    let behind = 0;
    const onKey = () => { behind++; };
    window.addEventListener('keydown', onKey);
    act(() => out.learn!.setOpen({ param: 'hue', name: 'Hue' }));
    act(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(out.learn!.open).toBeNull();
    expect(behind).toBe(0);
    window.removeEventListener('keydown', onKey);
    unmount();
  });

  it('every kind of binding has a label and a colour for its dot', () => {
    for (const b of ['sub', 'eq:45:130:hit:5:350', 'eq:200:900:level:20:200', 'lfo:tri:0.5', 'midi:cc:21', 'midi:bend', 'cam:motion', 'macro:3']) {
      expect(bindingLabel(b)).toBeTruthy();
      expect(bindingColor(b)).toMatch(/^#/);
    }
    expect(bindingLabel('midi:cc:21')).toBe('MIDI knob CC 21');
  });
});
