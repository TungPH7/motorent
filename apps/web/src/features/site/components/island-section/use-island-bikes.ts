import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { createElement, type ReactNode } from 'react';
import { serverEnv } from '~/config/env/server-env';
import { localeSettings, type Locale } from '~/config/i18n';
import { availabilityView } from '~/lib/format/availability';
import { modelPhotos } from '~/lib/photos/model-photos';
import { photoPath } from '~/lib/photos/photo-path';
import type { IslandBike, IslandLabels } from './use-island-section';

/** The home page shows the first models only (the api's order: by type, then price): one island each. */
export const ISLAND_LIMIT = 6;

/** "Honda Air Blade": the make, then the model; a name of one word has no second line. */
function nameLines(name: string): IslandBike['nameLines'] {
  const [make = name, ...model] = name.trim().split(/\s+/);
  return { make, model: model.length === 0 ? null : model.join(' ') };
}

/**
 * The island section's bikes and words, worked out on the server: the listed models that have a
 * photo the site may serve, at most ISLAND_LIMIT, with their island image (when the site may serve
 * it), landmark, kind, today's status and counter in the page's language. The client gets the
 * result only: no contracts, no server env.
 */
export function useIslandBikes(
  models: readonly PublicBikeModel[],
  locale: Locale,
  now: Date,
): { bikes: IslandBike[]; labels: IslandLabels } {
  const t = useTranslations('islands');
  const tBikes = useTranslations('bikes');
  const tHome = useTranslations('home');
  const base = serverEnv().S3_PUBLIC_BASE_URL;
  // "01 / 03": two digits, in the language's own digits.
  const digits = new Intl.NumberFormat(localeSettings[locale].languageTag, {
    minimumIntegerDigits: 2,
  });
  const shown = models
    .flatMap((model) => {
      const cover = modelPhotos(model)[0];
      return cover ? [{ model, cover }] : [];
    })
    .slice(0, ISLAND_LIMIT);
  const total = shown.length;

  const bikes = shown.map(({ model, cover }, index): IslandBike => {
    const kind = t(`kinds.${model.type}`);
    const landmark = model.islandLandmark === null ? null : t(`landmarks.${model.islandLandmark}`);
    const status = availabilityView(model.availability, locale, now);
    const island = model.island === null ? null : photoPath(model.island.url, base);
    return {
      slug: model.slug,
      name: model.name,
      nameLines: nameLines(model.name),
      detail: landmark === null ? kind : t('kindAt', { kind, landmark }),
      place: model.islandLandmark === null ? null : t(`places.${model.islandLandmark}`),
      status:
        status.tone === 'available'
          ? null
          : { tone: status.tone, text: tBikes(`status.${status.key}`, status.values) },
      photo: {
        src: cover.src,
        depthSrc: cover.depthSrc,
        ratio: cover.width && cover.height ? `${cover.width} / ${cover.height}` : null,
      },
      island: island === null ? null : { src: island },
      counter: t.rich('counter', {
        current: digits.format(index + 1),
        total: digits.format(total),
        mark: (chunks: ReactNode) => createElement('strong', null, chunks),
      }),
      announcement: t('announce', { name: model.name, position: index + 1, count: total }),
    };
  });

  return {
    bikes,
    labels: {
      eyebrow: t('eyebrow'),
      title: t('title', { count: total }),
      lead: t('lead'),
      leadTouch: t('leadTouch'),
      hint: t('hint'),
      hintTouch: t('hintTouch'),
      list: t('list'),
      previous: t('previous'),
      next: t('next'),
      seeBikes: tHome('seeBikes'),
      seePrices: tHome('seePrices'),
    },
  };
}
