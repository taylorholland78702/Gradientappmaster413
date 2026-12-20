import { describe, it, expect } from 'vitest';
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../testUtils/renderHook';
import { LearnProvider, useLearn, bindingColor, bindingLabel } from './LearnContext';
import { handleMidiMessage, getMidiState } from '../utils/midiBus';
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

describe('learn: LFO and MIDI sources', () => {
  it('an LFO touch adds an lfo binding and a second touch removes it', () => {
    const { out, unmount } = mount();
    act(() => out.learn!.setBand('lfo'));
    let r: string | null = null;
    act(() => { r = out.learn!.toggle('hue'); });
    expect(r).toBe('added');
    expect(out.bindings).toHaveLength(1);
    expect(out.bindings[0].band).toMatch(/^lfo:sine:/);
    act(() => { r = out.learn!.toggle('hue'); });
    expect(r).toBe('removed');
    expect(out.bindings).toHaveLength(0);
    unmount();
  });

  it('a MIDI touch waits, then takes the controller that moves next', () => {
    const { out, unmount } = mount();
    act(() => out.learn!.setBand('midi'));
    let r: string | null = null;
    act(() => { r = out.learn!.toggle('hue'); });
    expect(r).toBe('listening');
    expect(out.learn!.waiting).toBe(true);
    expect(out.bindings[0].band).toBe('midi:cc:?');
    act(() => handleMidiMessage([0xb0, 74, 64]));
    expect(out.learn!.waiting).toBe(false);
    expect(out.bindings[0].band).toBe('midi:cc:74');
    expect(getMidiState().learning).toBe(false);
    unmount();
  });

  it('leaving MIDI before a knob moves drops the empty binding', () => {
    const { out, unmount } = mount();
    act(() => out.learn!.setBand('midi'));
    act(() => { out.learn!.toggle('hue'); });
    expect(out.bindings).toHaveLength(1);
    act(() => out.learn!.setBand(null));
    expect(out.bindings).toHaveLength(0);
    expect(getMidiState().learning).toBe(false);
    unmount();
  });

  it('touching a second slider while waiting moves the wait to it', () => {
    const { out, unmount } = mount();
    act(() => out.learn!.setBand('midi'));
    act(() => { out.learn!.toggle('hue'); });
    act(() => { out.learn!.toggle('scale'); });
    expect(out.bindings.map(b => b.param)).toEqual(['scale']);
    act(() => handleMidiMessage([0xb0, 21, 10]));
    expect(out.bindings[0].band).toBe('midi:cc:21');
    unmount();
  });

  it('every kind of binding has a label and a colour for its dot', () => {
    for (const b of ['sub', 'lfo:tri:0.5', 'midi:cc:21', 'midi:bend', 'cam:motion']) {
      expect(bindingLabel(b)).toBeTruthy();
      expect(bindingColor(b)).toMatch(/^#/);
    }
    expect(bindingLabel('midi:cc:21')).toBe('MIDI knob CC 21');
  });
});
