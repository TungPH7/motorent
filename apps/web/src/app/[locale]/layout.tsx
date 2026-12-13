import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ThemeFirstFrame } from '~/components/theme/theme-first-frame';
import { brandLatin, brandVietnamese } from '~/config/fonts';
import { defaultLocale, isLocale, localeSettings } from '~/config/i18n';
import '~/styles/tokens.css';
import '~/styles/base.css';

/**
 * Every page renders per request; the api's data is cached on its own (src/lib/api). Nothing is
 * prerendered, so the shop's details are never baked into the build, and a missing page answers
 * with a real 404 (with Cache Components, a prerendered shell answered 200 before notFound()).
 */
export const dynamic = 'force-dynamic';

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
  return { title: t('fallbackName') };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return (
    // The theme script sets data-mode and color-scheme before React hydrates.
    <html
      lang={localeSettings[locale].languageTag}
      className={`${brandLatin.variable} ${brandVietnamese.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeFirstFrame />
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
