/** One slider of a gradient or an effect: what it says, and how far it goes. */
export interface SliderSpec { label: string; min: number; max: number; step: number }

/** Reads the sliders out of the Gradient and Effects tabs' own source, by the setting each one moves. Only the test uses it: it keeps
 *  constants/lookSliders.ts, which the seven simple sliders are built on, the same as what the tabs show. */
export function readSliders(source: string): Record<string, SliderSpec> {
  const out: Record<string, SliderSpec> = {};
  const add = (key: string, label: string, min: string, max: string, step = '1') => {
    if (!(key in out)) out[key] = { label: label.replace(/:$/, ''), min: Number(min), max: Number(max), step: Number(step) };
  };
  for (const [, t] of source.matchAll(/<(?:SliderRow|StepperRow)\b(.*?)\/>\n/gs)) {
    const at = (name: string) => t.match(new RegExp(`\\s${name}=(?:"|\\{)([^"}]*)["}]`))?.[1];
    const key = at('value'), label = t.match(/\slabel="([^"]+)"/)?.[1];
    if (key && label && /^\w+$/.test(key) && Number.isFinite(Number(at('min'))) && at('max')) add(key, label, at('min')!, at('max')!, at('step'));
  }
  for (const [, label, key, rest] of source.matchAll(/\{ label: '([^']+)', value: (\w+),(.*?)\}/g)) {
    const at = (name: string) => rest.match(new RegExp(`\\b${name}: (-?[\\d.]+)`))?.[1];
    if (at('min') && at('max')) add(key, label, at('min')!, at('max')!, at('step'));
  }
  return out;
}
