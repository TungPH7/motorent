import { SITE_PAGES } from '@motorent/contracts/articles';
import { shopDateOf } from '@motorent/contracts/shop-time';
import { THEME_ATTRIBUTE_NAME, themeAttributeValue } from '@motorent/contracts/themes';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteFooter } from '~/components/layout/site-footer/site-footer';
import { SiteHeader } from '~/components/layout/site-header/site-header';
import { LanguageTargetsProvider } from '~/components/layout/language-picker/language-targets';
import { SkipLink } from '~/components/layout/skip-link/skip-link';
import { QuietMotionEvents } from '~/components/quiet-motion-events/quiet-motion-events';
import { JsonLd } from '~/components/seo/json-ld';
import { ThemeFirstFrame } from '~/components/theme/theme-first-frame';
import { Measurement } from '~/features/measurement/components/measurement';
import { serverEnv } from '~/config/env/server-env';
import { brandLatin, needsVietnameseFace, vietnameseFaceUrl } from '~/config/fonts';
import { defaultLocale, isLocale, localeSettings } from '~/config/i18n';
import { ROUTES } from '~/config/routes';
import { getPathname } from '~/i18n/navigation';
import { ContactTrackingProvider } from '~/lib/measurement/contact-tracking-provider';
import { getArticleEntries } from '~/lib/api/articles-data';
import { isPageEntry } from '~/lib/articles/page-entries';
import { getSite } from '~/lib/api/site-data';
import { languageTargets } from '~/lib/i18n/language-targets';
import { clientMessages } from '~/lib/i18n/client-messages';
import { OG_IMAGE_SIZE } from '~/lib/seo/og-style';
import { buildSiteMetadata } from '~/lib/seo/site-metadata';
import { siteGraph } from '~/lib/seo/structured-data';
import { ogImageUrl } from '~/lib/seo/urls';
import { LOGO_URL } from '~/lib/site/brand-assets';
import { shopDisplayName } from '~/lib/site/shop-name';
import { shopNameFor } from '~/lib/site/shop-name-for';
import '~/styles/fonts.css';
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
  const env = serverEnv();
  const site = await getSite();
  return buildSiteMetadata({
    shopName: await shopNameFor(site, isLocale(locale) ? locale : defaultLocale),
    naverVerification: site.naverVerification,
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
  const [site, articleEntries] = await Promise.all([getSite(), getArticleEntries()]);
  const targets = languageTargets(articleEntries, locale);
  const livePages = SITE_PAGES.filter((page) =>
    articleEntries.some((entry) => isPageEntry(entry, page, locale)),
  );
  const env = serverEnv();
  const graph = siteGraph({
    site,
    shopName: await shopNameFor(site, locale),
    locale,
    siteUrl: env.SITE_URL,
    logoUrl: `${env.SITE_URL}${LOGO_URL}`,
    image: { url: ogImageUrl(env.SITE_URL, locale), ...OG_IMAGE_SIZE },
  });
  // The shop's year (Da Nang), for the footer's copyright line.
  const year = Number(shopDateOf(new Date()).slice(0, 4));
  // Measure only on the official address, never a preview, and only with an id set.
  const measurement = env.SITE_INDEXING && !(await draftMode()).isEnabled ? site.measurement : null;
  // The holiday theme running today, if any: the tokens follow it (styles/tokens.css).
  const themeAttribute = site.activeTheme
    ? { [THEME_ATTRIBUTE_NAME]: themeAttributeValue(site.activeTheme) }
    : {};
  return (
    // The theme script sets data-mode and color-scheme before React hydrates.
    <html
      lang={localeSettings[locale].languageTag}
      className={brandLatin.variable}
      suppressHydrationWarning
      {...themeAttribute}
    >
      <body>
        {/* A tag, which React puts in the head, and not its preload(): asked for after the site has
            been waited for, that one is in no header and no tag when the site is read again. */}
        {needsVietnameseFace(locale, shopDisplayName(site)) && (
          <link
            rel="preload"
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
            href={vietnameseFaceUrl}
          />
        )}
        <ThemeFirstFrame />
        <QuietMotionEvents />
        <NextIntlClientProvider messages={clientMessages(await getMessages())}>
          <ContactTrackingProvider config={measurement}>
            <LanguageTargetsProvider targets={targets}>
              <SkipLink />
              <SiteHeader
                shopName={shopDisplayName(site)}
                showGuides={targets.guideLocales.includes(locale)}
                showFaq={livePages.includes('FAQ')}
              />
              {children}
              <SiteFooter
                site={site}
                year={year}
                livePages={livePages}
                showGuides={targets.guideLocales.includes(locale)}
                showCookieSettings={measurement !== null}
              />
            </LanguageTargetsProvider>
            {measurement && (
              <Measurement
                ids={measurement}
                privacyHref={getPathname({ locale, href: ROUTES.privacy })}
              />
            )}
          </ContactTrackingProvider>
        </NextIntlClientProvider>
        <JsonLd data={graph} />
      </body>
    </html>
  );
}
