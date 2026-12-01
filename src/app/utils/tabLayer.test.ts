import { describe, it, expect, beforeEach } from 'vitest';
import { tabLayer, drawTabLayer, setTabLayerLayout, setTabLayerRatio, LAYER_LAYOUTS } from './tabLayer';
import { recordTarget } from './videoEncoding';

type Call = { fn: string; args: unknown[] };
function fakeCtx() {
  const calls: Call[] = [];
  const ctx = new Proxy({ globalCompositeOperation: 'source-over' } as Record<string, unknown>, {
    get: (t, k: string) => (k in t ? t[k] : (...args: unknown[]) => { calls.push({ fn: k, args }); }),
    set: (t, k: string, v) => { t[k] = v; return true; },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, raw: ctx as unknown as Record<string, unknown> };
}
const video = { readyState: 4, videoWidth: 1600, videoHeight: 900 } as unknown as HTMLVideoElement;
const canvas = { width: 2000, height: 1000 } as HTMLCanvasElement;

describe('tab picture layer', () => {
  beforeEach(() => { tabLayer.video = null; tabLayer.layout = 'off'; tabLayer.ratio = 0; recordTarget.current = null; });

  it('has an even number of layouts and starts off', () => {
    expect(LAYER_LAYOUTS.length % 2).toBe(0);
    expect(tabLayer.layout).toBe('off');
  });

  it('draws nothing when off or when no picture has arrived', () => {
    const { ctx, calls } = fakeCtx();
    drawTabLayer(ctx, canvas, 1000, 500);
    tabLayer.video = video; drawTabLayer(ctx, canvas, 1000, 500);
    setTabLayerLayout('overlay'); tabLayer.video = null; drawTabLayer(ctx, canvas, 1000, 500);
    expect(calls.filter(c => c.fn === 'drawImage').length).toBe(0);
  });

  it('overlay adds the picture over the kept area with a screen blend', () => {
    tabLayer.video = video; setTabLayerLayout('overlay'); setTabLayerRatio(1);
    const { ctx, calls, raw } = fakeCtx();
    drawTabLayer(ctx, canvas, 1000, 500);
    expect(raw.globalCompositeOperation).toBe('screen');
    const d = calls.find(c => c.fn === 'drawImage')!.args as number[];
    expect(d.slice(5)).toEqual([250, 0, 500, 500]);   // the centred square of a 1000x500 frame
  });

  it('split puts the artwork in a square on top and the picture below, in a recording shape', () => {
    tabLayer.video = video; setTabLayerLayout('split');
    recordTarget.current = { w: 1080, h: 1350 };
    const tall = { width: 1600, height: 2000 } as HTMLCanvasElement;
    const { ctx, calls } = fakeCtx();
    const origCreate = document.createElement.bind(document);
    const stub = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
    document.createElement = ((t: string) => (t === 'canvas' ? stub : origCreate(t))) as typeof document.createElement;
    try { drawTabLayer(ctx, tall, 800, 1000); } finally { document.createElement = origCreate; }
    const draws = calls.filter(c => c.fn === 'drawImage' && c.args.length > 3).map(c => c.args as number[]);
    expect(draws.length).toBe(2);
    expect(draws[0].slice(5)).toEqual([0, 0, 800, 800]);         // artwork square across the top of the 4:5 frame (800 x 1000)
    expect(draws[1].slice(5)).toEqual([0, 800, 800, 200]);      // the picture fills the strip beneath
  });

  it('split falls back to an inset in a shape that is not tall', () => {
    tabLayer.video = video; setTabLayerLayout('split'); setTabLayerRatio(1);
    const { ctx, calls } = fakeCtx();
    drawTabLayer(ctx, canvas, 1000, 1000);
    const draws = calls.filter(c => c.fn === 'drawImage');
    expect(draws.length).toBe(1);
    const a = draws[0].args as number[];
    expect(a[7]).toBeCloseTo(340, 5);                            // about a third of the width
  });
});
