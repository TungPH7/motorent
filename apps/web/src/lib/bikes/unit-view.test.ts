import { BIKE_COLORS } from '@motorent/contracts/bike-colors';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { locales, type Locale } from '~/config/i18n';
import { bikeModelFixture, bikeUnitFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { MESSAGES } from '~/testing/render';
import type { PosterContext } from './poster-mark';
import type { ListedUnit } from './unit-order';
import { unitViews, type UnitView } from './unit-view';

const NOW = new Date('2026-12-29T03:00:00Z');
const BASE = 'https://photos.test/public';
const BOX = { width: 40, height: 30, left: 8, top: 15, boxWidth: 20, boxHeight: 10 };

const FREE = { status: 'AVAILABLE_TODAY', availableFrom: null } as const;
const FIXING = { status: 'MAINTENANCE', availableFrom: null } as const;
const back = (availableFrom: string | null) => ({ status: 'BACK_ON', availableFrom }) as const;
const JANUARY_3 = back('2027-01-03');
const TODAY = back('2026-12-29');
const OVERDUE = back(null);

function context(
  locale: Locale = 'en',
  boxes: PosterContext['boxes'] = {},
  now: Date = NOW,
): PosterContext {
  const t = createTranslator({
    locale,
    messages: MESSAGES[locale],
    namespace: 'bikes',
    onError: (error) => {
      throw error;
    },
  });
  return { locale, rates: null, now, boxes, t };
}

const PLATES = ['43T1-000.01', '43T1-000.02', '43T1-000.03'];
const photo = (name: string, color: PublicBikeModel['photos'][number]['color']) => ({
  ...modelPhotoFixture(`${BASE}/bike-models/evo/${name}.jpg`),
  color,
});

/** The Evo with these bikes, plates in order. */
const evo = (units: Partial<ListedUnit>[], photos: PublicBikeModel['photos'] = []) => ({
  ...bikeModelFixture({ slug: 'vinfast-evo', name: 'VinFast Evo', photos }),
  units: units.map((unit, index): ListedUnit => ({
    ...bikeUnitFixture({ plate: PLATES[index] ?? '' }),
    ...unit,
  })),
});

/** Another bike of the model, unlike any other: the shop has several to choose from. */
const OTHER: Partial<ListedUnit> = { color: 'PINK', modelYear: 2020, availability: FIXING };

/** The view of one bike that stands next to another. */
function viewOf(unit: Partial<ListedUnit>, locale: Locale = 'en'): UnitView {
  const view = unitViews(evo([unit, OTHER]), context(locale)).find(({ key }) => key === PLATES[0]);
  if (!view) throw new Error('no view of the bike');
  return view;
}

const WHITE_2024: Partial<ListedUnit> = { color: 'WHITE', modelYear: 2024 };

describe('unitViews', () => {
  it('says the same bike in its title, photo, box, button and message', () => {
    const src = '/photos/bike-models/evo/red.jpg';
    const [red] = unitViews(
      evo([{ color: 'RED' }, WHITE_2024], [photo('white', 'WHITE'), photo('red', 'RED')]),
      context('en', { [src]: BOX, '/photos/bike-models/evo/white.jpg': null }),
    );
    expect(red).toEqual({
      key: '43T1-000.01',
      color: 'RED',
      colorName: 'Red',
      year: '2025',
      title: 'Red, 2025',
      line: 'Red, 2025. Free today',
      label: 'Red, 2025, 43T1-000.01, free today',
      plate: '43T1-000.01',
      plateLines: ['43-T1', '000.01'],
      status: 'Free today',
      shortStatus: 'Free today',
      gone: false,
      mark: null,
      photo: { src, depthSrc: null, width: null, height: null, color: 'RED' },
      box: BOX,
      ask: 'Ask for the red Evo',
      message: "Hello! I'd like to rent the red VinFast Evo, 2025, plate 43T1-000.01.",
    });
  });

  it('never shows a bike in the photo of another colour', () => {
    const [red] = unitViews(
      evo([{ color: 'RED' }], [photo('white', 'WHITE')]),
      context('en', { '/photos/bike-models/evo/white.jpg': BOX }),
    );
    expect(red).toMatchObject({ photo: null, box: null });
  });

  it('is empty when the api lists no bikes', () => {
    expect(unitViews(bikeModelFixture({ units: [] }), context())).toEqual([]);
  });

  it('lists the free bikes first', () => {
    const views = unitViews(evo([OTHER, WHITE_2024]), context());
    expect(views.map(({ key }) => key)).toEqual(['43T1-000.02', '43T1-000.01']);
  });

  it('says in the button and the message the day a rented bike is back', () => {
    expect(viewOf({ ...WHITE_2024, availability: JANUARY_3 })).toMatchObject({
      status: 'Rented out',
      shortStatus: 'Back 3 Jan',
      gone: true,
      mark: { kind: 'calendar', day: '3', month: 'January' },
      ask: 'Ask about the white Evo from 3 January',
      message:
        "Hello! I'd like to rent the white VinFast Evo, 2024, plate 43T1-000.01, from 3 January.",
    });
  });

  it('asks for today when the bike is back today, also by an answer from before midnight', () => {
    const today = {
      status: 'Back today',
      shortStatus: 'Back today',
      gone: true,
      mark: { kind: 'calendar', day: '29', month: 'December' },
      ask: 'Ask about the white Evo from today',
      message:
        "Hello! I'd like to rent the white VinFast Evo, 2024, plate 43T1-000.01, from today.",
    };
    expect(viewOf({ ...WHITE_2024, availability: TODAY })).toMatchObject(today);
    expect(viewOf({ ...WHITE_2024, availability: back('2026-12-28') })).toMatchObject(today);
  });

  it('names no day for an overdue bike or one in maintenance, and asks when', () => {
    const away = {
      gone: true,
      ask: 'Ask about the white Evo',
      message: 'Hello! When can I rent the white VinFast Evo, 2024, plate 43T1-000.01?',
    };
    expect(viewOf({ ...WHITE_2024, availability: OVERDUE })).toMatchObject({
      ...away,
      status: 'Rented out',
      mark: null,
    });
    expect(viewOf({ ...WHITE_2024, availability: FIXING })).toMatchObject({
      ...away,
      status: 'In maintenance',
      mark: { kind: 'sign', label: 'In maintenance' },
    });
  });

  it('leaves out a missing colour or year, with no comma or space left behind', () => {
    expect(viewOf({ color: 'RED', modelYear: null })).toMatchObject({
      title: 'Red',
      ask: 'Ask for the red Evo',
      message: "Hello! I'd like to rent the red VinFast Evo, plate 43T1-000.01.",
    });
    expect(viewOf({ color: null, modelYear: 2025 })).toMatchObject({
      title: '2025',
      ask: 'Ask for the Evo',
      message: "Hello! I'd like to rent the VinFast Evo, 2025, plate 43T1-000.01.",
    });
    expect(viewOf({ color: null, modelYear: null, availability: JANUARY_3 })).toMatchObject({
      title: 'VinFast Evo',
      ask: 'Ask about the Evo from 3 January',
      message: "Hello! I'd like to rent the VinFast Evo, plate 43T1-000.01, from 3 January.",
    });
  });

  it('leaves the colour out of the button of a model’s only bike, and keeps it in the message', () => {
    const [only] = unitViews(evo([{ color: 'GREY_BLUE', modelYear: 2023 }]), context());
    expect(only).toMatchObject({
      title: 'Grey blue, 2023',
      ask: 'Ask for the Evo',
      message: "Hello! I'd like to rent the grey-blue VinFast Evo, 2023, plate 43T1-000.01.",
    });
  });
});

describe('the words of a bike’s paint chip', () => {
  it.each([
    [FREE, 'free today'],
    [JANUARY_3, 'rented out, back on 3 January'],
    [TODAY, 'rented out, back today'],
    [OVERDUE, 'rented out'],
    [FIXING, 'in maintenance'],
  ])('name the bike and its status (%j)', (availability, words) => {
    expect(viewOf({ ...WHITE_2024, availability }).label).toBe(
      `White, 2024, 43T1-000.01, ${words}`,
    );
  });

  it('leave out a missing colour or year', () => {
    expect(viewOf({ color: 'RED', modelYear: null })).toMatchObject({
      year: null,
      label: 'Red, 43T1-000.01, free today',
      line: 'Red. Free today',
    });
    expect(viewOf({ color: null, modelYear: null }).label).toBe(
      'VinFast Evo, 43T1-000.01, free today',
    );
  });

  it('end the poster’s line in the language’s own way', () => {
    expect(viewOf(WHITE_2024, 'ja').line).toBe('白、2024年式。本日ご利用可能');
    expect(viewOf({ ...WHITE_2024, availability: JANUARY_3 }, 'fr').line).toBe(
      'Blanche, 2024. Louée',
    );
  });
});

describe('the button of bikes alike', () => {
  const asks = (units: Partial<ListedUnit>[]) =>
    Object.fromEntries(unitViews(evo(units), context()).map(({ key, ask }) => [key, ask]));

  it('tells bikes of one colour apart by the year, also from a rented one', () => {
    expect(
      asks([
        { color: 'RED', modelYear: 2023 },
        { color: 'RED', modelYear: 2025, availability: JANUARY_3 },
        { color: 'GREEN', modelYear: 2025 },
      ]),
    ).toEqual({
      '43T1-000.01': 'Ask for the red Evo, 2023',
      '43T1-000.02': 'Ask about the red Evo, 2025, from 3 January',
      '43T1-000.03': 'Ask for the green Evo',
    });
  });

  it('adds the plate when the year is the same too', () => {
    expect(
      asks([
        { color: 'RED', modelYear: 2023 },
        { color: 'RED', modelYear: 2023, availability: OVERDUE },
        { color: 'RED', modelYear: 2025 },
      ]),
    ).toEqual({
      '43T1-000.01': 'Ask for the red Evo, 2023, 43T1-000.01',
      '43T1-000.02': 'Ask about the red Evo, 2023, 43T1-000.02',
      '43T1-000.03': 'Ask for the red Evo, 2025',
    });
  });

  it('gives the plate of a bike of unknown year, and tells bikes without a colour apart', () => {
    expect(
      asks([
        { color: 'RED', modelYear: null },
        { color: 'RED', modelYear: 2025 },
      ]),
    ).toEqual({
      '43T1-000.01': 'Ask for the red Evo, 43T1-000.01',
      '43T1-000.02': 'Ask for the red Evo, 2025',
    });
    expect(
      asks([
        { color: null, modelYear: 2023 },
        { color: null, modelYear: null },
      ]),
    ).toEqual({
      '43T1-000.01': 'Ask for the Evo, 2023',
      '43T1-000.02': 'Ask for the Evo, 43T1-000.02',
    });
  });
});

describe('the plate in two lines', () => {
  it.each([
    ['43T1-000.01', ['43-T1', '000.01']],
    ['43TT1-000.01', ['43-TT1', '000.01']],
    // An electric bike's series, with the plate's own letter and with a plain D.
    ['43MĐ1-000.01', ['43-MĐ1', '000.01']],
    ['43MD1-000.01', ['43-MD1', '000.01']],
  ])('splits %s', (plate, lines) => {
    expect(unitViews(evo([{ plate }]), context())[0]).toMatchObject({ plate, plateLines: lines });
  });

  it.each(['43T1 000.01', '43-T1 000.01', '43T1-0001', '43T-000.01', '43TTT1-000.01', 'NEW 1', ''])(
    'keeps "%s" whole',
    (plate) => {
      expect(unitViews(evo([{ plate }]), context())[0]).toMatchObject({ plate, plateLines: null });
    },
  );
});

describe('the words of a bike in every language', () => {
  /** Title, button and message, as [free, back on a day, without colour or year]. */
  const EXPECTED: Record<Exclude<Locale, 'en'>, [string, string, string][]> = {
    vi: [
      [
        'Đỏ, đời 2025',
        'Hỏi thuê Evo màu đỏ',
        'Xin chào! Tôi muốn thuê xe VinFast Evo màu đỏ, đời 2025, biển số 43T1-000.01.',
      ],
      [
        'Đỏ, đời 2025',
        'Hỏi thuê Evo màu đỏ từ ngày 3 tháng 1',
        'Xin chào! Tôi muốn thuê xe VinFast Evo màu đỏ, đời 2025, biển số 43T1-000.01, từ ngày 3 tháng 1.',
      ],
      [
        'VinFast Evo',
        'Hỏi thuê Evo',
        'Xin chào! Tôi muốn thuê xe VinFast Evo, biển số 43T1-000.01.',
      ],
    ],
    fr: [
      [
        'Rouge, 2025',
        'Se renseigner sur cette Evo rouge',
        'Bonjour\u00a0! Je voudrais louer cette moto\u00a0: VinFast Evo rouge, 2025, immatriculée 43T1-000.01.',
      ],
      [
        'Rouge, 2025',
        'Se renseigner sur cette Evo rouge à partir du 3 janvier',
        'Bonjour\u00a0! Je voudrais louer cette moto à partir du 3 janvier\u00a0: VinFast Evo rouge, 2025, immatriculée 43T1-000.01.',
      ],
      [
        'VinFast Evo',
        'Se renseigner sur cette Evo',
        'Bonjour\u00a0! Je voudrais louer cette moto\u00a0: VinFast Evo, immatriculée 43T1-000.01.',
      ],
    ],
    ko: [
      [
        '빨간색, 2025년식',
        '빨간색 Evo 대여 문의하기',
        '안녕하세요! 빨간색 VinFast Evo (2025년식, 번호판 43T1-000.01) 대여를 원합니다.',
      ],
      [
        '빨간색, 2025년식',
        '1월 3일부터 빨간색 Evo 대여 문의하기',
        '안녕하세요! 1월 3일부터 빨간색 VinFast Evo (2025년식, 번호판 43T1-000.01) 대여를 원합니다.',
      ],
      [
        'VinFast Evo',
        'Evo 대여 문의하기',
        '안녕하세요! VinFast Evo (번호판 43T1-000.01) 대여를 원합니다.',
      ],
    ],
    ja: [
      [
        '赤、2025年式',
        '赤のEvoのレンタルを問い合わせる',
        'こんにちは！赤のVinFast Evo（2025年式、ナンバー 43T1-000.01）をレンタルしたいです。',
      ],
      [
        '赤、2025年式',
        '1月3日から赤のEvoを借りられるか問い合わせる',
        'こんにちは！1月3日から赤のVinFast Evo（2025年式、ナンバー 43T1-000.01）をレンタルしたいです。',
      ],
      [
        'VinFast Evo',
        'Evoのレンタルを問い合わせる',
        'こんにちは！VinFast Evo（ナンバー 43T1-000.01）をレンタルしたいです。',
      ],
    ],
    zh: [
      [
        '红色，2025 年款',
        '咨询租用红色 Evo',
        '您好！我想租这辆车：红色 VinFast Evo，2025 年款，车牌 43T1-000.01。',
      ],
      [
        '红色，2025 年款',
        '咨询1月3日起租用红色 Evo',
        '您好！我想从1月3日起租这辆车：红色 VinFast Evo，2025 年款，车牌 43T1-000.01。',
      ],
      ['VinFast Evo', '咨询租用 Evo', '您好！我想租这辆车：VinFast Evo，车牌 43T1-000.01。'],
    ],
  };

  it.each(Object.entries(EXPECTED))('are whole sentences in %s', (locale, expected) => {
    const views = [
      { color: 'RED' as const },
      { color: 'RED' as const, availability: JANUARY_3 },
      { color: null, modelYear: null },
    ].map((unit) => viewOf(unit, locale as Locale));
    expect(views.map(({ title, ask, message }) => [title, ask, message])).toEqual(expected);
  });

  it.each(locales)('leave nothing out of place in %s, whatever is known of the bike', (locale) => {
    const states = [FREE, TODAY, JANUARY_3, OVERDUE, FIXING];
    const known = [2025, null].flatMap((modelYear) =>
      [...BIKE_COLORS, null].map((color) => ({ color, modelYear })),
    );
    for (const availability of states) {
      for (const { color, modelYear } of known) {
        for (const twin of [OTHER, { color, modelYear }, { color, modelYear: 2019 }]) {
          for (const view of unitViews(
            evo([{ color, modelYear, availability }, twin]),
            context(locale),
          )) {
            for (const text of [view.title, view.status, view.ask, view.message]) {
              expect(text).toBe(text.trim());
              expect(text).not.toMatch(/ {2}|none|null|undefined|[{}]/);
              // No comma before nothing, before a full stop or another comma, or at an end.
              expect(text).not.toMatch(
                /[,，、]\s*([,，、.。)）?？]|$)|^[,，、]| [,，、]|\(\s*\)|（）/,
              );
            }
            expect(view.message).toContain(view.plate);
            expect(view.message).toContain('VinFast Evo');
          }
        }
      }
    }
  });
});
