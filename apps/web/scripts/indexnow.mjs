// Tells search engines that use IndexNow (Bing, which also feeds DuckDuckGo and Yahoo, Yandex,
// Naver, Seznam…) about every page of the sitemap. Run after a deploy that adds or changes pages,
// once the site is indexed (SITE_INDEXING=true) and INDEXNOW_KEY is set on the server:
//
//   SITE_URL=https://example.com INDEXNOW_KEY=<key> node scripts/indexnow.mjs [--dry-run]
//
// It checks first that the site serves the key at /<key>.txt (src/app/api/indexnow).
import { pathToFileURL } from 'node:url';

const ENDPOINT = 'https://api.indexnow.org/indexnow';
/** IndexNow takes at most this many URLs per request. */
const MAX_URLS = 10_000;
const TIMEOUT_MS = 15_000;

const XML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/**
 * The pages a sitemap lists (its <loc>s; alternates are pages of their own <url>).
 * @param {string} xml
 * @returns {string[]}
 */
export function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(([, loc = '']) =>
    loc.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => XML_ENTITIES[name]),
  );
}

/**
 * The request IndexNow expects: our host, the key, where the key file is, and our pages only.
 * @param {{ siteUrl: string, key: string, urls: string[] }} input
 * @returns {{ host: string, key: string, keyLocation: string, urlList: string[] }}
 */
export function indexNowPayload({ siteUrl, key, urls }) {
  const origin = new URL(siteUrl).origin;
  return {
    host: new URL(origin).host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList: urls.filter((url) => new URL(url).origin === origin).slice(0, MAX_URLS),
  };
}

async function main() {
  const { SITE_URL: siteUrl, INDEXNOW_KEY: key } = process.env;
  if (!siteUrl || !key) throw new Error('Set SITE_URL and INDEXNOW_KEY.');
  const dryRun = process.argv.includes('--dry-run');
  const signal = () => AbortSignal.timeout(TIMEOUT_MS);

  const sitemap = await fetch(new URL('/sitemap.xml', siteUrl), { signal: signal() });
  if (!sitemap.ok) throw new Error(`sitemap.xml answered ${sitemap.status}`);
  const payload = indexNowPayload({ siteUrl, key, urls: sitemapUrls(await sitemap.text()) });

  const keyFile = await fetch(payload.keyLocation, { signal: signal() });
  if (!keyFile.ok || (await keyFile.text()).trim() !== key) {
    throw new Error(
      `${payload.keyLocation} does not serve the key: is INDEXNOW_KEY set on the site?`,
    );
  }
  if (dryRun) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  const answer = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: signal(),
  });
  // 200: received; 202: received, key check pending.
  if (answer.status !== 200 && answer.status !== 202) {
    throw new Error(`IndexNow answered ${answer.status}: ${await answer.text()}`);
  }
  console.log(`IndexNow took ${payload.urlList.length} URLs (${answer.status}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
