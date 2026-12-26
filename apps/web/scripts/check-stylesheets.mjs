// After `next build`: fails when a page's stylesheet would need a second round trip in Lighthouse's
// mobile simulation, which delays the first paint by 150 ms (spec §4.1: FCP, speed index, and LCP
// when it is text). The rule is src/lib/perf/stylesheet-round-trips.ts; this reads the build. It
// also fails when it cannot read the build (no manifest global, no page, no home page), so a Next
// upgrade that changes the manifests never lets it pass on nothing.
// Usage: pnpm --filter @motorent/web check:stylesheets (Node strips the rule's types itself).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import {
  manifestRoutes,
  stylesheetOverruns,
  uncheckedReasons,
} from '../src/lib/perf/stylesheet-round-trips.ts';

const NEXT_DIR = fileURLToPath(new URL('../.next/', import.meta.url));
const APP_DIR = join(NEXT_DIR, 'server', 'app');
const MANIFEST = 'page_client-reference-manifest.js';
/** The server's gzip level for static files, and what CI's Lighthouse counted on top of the gzip
 * body of each stylesheet: its response headers (run 52005726077). */
const GZIP_LEVEL = 6;
const HEADER_BYTES = 570;

/** Every page's client reference manifest under the build's app folder. */
function manifests(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return manifests(path);
    return name === MANIFEST ? [path] : [];
  });
}

const transferBytes = new Map();
function bytesOf(file) {
  if (!transferBytes.has(file)) {
    const gzip = gzipSync(readFileSync(join(NEXT_DIR, file)), { level: GZIP_LEVEL });
    transferBytes.set(file, gzip.length + HEADER_BYTES);
  }
  return transferBytes.get(file);
}

/** The render-blocking stylesheets of every page in a manifest, with their transfer sizes. */
function entries(path) {
  const context = {};
  runInNewContext(readFileSync(path, 'utf8'), context);
  return manifestRoutes(context.__RSC_MANIFEST, relative(NEXT_DIR, path)).map(
    ({ route, files }) => ({
      route,
      stylesheets: files.map((file) => ({ file, bytes: bytesOf(file) })),
    }),
  );
}

/** Stops the check with the reasons it cannot judge the build: it must never pass on nothing. */
function fail(reasons) {
  for (const reason of reasons) console.error(reason);
  process.exit(1);
}

let paths;
try {
  paths = manifests(APP_DIR);
} catch {
  paths = [];
}
if (paths.length === 0) fail([`No build in ${NEXT_DIR}: run next build first.`]);

let read;
try {
  read = paths.flatMap(entries);
} catch (error) {
  fail([error instanceof Error ? error.message : String(error)]);
}
const routes = [...new Map(read.map((entry) => [entry.route, entry])).values()].sort((a, b) =>
  a.route.localeCompare(b.route),
);
const reasons = uncheckedReasons(routes);
if (reasons.length > 0) fail(reasons);
for (const { route, stylesheets } of routes) {
  if (stylesheets.length === 0) continue;
  const sizes = stylesheets.map(({ bytes }) => bytes).join(' + ');
  console.log(`${route}: ${stylesheets.length} stylesheets, ${sizes} B`);
}
const overruns = stylesheetOverruns(routes);
for (const { route, file, bytes, limit, count } of overruns) {
  console.error(
    `${route}: ${file} is ${bytes} B, over the ${limit} B each of ${count} stylesheets gets in ` +
      `the first round trip: Lighthouse's first paint waits one more (150 ms).`,
  );
}
process.exit(overruns.length > 0 ? 1 : 0);
