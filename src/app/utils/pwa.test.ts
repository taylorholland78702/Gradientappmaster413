import { describe, it, expect } from 'vitest';
import manifestRaw from '../../../public/manifest.webmanifest?raw';
import swRaw from '../../../public/sw.js?raw';
import { installState } from './pwa';

const icons = Object.keys(import.meta.glob('../../../public/*.png')).map(f => f.replace('../../../public', ''));
describe('installable app', () => {
  const manifest = JSON.parse(manifestRaw);
  it('has a manifest an install prompt accepts, with icons that exist', () => {
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
    for (const i of manifest.icons) expect(icons, i.src).toContain(i.src);
  });
  it('has a service worker that leaves other sites, /api and non-GET alone and caches the shell', () => {
    const sw = swRaw;
    expect(sw).toContain("url.origin !== self.location.origin");
    expect(sw).toContain("startsWith('/api/')");
    expect(sw).toContain("req.method !== 'GET'");
    for (const f of ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']) expect(sw).toContain(`'${f}'`);
  });
  it('says there is nothing to offer when no install prompt has arrived', () => { expect(installState()).toBe('unavailable'); });
});
