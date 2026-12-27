import { expect, it } from 'vitest';

const sources = import.meta.glob(['./**/*.ts', './**/*.tsx', '!./**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// React needs every hook to run on every render. One behind && or || or ? is skipped when the first half decides it, and the next
// render then crashes: this is how opening a built-in look once reset the whole app.
it('never calls a hook behind &&, || or ?', () => {
  expect(Object.keys(sources).length).toBeGreaterThan(100);
  const bad = Object.entries(sources).flatMap(([file, text]) => [...text.matchAll(/(?:&&|\|\||\?\??)\s*!?use[A-Z]\w*\(.*/g)].map(m => `${file}: ${m[0].slice(0, 80)}`));
  expect(bad).toEqual([]);
});
