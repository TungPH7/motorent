import { notFound } from 'next/navigation';
import type { Locale } from '~/config/i18n';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { loadGuideList } from '~/lib/articles/guide-list';
import { bikeBoxes } from '~/lib/photos/bike-box';
// Last, on purpose: Next cuts the site's stylesheets along the order of the imports, and a page's
// large one in the middle broke the shared one up on every page (scripts/check-stylesheets.mjs).
import { FrontPage } from '~/features/articles/components/front-page/front-page';

/**
 * A page of the guides of the language, for /guides and /guides/page/<n>. No guide published in it,
 * or no such page, is a 404; a list the api has never answered is the error page instead.
 */
export async function FrontRoute({ locale, page }: { locale: Locale; page: number }) {
  const list = await loadGuideList({ locale, page });
  if (list === null) notFound();
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  const boxes = await bikeBoxes(models);
  return (
    <>
      <FrontPage list={list} locale={locale} site={site} models={models} boxes={boxes} />
      <SiteChatDock locale={locale} />
    </>
  );
}
