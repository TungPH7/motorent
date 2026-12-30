// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THEME_KEYS } from '@motorent/contracts/themes';
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { defaultLocale, locales } from '~/config/i18n';

type MessageTree = { [key: string]: string | MessageTree };

const readMessages = (locale: string) =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../../messages/${locale}.json`, import.meta.url)), 'utf8'),
  ) as MessageTree;

/** Every leaf of a tree of messages, as `group.key` and its text. */
function leaves(tree: MessageTree, prefix = ''): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string'
      ? [[`${prefix}${key}`, value] as [string, string]]
      : leaves(value, `${prefix}${key}.`),
  );
}

const english = new Map(leaves(readMessages(defaultLocale)));

/**
 * Text that may stay as in English: the chat apps' names (brands), "Email" and "Cookies" (loanwords), the
 * patterns of punctuation only (the
 * island section's "{kind} · {landmark}" and "01 / 03", the space between the licence's sentences, the comma between two hour prices), the city on the story's key tag and
 * postmarks and on the late dial ("Da Nang", which French writes as English does), the words printed on the story's two
 * international permits (they depict a real document) and the short names of the two ("IDP · 1968"), "Convention" on its stamp, which French
 * writes as English does, "Orange" as a bike's colour, "{paint}, {year}" as a bike's title and
 * "{title}. {status}" as its line on a poster and "{model}, {paint}" as its picture's name, which French writes so too, "{title}, page {page}" and "Page {page}" on the guides' further pages, which French writes so too, Google's name on the story's rating, and "Mở cửa" on the shop's own sign,
 * which is Vietnamese whatever the page's language.
 */
const SAME_IN_EVERY_LANGUAGE =
  /^chat\.apps\.|^footer\.(email|rights)$|^consent\.title$|^bikes\.summary\.(sentence|bare)$|^bikes\.types\.SCOOTER$|^bikes\.specValues\.|^bikes\.(colors\.\w+\.ORANGE|units\.(title|line)|pick\.photo)$|^guides\.(hoursGroup|distanceKm|pagedTitle|pager\.page)$|^islands\.(kindAt|counter)$|^nav\.short\.faq$|^language\.menu$|^prices\.late\.(place|hourly\.both)$|^story\.(steps\.keyPlace|guides\.place|licence\.(join|booklet\.\w+|stamps\.ok\.word|captions\.(ok|no)\.short)|rating\.(decal\.brand|sign\.openVi))$/;

/** A value for every argument the messages use. */
const SAMPLE_VALUES = {
  year: 2026,
  shop: 'Shop name',
  id: 'shop_id',
  code: 'EN',
  app: 'App name',
  title: 'Hai Van Pass',
  date: 'Friday 11 December',
  price: '150.000 ₫',
  estimate: '≈ US$6',
  name: 'Honda Lead',
  kind: 'scooter',
  details: '125 cc engine',
  cc: 125,
  watts: 2000,
  kmh: 90,
  km: 200,
  liters: 37,
  mm: 760,
  model: 'Honda Lead',
  n: 1,
  count: 3,
  value: 125,
  bike: 'Honda Lead',
  // One bike of a model: `color` and `detail` choose the words, `paint` is the colour's name.
  color: 'RED',
  paint: 'red',
  plate: '43T1-000.01',
  detail: 'yearAndPlate',
  status: 'backOn',
  free: 2,
  freeKm: 2,
  perKm: '15.000 ₫',
  stars: '4.8',
  label: '1,200',
  from: 'Monday',
  to: 'Saturday',
  days: 'Monday',
  hours: '7:30 AM – 9:00 PM',
  landmark: 'Dragon Bridge',
  // The island counter: the numbers already written with the locale's digits.
  current: '02',
  total: '03',
  position: 2,
  // The licence the story's models need: their names already joined as the language joins a list.
  names: 'Honda Lead and Yamaha Sirius',
  licenceClass: 'A1',
  // Two of its sentences, set one after the other.
  before: 'All three bikes need an A1 motorbike licence.',
  after: 'Visitors need a permit.',
  // The story's sample chat: a time already written in the language's way.
  time: '9:00 AM',
  first: 'VinFast Evo',
  second: 'Honda Lead',
  // The page of a guide list, and how long a guide takes to read.
  page: 2,
  pages: 3,
  description: 'Rides from Da Nang.',
  minutes: 3,
  // The late dial: a time after the return time, the hour prices already joined into a sentence.
  h: 2,
  m: 20,
  sum: 'That is 3 started hours:',
  prices: '30.000 ₫ on the Evo and the Lead, 25.000 ₫ on the Sirius',
  bikes: 'the Evo and the Lead',
  low: '25.000 ₫',
  high: '30.000 ₫',
  // Whether an English "a" before the bike is an "an".
  vowel: 'yes',
  // The deposit and an extra hour: `some` or `none` choose the words.
  deposit: 'some',
  depositPrice: '2.000.000 ₫',
  hour: 'some',
  hourPrice: '30.000 ₫',
  // Rich-text tags (t.rich): the price set apart inside its sentence, the island on show.
  amount: (chunks: string[]) => chunks.join(''),
  mark: (chunks: string[]) => chunks.join(''),
  author: (chunks: string[]) => chunks.join(''),
};

describe.each(locales)('messages/%s.json', (locale) => {
  const strings = new Map(leaves(readMessages(locale)));

  it('has exactly the keys of en.json', () => {
    expect([...strings.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('has a greeting for every holiday theme', () => {
    for (const key of THEME_KEYS) expect(strings.get(`themes.greeting.${key}`), key).toBeTruthy();
  });

  it('has no empty text, and keeps it in Unicode NFC', () => {
    for (const [key, text] of strings) {
      expect(text.trim(), key).not.toBe('');
      expect(text, key).toBe(text.normalize('NFC'));
    }
  });

  it('formats every message', () => {
    const errors: string[] = [];
    const translate = createTranslator({
      locale,
      messages: readMessages(locale),
      onError: (error) => errors.push(error.message),
    });
    for (const key of strings.keys()) {
      (translate as unknown as (k: string, v: typeof SAMPLE_VALUES) => string)(key, SAMPLE_VALUES);
    }
    expect(errors).toEqual([]);
  });

  it.skipIf(locale === defaultLocale)('translates every text', () => {
    for (const [key, text] of strings) {
      if (SAME_IN_EVERY_LANGUAGE.test(key)) continue;
      expect(text, key).not.toBe(english.get(key));
    }
  });
});
