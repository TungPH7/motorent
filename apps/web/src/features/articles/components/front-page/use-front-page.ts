import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import type { Locale } from '~/config/i18n';
import { frontPage } from '~/lib/articles/front-page';
import type { GuideList } from '~/lib/articles/guide-list';
import { topicCounts } from '~/lib/articles/guide-topics';
import type { MaskBox } from '~/lib/photos/mask-box';
import { modelPhotos, type ModelPhoto } from '~/lib/photos/model-photos';
import { guideCard, paperDate, topicLink, type GuideCard } from '../paper/guide-card';
import { frontLayout, type ColourGroup } from './front-layout';
import type { ColourBlockView, ParkedBike } from './colour-block';

/** A bar of one topic says nothing: from two on. */
const MIN_TOPICS = 2;

export interface FrontPageInput {
  list: GuideList;
  locale: Locale;
  /** Every model of the shop, in its own order. */
  models: readonly PublicBikeModel[];
  /** Where the bike stands in the models' photos, by the photo's `src` (lib/photos/bike-box). */
  boxes: Readonly<Record<string, MaskBox | null>>;
}

/** The shop's first bike, to park on a page of colour: only when it can be cut out of its photo. */
function parkedBike({
  models,
  boxes,
}: Pick<FrontPageInput, 'models' | 'boxes'>): ParkedBike | null {
  const [model] = models;
  const photo: ModelPhoto | undefined = model && modelPhotos(model)[0];
  const box = photo && boxes[photo.src];
  return photo?.depthSrc && box ? { photo, box } : null;
}

/** The words and the guides of the front page (or a later page), each in its place on the sheet. */
export function useFrontPage({ list, locale, models, boxes }: FrontPageInput) {
  const t = useTranslations('guides');
  const layout = frontLayout(frontPage(list.items));
  const card = (entry: Parameters<typeof guideCard>[0]): GuideCard => guideCard(entry, locale, t);
  const block = ({ topic, entries }: ColourGroup): ColourBlockView => ({
    topic: topic && topicLink(topic, t),
    guides: entries.map(card),
  });
  const counts = topicCounts(list.guides);
  const updated = list.guides.reduce(
    (latest, { publishedAt }) => (publishedAt > latest ? publishedAt : latest),
    '',
  );
  return {
    title: t('title'),
    /** What the paper is about; a later page says which one it is instead. */
    about: list.page === 1 ? t('description') : t('pageOf', { page: list.page, pages: list.pages }),
    lastUpdate: t('lastUpdate', { date: paperDate(updated, locale) }),
    topicsLabel: t('topicsLabel'),
    topics:
      counts.length < MIN_TOPICS
        ? []
        : counts.map(({ topic, count }) => ({ ...topicLink(topic, t), count })),
    lead: card(layout.lead),
    colour: layout.colour && block(layout.colour),
    stories: layout.stories.map(card),
    photoRows: layout.photoRows.map((row) => row.map(card)),
    colourRows: layout.colourRows.map((row) => row.map(block)),
    parked: parkedBike({ models, boxes }),
  };
}
