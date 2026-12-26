import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createWorkerAutoEffect } from './workerAutoEffect';
import type { EffectCtx } from '../canvasDrawTypes';

// The wrapper only reads these four fields; the test supplies just those.
const asCtx = (p: object) => p as unknown as EffectCtx;

// Minimal stand-ins for the browser APIs the worker wrapper touches.
class FakeWorker {
  static last: FakeWorker | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  posted: unknown[] = [];
  constructor() { FakeWorker.last = this; }
  postMessage(msg: unknown) { this.posted.push(msg); }
  reply(w: number, h: number) {
    this.onmessage?.({ data: { buffer: new ArrayBuffer(w * h * 4), displayWidth: w, displayHeight: h } } as MessageEvent);
  }
}
class FakeImageData {
  constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
}

const W = 4, H = 4;

function setup(snapshotBeforePaint: boolean | undefined) {
  let frame = 0; // a moving picture: every snapshot is different
  const order: string[] = [];
  const effect = createWorkerAutoEffect<{ buffer: ArrayBuffer }, { buffer: ArrayBuffer; displayWidth: number; displayHeight: number }>({
    createWorker: () => new Worker('fake'),
    effectName: 'Test effect',
    snapshotBeforePaint,
    cpuFallback: () => { order.push('cpu'); },
    buildRequest: () => { order.push('snapshot'); return { buffer: new Uint8Array(W * H * 4).fill(++frame).buffer, extra: {} }; },
  });
  const P = () => asCtx({
    displayWidth: W, displayHeight: H,
    putScaledImageData: () => { order.push('paint'); },
    drawParamsDirtyRef: { current: false },
  });
  return { order, effect, P };
}

describe('createWorkerAutoEffect', () => {
  beforeEach(() => {
    FakeWorker.last = null;
    vi.stubGlobal('Worker', FakeWorker);
    vi.stubGlobal('OffscreenCanvas', class {});
    vi.stubGlobal('ImageData', FakeImageData);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('snapshots the canvas before painting the last result when snapshotBeforePaint is set', () => {
    const { order, effect, P } = setup(true);
    effect(P());                       // first frame: no result yet, CPU fallback paints
    expect(order).toEqual(['snapshot', 'cpu']);
    FakeWorker.last!.reply(W, H);      // the worker answers
    order.length = 0;
    effect(P());                       // next frame paints the result, then asks for a new one
    expect(order).toEqual(['snapshot', 'paint']);
    expect(FakeWorker.last!.posted.length).toBe(2);
  });

  it('keeps the original order (paint, then build) when it is not set', () => {
    const { order, effect, P } = setup(undefined);
    effect(P());
    expect(order).toEqual(['cpu', 'snapshot']);
    FakeWorker.last!.reply(W, H);
    order.length = 0;
    effect(P());
    expect(order).toEqual(['paint', 'snapshot']);
  });

  it('does not queue a second request while one is outstanding', () => {
    const { effect, P } = setup(true);
    effect(P());
    effect(P());
    effect(P());
    expect(FakeWorker.last!.posted.length).toBe(1);
  });

  it('falls back to the CPU path for good if building the request throws', () => {
    const order: string[] = [];
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const effect = createWorkerAutoEffect<{ buffer: ArrayBuffer }, { buffer: ArrayBuffer; displayWidth: number; displayHeight: number }>({
      createWorker: () => new Worker('fake'), effectName: 'Test effect', snapshotBeforePaint: true,
      cpuFallback: () => { order.push('cpu'); },
      buildRequest: () => { throw new Error('no 2d context'); },
    });
    const P = asCtx({ displayWidth: W, displayHeight: H, putScaledImageData: () => {}, drawParamsDirtyRef: { current: false } });
    effect(P);
    effect(P);
    expect(order).toEqual(['cpu', 'cpu']);
    expect(FakeWorker.last?.posted ?? []).toEqual([]);
    errSpy.mockRestore();
  });

  // A look's picture must never show up in another look, and a still picture must let the drawing rest.
  const lookSetup = () => {
    const order: string[] = [];
    let fill = 1;
    const effect = createWorkerAutoEffect<{ buffer: ArrayBuffer }, { buffer: ArrayBuffer; displayWidth: number; displayHeight: number }>({
      createWorker: () => new Worker('fake'), effectName: 'Test effect',
      cpuFallback: () => { order.push('cpu'); },
      buildRequest: () => ({ buffer: new Uint8Array(W * H * 4).fill(fill).buffer, extra: {} }),
    });
    const dirty = { current: false };
    const draw = (activeEffects: string[]) => { order.length = 0; effect(asCtx({ displayWidth: W, displayHeight: H, activeEffects, gradientType: 'angle', putScaledImageData: () => { order.push('paint'); }, drawParamsDirtyRef: dirty })); return order[0]; };
    return { draw, dirty, change: () => { fill++; } };
  };

  it('drops the last result, and one still on its way, when another look is loaded', () => {
    const { draw, change } = lookSetup();
    const a = ['halftone'], b = ['halftone'];
    draw(a);
    FakeWorker.last!.reply(W, H);
    expect(draw(a)).toBe('paint');
    change();
    draw(a);                            // asks for a picture of look a
    expect(draw(b)).toBe('cpu');        // look b must not get the finished one
    FakeWorker.last!.reply(W, H);
    expect(draw(b)).toBe('cpu');        // nor the late one
    FakeWorker.last!.reply(W, H);
    expect(draw(b)).toBe('paint');
  });

  it('drops a result left from before the effect was switched off', () => {
    const { draw } = lookSetup();
    const a = ['halftone'];
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
    draw(a);
    FakeWorker.last!.reply(W, H);
    clock.mockReturnValue(5000);
    expect(draw(a)).toBe('cpu');
    clock.mockRestore();
  });

  it('stops asking once the picture stands still', () => {
    const { draw, dirty, change } = lookSetup();
    const a = ['halftone'];
    draw(a);
    FakeWorker.last!.reply(W, H);
    dirty.current = false;
    draw(a); draw(a);
    expect(FakeWorker.last!.posted.length).toBe(1);
    expect(dirty.current).toBe(false);
    change();
    draw(a);
    expect(FakeWorker.last!.posted.length).toBe(2);
  });
});

// The build only packages a worker written as one `new Worker(new URL(...))` expression.
it('every effect worker is written the way the build can package it', () => {
  const sources = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const users = Object.entries(sources).filter(([f, src]) => !f.endsWith('.test.ts') && /new URL\('\.\/\w*Worker\.ts'/.test(src));
  expect(users.length).toBeGreaterThanOrEqual(5);
  for (const [f, src] of users) expect(src.replace(/\s+\/\/.*$/gm, ''), f).toMatch(/new Worker\(new URL\('\.\/\w*Worker\.ts', import\.meta\.url\)/);
});
