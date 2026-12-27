import { inlineScript } from '~/lib/browser/inline-script';

/** What CSS animations and transitions fire. Nothing on the site listens to them (eslint.config.mjs). */
export const MOTION_EVENTS = [
  'animationstart',
  'animationiteration',
  'animationend',
  'animationcancel',
  'transitionrun',
  'transitionstart',
  'transitionend',
  'transitioncancel',
] as const;

/**
 * Stops the events at the window, on their way down, before any other listener of the page. React
 * listens to every one of them at its root, so each start, turn and end of a decorative animation
 * ran the framework, often in the very frame that laid out an image that had just come in.
 * Lighthouse's simulation then held that layout back until the framework's download was over, and
 * the home page's speed index went past its limit (CI run 52088459847).
 */
export function quietMotionEvents(types: readonly string[]): void {
  for (const type of types) {
    window.addEventListener(type, (event) => event.stopPropagation(), true);
  }
}

export const QUIET_MOTION_EVENTS_SCRIPT = inlineScript(quietMotionEvents, [MOTION_EVENTS]);
