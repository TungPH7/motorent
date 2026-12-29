import { useTranslations } from 'next-intl';
import { posterPalette } from '~/lib/bikes/poster-order';
import { shopDisplayName } from '~/lib/site/shop-name';
import { stageView } from '../unit-stage/stage-view';
import type { BikeDetailPageProps } from './bike-detail-page';

/** The words and pictures of the poster at the top: the same bike in each of them. */
export function useBikeDetail({
  model,
  models,
  locale,
  site,
  now,
  boxes,
  bike,
}: Omit<BikeDetailPageProps, 'description' | 'descriptionBody'>) {
  const t = useTranslations('bikes');
  const chat = useTranslations('chat');
  const siteWords = useTranslations('site');
  return stageView(model, {
    locale,
    rates: site.rates,
    now,
    boxes,
    t,
    site,
    chat,
    shopName: shopDisplayName(site) || siteWords('fallbackName'),
    palette: posterPalette(models, model.slug),
    bike,
  });
}
