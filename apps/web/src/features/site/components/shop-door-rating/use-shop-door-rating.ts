import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { heroModel } from '~/lib/bikes/hero-model';
import { googleRatingView } from '~/lib/format/google-rating';
import { modelPhotos } from '~/lib/photos/model-photos';
import { shopDisplayName } from '~/lib/site/shop-name';
import type { ShopDoorRatingProps } from './use-shop-door-rating-view';

/**
 * Frame 8's words and numbers (spec §5.4 row 8), worked out on the server: the shop's score and
 * review count on Google, as the language writes them; null while the shop has no rating. Without
 * the address of the reviews, no button and no word about them being open to read. The bike behind
 * the glass is the hero model's (lib/bikes/hero-model), or none without a photo.
 */
export function useShopDoorRating(
  site: PublicSite,
  models: readonly PublicBikeModel[],
  locale: Locale,
): ShopDoorRatingProps | null {
  const t = useTranslations('story.rating');
  const tHome = useTranslations('home');
  if (site.googleRating === null) return null;

  const tag = localeSettings[locale].languageTag;
  const upper = (text: string) => text.toLocaleUpperCase(tag);
  const { stars, reviewCount } = site.googleRating;
  const view = googleRatingView(site.googleRating, locale);
  const hasReviews = site.googleReviewUrl !== '';
  const hero = heroModel(models);
  const photo = hero === null ? undefined : modelPhotos(hero)[0];

  return {
    title: t('title'),
    lead: hasReviews ? t('lead') : t('leadNoReviews'),
    reviews: hasReviews ? { href: site.googleReviewUrl, label: tHome('ratingLink') } : null,
    neon: { name: upper(shopDisplayName(site)), trade: upper(t('trade')) },
    decal: {
      ratedOn: upper(t('decal.ratedOn')),
      brand: t('decal.brand'),
      stars,
      count: tHome('ratingCount', { count: reviewCount, label: view.count }),
      fillPercent: view.fillPercent,
      label: t('decal.label', { stars: view.stars, count: reviewCount, label: view.count }),
      languageTag: tag,
    },
    sign: { open: upper(t('sign.open')), openVi: upper(t('sign.openVi')) },
    bike:
      photo === undefined
        ? null
        : {
            src: photo.src,
            depthSrc: photo.depthSrc,
            ratio: photo.width && photo.height ? `${photo.width} / ${photo.height}` : null,
          },
  };
}
