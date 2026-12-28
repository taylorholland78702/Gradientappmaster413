import { IS_PLUGIN } from './pluginHost';
// Installing WĀV as an app: the browser offers an install prompt once (Chrome, Edge and Android), which we hold on to so a button
// can open it later. iPhone and iPad have no prompt, only Share, then Add to Home Screen, so they get that hint instead.
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export const isStandalone = (): boolean =>
  typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as unknown as { standalone?: boolean }).standalone === true);
export const isIosSafari = (): boolean =>
  typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as unknown as { MSStream?: unknown }).MSStream;

export type InstallState = 'installed' | 'ready' | 'ios' | 'unavailable';
export function installState(): InstallState {
  if (installed || isStandalone()) return 'installed';
  if (deferred) return 'ready';
  if (isIosSafari()) return 'ios';
  return 'unavailable';
}
export const subscribeInstall = (l: () => void): (() => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const ev = deferred;
  deferred = null;
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  if (outcome === 'accepted') installed = true;
  emit();
  return outcome === 'accepted';
}

/** Starts listening for the install prompt. Call once at start-up. */
export function watchInstall(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; emit(); });
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; emit(); });
}

/** Registers the offline service worker (production only, and not inside another page). */
export function registerServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (IS_PLUGIN || !import.meta.env.PROD || window.top !== window.self) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* offline use just will not be available */ }); });
}
