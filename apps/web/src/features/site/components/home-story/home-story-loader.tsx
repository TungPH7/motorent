'use client';

import dynamic from 'next/dynamic';
import { QuietBoundary } from '~/components/quiet-boundary/quiet-boundary';
import type { HomeStoryViewProps } from './home-story-view';
import { useStoryGate } from './use-story-gate';

/**
 * The story's view in a chunk of its own, rendered on the client only: its markup, stylesheet and
 * hydration stay out of the page's load (ruling P-10). Written here, at the top of the module, so
 * Next records the chunk in the page's loadable manifest (scripts/check-stylesheets.mjs).
 */
const HomeStoryView = dynamic(
  () => import('./home-story-view').then((module) => module.HomeStoryView),
  { ssr: false },
);

/** Fetches the view's chunk ahead of the gate (the first scroll). */
const preloadView = () => import('./home-story-view');

/**
 * The home story's place on the page: an empty sentinel after the islands, and the story after it
 * once the sentinel nears the viewport (useStoryGate). The props, worked out on the server, wait
 * in the page's payload until then. A story that fails (its chunk gone after a deploy) leaves the
 * sentinel alone, never the route's error page (ruling P-13).
 */
export function HomeStoryLoader(props: Omit<HomeStoryViewProps, 'onShown'>) {
  const { ref, open, shown } = useStoryGate(preloadView);
  return (
    <>
      <div data-story-gate="" ref={ref} />
      {open && (
        <QuietBoundary>
          <HomeStoryView {...props} onShown={shown} />
        </QuietBoundary>
      )}
    </>
  );
}
