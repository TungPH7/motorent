import { LICENSE_CLASSES } from '@motorent/contracts/fleet';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { localeSettings, type Locale } from '~/config/i18n';
import { ringText } from '~/lib/format/ring-text';
import { STAMP_RING_SEPARATOR, STAMP_RING_UNITS } from '~/lib/story/stamp-ring';
import type { LicenceDeskProps, NeededClass } from './use-licence-desk-view';

/** The classes a model may need, the smaller first. */
const NEEDED_CLASSES = LICENSE_CLASSES.filter(
  (licenceClass): licenceClass is NeededClass => licenceClass !== 'NONE',
);
/** What the caption's message calls a fleet with no class to name: it needs none, or two. */
const NO_CLASS = 'none';

/**
 * Frame 7's words (spec §5.4 row 7), worked out on the server: a sentence for each licence class a
 * listed model needs, naming those models; the permit a visitor needs beside it, and the one
 * Vietnam does not accept. The frame says nothing about a model whose class is NONE, not even its
 * name: what such a bike asks of its rider is the shop's to explain. The licence card circles a
 * class, and the caption under the accepted permit names it, only when it is the only one needed:
 * beside an A, "your own A1 licence" could read as enough for the class A bike.
 */
export function useLicenceDesk(
  models: readonly PublicBikeModel[],
  locale: Locale,
): LicenceDeskProps {
  const t = useTranslations('story.licence');
  const tag = localeSettings[locale].languageTag;
  const list = new Intl.ListFormat(tag, { type: 'conjunction' });
  const upper = (text: string) => text.toLocaleUpperCase(tag);

  const needed = NEEDED_CLASSES.map((licenceClass) => ({
    licenceClass,
    names: models.filter((model) => model.licenseClass === licenceClass).map(({ name }) => name),
  })).filter(({ names }) => names.length > 0);
  const cardClass = needed.length === 1 ? (needed[0]?.licenceClass ?? null) : null;
  const year1968 = t('booklet.year1968');

  return {
    title: t('title'),
    classes: needed.map(({ licenceClass, names }) =>
      t('needs', { count: names.length, names: list.format(names), licenceClass }),
    ),
    idp: t('idp'),
    carry: t('carry'),
    card: upper(t('card')),
    cardClass,
    booklet: {
      convention1968: t('booklet.convention1968'),
      convention1949: t('booklet.convention1949'),
      title: t('booklet.title'),
      titleFr: t('booklet.titleFr'),
      year1968,
      year1949: t('booklet.year1949'),
    },
    captions: {
      ok: [t('captions.ok.permit'), t('captions.ok.note', { licenceClass: cardClass ?? NO_CLASS })],
      no: [t('captions.no.permit'), t('captions.no.note')],
    },
    stamps: {
      ok: {
        ring: ringText(t('stamps.ok.ring'), tag, {
          units: STAMP_RING_UNITS,
          separator: STAMP_RING_SEPARATOR,
        }),
        year: year1968,
        word: upper(t('stamps.ok.word')),
        label: t('stamps.ok.label'),
      },
      no: {
        lines: [upper(t('stamps.no.top')), upper(t('stamps.no.bottom'))],
        label: t('stamps.no.label'),
      },
    },
  };
}
