import { ImageResponse } from 'next/og';
import { OgCard } from '~/components/seo/og-card/og-card';
import { serverEnv } from '~/config/env/server-env';
import { defaultLocale } from '~/config/i18n';
import { getSite } from '~/lib/api/site-data';
import { ogAssets } from '~/lib/seo/og-assets';
import { OG_IMAGE_SIZE } from '~/lib/seo/og-style';
import { shopNameFor } from '~/lib/site/shop-name-for';

export const dynamic = 'force-dynamic';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

/** Every page's social image: the logo, the shop's name and the site's host. */
export default async function OpenGraphImage() {
  const [site, assets] = await Promise.all([getSite(), ogAssets()]);
  // The card is the same in every language: the brand font covers Latin and Vietnamese only.
  const shopName = await shopNameFor(site, defaultLocale);
  return new ImageResponse(
    <OgCard shopName={shopName} host={new URL(serverEnv().SITE_URL).host} logo={assets.logo} />,
    { ...OG_IMAGE_SIZE, fonts: assets.fonts },
  );
}
