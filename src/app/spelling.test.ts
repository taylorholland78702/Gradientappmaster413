import { expect, it } from 'vitest';

// The app is written in American English. This reads the text people see: labels, hints, names, tooltips and the words between tags.
// Saved setting names ('colour', 'centre') and the words Describe a look and the emoji search accept are left alone.
const sources = import.meta.glob(['./components/*.tsx', './constants/*.ts', './utils/*.ts', '!./**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const BRITISH = /colour|centre|\bgrey|flavour|harbour|bevelled|favourite|behaviour/i;
const VISIBLE = [
  /\b(?:title|label|hint|name|placeholder|ariaLabel|aria-label|note|blurb)(?:=|:\s*)\{?(["'`])((?:\\.|(?!\1).)*)\1/g,
  /(>)([^<>{}=;]+)(?=<\/|\{)/g,
];

it('uses American spelling in the text people see', () => {
  expect(Object.keys(sources).length).toBeGreaterThan(50);
  const bad = Object.entries(sources).flatMap(([file, src]) =>
    VISIBLE.flatMap(re => [...src.matchAll(re)].map(m => m[2]).filter(text => BRITISH.test(text)).map(text => `${file}: ${text.trim()}`)));
  expect(bad).toEqual([]);
});
