import { shopDateOf } from '@motorent/contracts/shop-time';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteFooter } from '~/components/layout/site-footer/site-footer';
import { SiteHeader } from '~/components/layout/site-header/site-header';
import { SkipLink } from '~/components/layout/skip-link/skip-link';
import { ThemeFirstFrame } from '~/components/theme/theme-first-frame';
import { ChatDock } from '~/features/chat/components/chat-dock/chat-dock';
import { serverEnv } from '~/config/env/server-env';
import { brandLatin, brandVietnamese } from '~/config/fonts';
import { defaultLocale, isLocale, localeSettings } from '~/config/i18n';
import { getSite } from '~/lib/api/site-data';
import { buildSiteMetadata } from '~/lib/seo/site-metadata';
import { LOGO_URL } from '~/lib/site/brand-assets';
import { shopDisplayName } from '~/lib/site/shop-name';
import '~/styles/tokens.css';
import '~/styles/base.css';

/**
 * Every page renders per request; the api's data is cached on its own (src/lib/api). Nothing is
 * prerendered, so the shop's details are never baked into the build, and a missing page answers
 * with a real 404 (with Cache Components, a prerendered shell answered 200 before notFound()).
 */
export const dynamic = 'force-dynamic';

/** Content may reach under a phone's notch and home bar; the safe-area padding keeps it clear. */
export const viewport: Viewport = { viewportFit: 'cover' };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: isLocale(locale) ? locale : defaultLocale,
    namespace: 'site',
  });
  const env = serverEnv();
  return buildSiteMetadata({
    shopName: shopDisplayName(await getSite()) || t('fallbackName'),
    siteUrl: env.SITE_URL,
    indexing: env.SITE_INDEXING,
    iconUrl: LOGO_URL,
  });
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  const site = await getSite();
  const t = await getTranslations({ locale, namespace: 'site' });
  const shopName = shopDisplayName(site) || t('fallbackName');
  // The shop's year (Da Nang), for the footer's copyright line.
  const year = Number(shopDateOf(new Date()).slice(0, 4));
  return (
    // The theme script sets data-mode and color-scheme before React hydrates.
    <html
      lang={localeSettings[locale].languageTag}
      className={`${brandLatin.variable} ${brandVietnamese.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeFirstFrame />
        <NextIntlClientProvider>
          <SkipLink />
          <SiteHeader shopName={shopDisplayName(site)} />
          {children}
          <SiteFooter site={site} year={year} />
          <ChatDock site={site} shopName={shopName} locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
