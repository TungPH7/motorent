import { useMediaQuery } from './use-media-query';

/** Wider than --bp-md (760px), where the dock leaves the bottom of the screen. */
const WIDE_QUERY = '(min-width: 761px)';

/** True on a laptop-wide screen; false on a phone (and where the browser cannot tell). */
export function useWideScreen(): boolean {
  return useMediaQuery(WIDE_QUERY);
}
