// Plain TypeScript with no imports: scripts/check-stylesheets.mjs loads this file with Node's own
// type stripping, after `next build`.

/**
 * Lighthouse's mobile network (Lantern's simulation of slow 4G, the settings CI runs): the round
 * trip and the bandwidth that the requests in flight share.
 */
const SLOW_4G = { rttMs: 150, throughputKbps: 1638.4 } as const;
/** Lantern's TCP model: a segment's payload and the first window of a connection, in segments. */
const TCP_SEGMENT_BYTES = 1460;
const INITIAL_WINDOW_SEGMENTS = 10;

/**
 * The bytes one stylesheet gets in its first round trip when `count` stylesheets load together:
 * the head's stylesheets all start once the HTML has arrived and share the bandwidth, so each
 * connection's window is its share of one round trip, in whole segments, never more than the first
 * window. A stylesheet bigger than this needs a second round trip, and the first paint (FCP, and
 * with it speed index and a text LCP) waits 150 ms longer.
 */
export function firstRoundTripBytes(count: number): number {
  const bitsPerSecond = (SLOW_4G.throughputKbps * 1024) / count;
  const bytesPerRoundTrip = (bitsPerSecond / 8) * (SLOW_4G.rttMs / 1000);
  const segments = Math.min(
    INITIAL_WINDOW_SEGMENTS,
    Math.floor(bytesPerRoundTrip / TCP_SEGMENT_BYTES),
  );
  return segments * TCP_SEGMENT_BYTES;
}

export interface RouteStylesheets {
  route: string;
  /** The render-blocking stylesheets of the route, with their transfer size (headers included). */
  stylesheets: readonly { file: string; bytes: number }[];
}

export interface StylesheetOverrun {
  route: string;
  file: string;
  bytes: number;
  /** The first round trip's share of each stylesheet on this route. */
  limit: number;
  /** How many stylesheets the route loads together. */
  count: number;
}

/** The stylesheets that need a second round trip on the route that loads them. */
export function stylesheetOverruns(routes: readonly RouteStylesheets[]): StylesheetOverrun[] {
  return routes.flatMap(({ route, stylesheets }) => {
    const count = stylesheets.length;
    if (count === 0) return [];
    const limit = firstRoundTripBytes(count);
    return stylesheets
      .filter(({ bytes }) => bytes > limit)
      .map(({ file, bytes }) => ({ route, file, bytes, limit, count }));
  });
}
