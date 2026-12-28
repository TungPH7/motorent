import type { PublicBikeModel, PublicSite } from '@motorent/contracts/public-site';
import { useTranslations } from 'next-intl';
import { localeSettings, SHOP_LOCALE, type Locale } from '~/config/i18n';
import { heroModel } from '~/lib/bikes/hero-model';
import { chatButtons } from '~/lib/chat/chat-buttons';
import { ringText } from '~/lib/format/ring-text';
import { modelPhotos } from '~/lib/photos/model-photos';
import { shopDisplayName } from '~/lib/site/shop-name';
import { STAMP_RING_SEPARATOR, STAMP_RING_UNITS } from '~/lib/story/stamp-ring';
import type { RentStep, RentStepsProps } from './use-rent-steps-view';

/** A time of day, as [hour, minute]. */
type ClockTime = readonly [number, number];

/**
 * The sample chat's times: the guest writes in the evening, the shop answers two minutes later,
 * the guest thanks it, and the bike comes at nine the next morning. Samples, not the shop's hours.
 */
export const SAMPLE_TIMES = {
  asked: [21, 4],
  answered: [21, 6],
  thanked: [21, 7],
  delivery: [9, 0],
} as const satisfies Record<string, ClockTime>;

/**
 * Frame 4's words and data (spec §5.4 row 4), worked out on the server: the three steps numbered
 * in the page's digits; step 1 names the first chat app of the language (the ring chat button's),
 * or none when no app is on; in the sample chat the shop offers the first two listed models (two
 * bikes, unnamed, with fewer on the list); its times are the shop's, on the 24-hour clock in every
 * language; the contract is the printed Vietnamese–English one; the passport stamp; the
 * key's tag with the shop's name. The parked bike is the hero model's photo (lib/bikes/hero-model,
 * as the hero chooses it), or none without a photo.
 */
export function useRentSteps(
  site: PublicSite,
  models: readonly PublicBikeModel[],
  locale: Locale,
): RentStepsProps {
  const t = useTranslations('story.steps');
  const tChat = useTranslations('chat');
  const tSite = useTranslations('site');
  const tag = localeSettings[locale].languageTag;
  const digits = new Intl.NumberFormat(tag);
  // Written the shop's way (21:04, 9:00), as its prices are.
  const clock = new Intl.DateTimeFormat(localeSettings[SHOP_LOCALE].languageTag, {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  });
  const time = ([hour, minute]: ClockTime) => clock.format(Date.UTC(2000, 0, 1, hour, minute));
  const upper = (text: string) => text.toLocaleUpperCase(tag);

  const app = chatButtons(locale, site, tChat('prefill')).main[0]?.app;
  const shopName = shopDisplayName(site) || tSite('fallbackName');
  const label = upper(t('postLabel'));
  const step = (index: number, title: string, text: string): RentStep => ({
    number: digits.format(index),
    label,
    title,
    text,
  });
  const delivery = time(SAMPLE_TIMES.delivery);
  const [first, second] = models;
  const hero = heroModel(models);
  const photo = hero === null ? undefined : modelPhotos(hero)[0];

  return {
    title: t('title'),
    lead: t('lead'),
    steps: [
      step(
        1,
        t('one.title'),
        app === undefined ? t('one.textNoApp') : t('one.text', { app: tChat(`apps.${app}`) }),
      ),
      step(2, t('two.title'), t('two.text')),
      step(3, t('three.title'), t('three.text')),
    ],
    chat: {
      label: t('chat.label'),
      shopName,
      status: t('chat.status'),
      messages: [
        { from: 'guest', text: t('chat.ask'), time: time(SAMPLE_TIMES.asked) },
        {
          from: 'shop',
          text:
            first && second
              ? t('chat.answerModels', {
                  first: first.name,
                  second: second.name,
                  time: delivery,
                })
              : t('chat.answer', { time: delivery }),
          time: time(SAMPLE_TIMES.answered),
        },
        { from: 'guest', text: t('chat.thanks'), time: time(SAMPLE_TIMES.thanked) },
      ],
    },
    contract: {
      title: t('contract.title'),
      languages: t('contract.languages'),
      checked: t('contract.checked'),
    },
    stamp: {
      ring: ringText(t('stamp.ring'), tag, {
        units: STAMP_RING_UNITS,
        separator: STAMP_RING_SEPARATOR,
      }),
      lines: [upper(t('stamp.top')), upper(t('stamp.middle')), upper(t('stamp.bottom'))],
      label: t('stamp.label'),
    },
    hotelTag: { place: t('hotelTag'), time: delivery },
    keyTag: { name: upper(shopName), place: t('keyPlace') },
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
