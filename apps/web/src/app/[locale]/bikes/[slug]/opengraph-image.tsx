import { ImageResponse } from 'next/og';
import { OgCard } from '~/components/seo/og-card/og-card';
import { serverEnv } from '~/config/env/server-env';
import { defaultLocale } from '~/config/i18n';
import { getBikeModels, getSite } from '~/lib/api/site-data';
import { ogAssets } from '~/lib/seo/og-assets';
import { ogPhotoDataUrl } from '~/lib/seo/og-photo';
import { OG_IMAGE_SIZE } from '~/lib/seo/og-style';
import { shopNameFor } from '~/lib/site/shop-name-for';

export const dynamic = 'force-dynamic';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

/** A model's social image: its name and first photo beside the shop's name. */
export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { slug } = await params;
  const env = serverEnv();
  const [site, models, assets] = await Promise.all([getSite(), getBikeModels(), ogAssets()]);
  const model = models.find((candidate) => candidate.slug === slug);
  const photo = model ? await ogPhotoDataUrl(model, env.S3_PUBLIC_BASE_URL) : null;
  return new ImageResponse(
    <OgCard
      shopName={await shopNameFor(site, defaultLocale)}
      host={new URL(env.SITE_URL).host}
      logo={assets.logo}
      {...(model && { title: model.name })}
      photo={photo}
    />,
    { ...OG_IMAGE_SIZE, fonts: assets.fonts },
  );
}
