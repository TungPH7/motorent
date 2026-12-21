import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

/**
 * Asks before the user leaves with unsaved typing: in-app moves to another page are held (the
 * caller shows the question), and closing or reloading the tab gets the browser's own prompt.
 * Changing only the query (the tab being edited) is not leaving.
 */
export function useLeaveGuard(isDirty: () => boolean, flush: () => void) {
  const allowed = useRef(false);
  // Typing that waits for its pause counts: it is sent first, then the form is asked.
  const decide = () => {
    flush();
    return isDirty();
  };
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !allowed.current && currentLocation.pathname !== nextLocation.pathname && decide(),
  );

  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (decideRef.current()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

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
