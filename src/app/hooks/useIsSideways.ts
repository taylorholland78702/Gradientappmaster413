import { useEffect, useState } from 'react';

/** A phone held sideways: the same test as the side-by-side panel layout in index.css. */
export function useIsSideways(): boolean {
  const query = '(orientation: landscape) and (max-height: 500px)';
  const [isSideways, setIsSideways] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const update = () => setIsSideways(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isSideways;
}
