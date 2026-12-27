// After `next build`: fails when a page's stylesheet would need a second round trip in Lighthouse's
// mobile simulation, which delays the first paint by 150 ms (spec §4.1: FCP, speed index, and LCP
// when it is text). It also guards the home story (plan 5c): fails when a render-blocking
// stylesheet of any page holds a story token (--story-), and when none of the home page's lazy
// stylesheets (next/dynamic, react-loadable-manifest.json) holds one: the story's styles must come
// when the story mounts on the client, after load and near the viewport, off the first paint. The
// rules are src/lib/perf/stylesheet-round-trips.ts; this reads the build. It also fails when it
// cannot read the build (no manifest global, no page, no home page or its stylesheets), so a Next
// upgrade that changes the manifests never lets it pass on nothing.
// Usage: pnpm --filter @motorent/web check:stylesheets (Node strips the rule's types itself).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import {
  HOME_ROUTE,
  lazyStylesheetFiles,
  manifestRoutes,
  SAFETY_MARGIN_BYTES,
  STORY_TOKEN_PREFIX,
  storyLeaks,
  stylesheetOverruns,
  uncheckedReasons,
} from '../src/lib/perf/stylesheet-round-trips.ts';

const NEXT_DIR = fileURLToPath(new URL('../.next/', import.meta.url));
const APP_DIR = join(NEXT_DIR, 'server', 'app');
const MANIFEST = 'page_client-reference-manifest.js';
/** The home page's lazy modules (next/dynamic) and the files each loads. */
const HOME_LAZY_MANIFEST = join(APP_DIR, ...HOME_ROUTE.split('/'), 'react-loadable-manifest.json');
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

const texts = new Map();
function textOf(file) {
  if (!texts.has(file)) texts.set(file, readFileSync(join(NEXT_DIR, file), 'utf8'));
  return texts.get(file);
}
const bytesOf = (file) => gzipSync(textOf(file), { level: GZIP_LEVEL }).length + HEADER_BYTES;

/** The render-blocking stylesheets of every page in a manifest, with their text and transfer size. */
function entries(path) {
  const context = {};
  runInNewContext(readFileSync(path, 'utf8'), context);
  return manifestRoutes(context.__RSC_MANIFEST, relative(NEXT_DIR, path)).map(
    ({ route, files }) => ({
      route,
      stylesheets: files.map((file) => ({ file, text: textOf(file), bytes: bytesOf(file) })),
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
let lazy;
try {
  lazy = lazyStylesheetFiles(
    JSON.parse(readFileSync(HOME_LAZY_MANIFEST, 'utf8')),
    relative(NEXT_DIR, HOME_LAZY_MANIFEST),
  ).map((file) => ({ file, text: textOf(file), bytes: bytesOf(file) }));
} catch (error) {
  fail([error instanceof Error ? error.message : String(error)]);
}
for (const { file, bytes } of lazy) console.log(`${HOME_ROUTE}: lazy ${file}, ${bytes} B`);

const problems = [];
for (const { route, file, bytes, limit, count } of stylesheetOverruns(routes)) {
  problems.push(
    `${route}: ${file} is ${bytes} B, within ${SAFETY_MARGIN_BYTES} B of (or over) the ${limit} B ` +
      `each of ${count} stylesheets gets in the first round trip: Lighthouse's first paint would ` +
      `wait one more (150 ms).`,
  );
}
for (const { route, file } of storyLeaks(routes)) {
  problems.push(
    `${route}: the render-blocking ${file} holds ${STORY_TOKEN_PREFIX} tokens: the home story's ` +
      `styles must load with the story (home-story-view.tsx), off the first paint.`,
  );
}
if (!lazy.some(({ text }) => text.includes(STORY_TOKEN_PREFIX))) {
  problems.push(
    `${HOME_ROUTE}: no lazy stylesheet holds ${STORY_TOKEN_PREFIX} tokens: has the home story ` +
      `stopped loading with next/dynamic, or Next changed its manifests?`,
  );
}
for (const problem of problems) console.error(problem);
process.exit(problems.length > 0 ? 1 : 0);
