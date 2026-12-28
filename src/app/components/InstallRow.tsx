import { useSyncExternalStore } from 'react';
import { installState, promptInstall, subscribeInstall } from '../utils/pwa';
import { IS_PLUGIN } from '../utils/pluginHost';

// "Install WĀV" in the About panel: opens the browser's install prompt, or on iPhone and iPad says how to add it to the Home Screen.
export function InstallRow() {
  const state = useSyncExternalStore(subscribeInstall, installState, () => 'unavailable' as const);
  if (IS_PLUGIN || state === 'unavailable') return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-white">Install WĀV</p>
      {state === 'ready' && (<>
        <p>Add it to your home screen or dock to open it like an app, full screen, and use it offline once it has loaded.</p>
        <button type="button" onClick={() => { void promptInstall(); }} className="self-start px-3 py-1.5 text-[11px] font-semibold bg-white text-black rounded hover:opacity-90 transition-opacity">Install app</button>
      </>)}
      {state === 'ios' && <p>On iPhone and iPad: tap the Share button, then Add to Home Screen. It opens full screen and works offline once it has loaded.</p>}
      {state === 'installed' && <p className="text-wav-text-3">Installed. You are using it as an app.</p>}
    </div>
  );
}
