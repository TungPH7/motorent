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

/**
 * How close to its share a stylesheet may come: the server's gzip and headers vary a little from
 * the check's estimate, so a stylesheet this near the limit counts as over it.
 */
export const SAFETY_MARGIN_BYTES = 256;

/** The stylesheets that need (or nearly need) a second round trip on the route that loads them. */
export function stylesheetOverruns(routes: readonly RouteStylesheets[]): StylesheetOverrun[] {
  return routes.flatMap(({ route, stylesheets }) => {
    const count = stylesheets.length;
    if (count === 0) return [];
    const limit = firstRoundTripBytes(count);
    return stylesheets
      .filter(({ bytes }) => bytes > limit - SAFETY_MARGIN_BYTES)
      .map(({ file, bytes }) => ({ route, file, bytes, limit, count }));
  });
}

/**
 * The home document's budget: Lantern's TCP slow start sends the first window (10 segments) in the
 * first round trip and twice that in the second. A bigger document takes a third round trip
 * before the browser has all of the head's links, and the first paint waits 150 ms more.
 */
export const DOCUMENT_TWO_TRIPS_BYTES = INITIAL_WINDOW_SEGMENTS * TCP_SEGMENT_BYTES * 3;
/** What the document keeps free of that budget: headers, and the server's gzip against ours. */
export const DOCUMENT_MARGIN_BYTES = 2_048;

/**
 * The home story's tokens (features/site/components/home-story/story-tokens.module.css): they
 * belong to the story's lazy stylesheet, which arrives when the story mounts on the client, after
 * load and near the viewport. Found in a render-blocking stylesheet, they mean the story's styles
 * weigh on the first paint.
 */
export const STORY_TOKEN_PREFIX = '--story-';

/** The render-blocking stylesheets, of any route, that hold a story token. */
export function storyLeaks(
  routes: readonly {
    route: string;
    stylesheets: readonly { file: string; text: string }[];
  }[],
): { route: string; file: string }[] {
  return routes.flatMap(({ route, stylesheets }) =>
    stylesheets
      .filter(({ text }) => text.includes(STORY_TOKEN_PREFIX))
      .map(({ file }) => ({ route, file })),
  );
}

/** The page the check must always find: the home page, where the stylesheets are most. */
export const HOME_ROUTE = '/[locale]/page';
/** What a page renders with: the page itself, and its error and not-found pages, in src/app. */
const RENDERED = /\/src\/app((?:\/.*)?\/(?:page|error|not-found))$/;

export interface RouteFiles {
  route: string;
  /** The stylesheets Next links in the head, in order; inlined ones are no request. */
  files: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The stylesheets of each page in a page's client reference manifest (the value the manifest file
 * sets as globalThis.__RSC_MANIFEST; `source` names the file in errors). Anything not in the shape
 * Next 16 writes fails, so a new Next never turns the check into one that reads nothing.
 */
export function manifestRoutes(manifest: unknown, source: string): RouteFiles[] {
  if (!isRecord(manifest)) {
    throw new Error(`${source}: no __RSC_MANIFEST; has Next changed its manifests?`);
  }
  return Object.values(manifest).flatMap((page) => {
    const entries = isRecord(page) ? page.entryCSSFiles : undefined;
    if (!isRecord(entries)) {
      throw new Error(`${source}: no entryCSSFiles; has Next changed its manifests?`);
    }
    return Object.entries(entries).flatMap(([key, list]) => {
      const files = (Array.isArray(list) ? (list as unknown[]) : [undefined]).flatMap((item) => {
        if (!isRecord(item) || typeof item.path !== 'string') {
          throw new Error(`${source}: ${key} lists a stylesheet without a path`);
        }
        return item.inlined === true ? [] : [item.path];
      });
      const route = RENDERED.exec(key)?.[1];
      return route === undefined ? [] : [{ route, files }];
    });
  });
}

/**
 * The stylesheets of a page's lazy modules (next/dynamic), from its react-loadable-manifest.json:
 * each entry lists the files its chunk loads. Anything not in the shape Next 16 writes fails, as
 * in manifestRoutes.
 */
export function lazyStylesheetFiles(manifest: unknown, source: string): string[] {
  if (!isRecord(manifest)) {
    throw new Error(`${source}: not a loadable manifest; has Next changed its manifests?`);
  }
  return Object.entries(manifest).flatMap(([key, entry]) => {
    const files: unknown = isRecord(entry) ? entry.files : undefined;
    if (!Array.isArray(files) || !files.every((file): file is string => typeof file === 'string')) {
      throw new Error(`${source}: ${key} has no files; has Next changed its manifests?`);
    }
    return files.filter((file) => file.endsWith('.css'));
  });
}

/**
 * Why a build's check would prove nothing: no page read at all, or not the home page, or a home
 * page without a stylesheet (Next would have stopped listing them).
 */
export function uncheckedReasons(
  routes: readonly { route: string; stylesheets: readonly unknown[] }[],
): string[] {
  if (routes.length === 0) {
    return ['No page found in the build manifests: has Next changed their format?'];
  }
  if (!routes.some(({ route, stylesheets }) => route === HOME_ROUTE && stylesheets.length > 0)) {
    return [
      `No stylesheets found for ${HOME_ROUTE}, the home page: has Next changed its manifests?`,
    ];
  }
  return [];
}
