import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { ROUTES } from '~/config/routes';
import { metadataLocale } from '~/lib/i18n/metadata-locale';
import { sitePageMetadata } from '~/lib/seo/site-page-metadata';
import { SiteChatDock } from '~/features/chat/components/chat-dock/site-chat-dock';
import { HOME_HERO_ID } from '~/features/site/components/home-hero/home-hero-id';
import { HomePage } from '~/features/site/components/home-page/home-page';
import { HomeStory } from '~/features/site/components/home-story/home-story';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { pageLocale } from '~/lib/i18n/page-locale';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = await metadataLocale(params);
  const t = await getTranslations({ locale, namespace: 'home' });
  return sitePageMetadata({ locale, path: ROUTES.home, title: t('title'), description: t('lead') });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await pageLocale(params);
  const [site, models] = await Promise.all([getSite(), getBikeModels()]);
  return (
    <>
      <HomePage
        site={site}
        models={models}
        locale={locale}
        now={new Date()}
        // Frames 4–9 mount on the client, after load and near the viewport, their stylesheet off
        // the first paint (spec §5.7.4): nothing shows in their place until then.
        story={
          <Suspense fallback={null}>
            <HomeStory site={site} models={models} locale={locale} />
          </Suspense>
        }
      />
      {/* The hero has its own chat button (with a chat app on): the dock waits until the hero has
          left the screen. Without one, the dock's lone call button shows at once. */}
      <SiteChatDock
        locale={locale}
        {...(site.chatChannels.length > 0 ? { giveWayTo: HOME_HERO_ID } : {})}
      />
    </>
  );
}
