import { describe, expect, it } from 'vitest';
import { keepInViewShift } from './keepInView';
import drawerSource from '../components/ControlDrawer.tsx?raw';
import touchSource from '../hooks/useDrawerTouchScroll.ts?raw';

describe('keepInViewShift', () => {
  const box = { height: 44, limitTop: 300, limitBottom: 600 };
  it('puts the button back where it was tapped', () => {
    expect(keepInViewShift({ ...box, prevTop: 450, top: 620 })).toBe(170);
    expect(keepInViewShift({ ...box, prevTop: 450, top: 280 })).toBe(-170);
  });
  it('moves it out from behind the pinned settings', () => {
    expect(keepInViewShift({ ...box, prevTop: 150, top: 350 })).toBe(50);
  });
  it('keeps it above the bottom edge', () => {
    expect(keepInViewShift({ ...box, prevTop: 590, top: 590 })).toBe(34);
  });
});

it('the pinned settings are marked as the scroller the touch handler looks for', () => {
  expect(drawerSource).toContain('data-panel-scroll');
  expect(touchSource).toContain("closest<HTMLElement>('[data-panel-scroll]')");
});
