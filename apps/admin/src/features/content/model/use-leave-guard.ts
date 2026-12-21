import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

/**
 * Asks before the user leaves with unsaved typing: in-app moves to another page are held (the
 * caller shows the question), and closing or reloading the tab gets the browser's own prompt.
 * Changing only the query (the tab being edited) is not leaving.
 */
export function useLeaveGuard(dirty: boolean) {
  const allowed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !allowed.current && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return {
    /** The page is about to move itself (after the first save): let that move through. */
    allowNextMove: () => {
      allowed.current = true;
    },
    isAsking: blocker.state === 'blocked',
    stay: () => {
      if (blocker.state === 'blocked') blocker.reset();
    },
    leave: () => {
      if (blocker.state === 'blocked') blocker.proceed();
    },
  };
}
