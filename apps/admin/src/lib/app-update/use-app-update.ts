import { useEffect, useState } from 'react';
import { APP_BUILD_ID, APP_UPDATE_CHECK_MS, fetchServedBuild } from './app-update';

/**
 * Notices a newer deployed build: every few minutes, when the page comes back into view and when
 * the network returns. It only offers a reload — something may be half typed — and stops asking
 * once it has seen one.
 */
export function useAppUpdate(): { updateReady: boolean; reload: () => void } {
  const [updateReady, setUpdateReady] = useState(false);
  useEffect(() => {
    if (updateReady) return;
    let live = true;
    const check = async () => {
      const served = await fetchServedBuild();
      if (live && served !== null && served !== APP_BUILD_ID) setUpdateReady(true);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    const onOnline = () => void check();
    const timer = setInterval(() => void check(), APP_UPDATE_CHECK_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [updateReady]);
  return { updateReady, reload: () => window.location.reload() };
}
