import { join } from 'node:path';
import type { LicenseClass } from '@motorent/contracts/fleet';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { localeSettings, locales, type Locale } from '~/config/i18n';
import { blockAt, blocks, readCss, rulesOf, without } from '~/testing/css-blocks';
import { bikeModelFixture } from '~/testing/msw/public-api';
import { heavyCapitalsEm } from '~/lib/format/text-fit';
import { MESSAGES, renderWithIntl } from '~/testing/render';
import { LicenceDesk } from './licence-desk';
import { useLicenceDesk } from './use-licence-desk';

const SPRITE = '/story-objects.svg?v=0123abcd';

/** The frame as the home story builds it: words on the server, the view on the client. */
function Frame({ models, locale }: { models: readonly PublicBikeModel[]; locale: Locale }) {
  return <LicenceDesk {...useLicenceDesk(models, locale)} spriteUrl={SPRITE} />;
}

const show = (models: readonly PublicBikeModel[], locale: Locale = 'en') =>
  renderWithIntl(<Frame models={models} locale={locale} />, { locale });

const model = (name: string, licenseClass: LicenseClass) =>
  bikeModelFixture({ slug: name, name, licenseClass });

const EVO = model('VinFast Evo', 'NONE');
const LEAD = model('Honda Lead', 'A1');
const SIRIUS = model('Yamaha Sirius', 'A1');
const REBEL = model('Honda Rebel', 'A');

const IDP =
  'Visitors need an International Driving Permit under the 1968 Convention, carried with their own licence.';
/** The one paragraph under the title: what the bikes need, then the visitor's permit. */
const lead = (sentence = '') => [sentence, IDP].filter(Boolean).join(' ');
const CARRY = 'Carry both on every ride, with the bike papers we give you.';

/** Every way to say that a licence is not needed, by language. */
const NOT_NEEDED: Record<Locale, RegExp> = {
  en: /no (motorbike |driving )?licen[cs]e|not (need|requir|necessary)|n[’']t need|without a|exempt|licen[cs]e[- ]free/i,
  vi: /không (cần|yêu cầu|bắt buộc|phải có)|khỏi cần|chẳng cần|miễn bằng|không bằng/i,
  ko: /필요(가|는)? ?없|필요하지 않|필요치 않|없이|없어도|무면허|면제/,
  zh: /不需|无需|不用|不必|无须|免驾|没有驾/,
  ja: /不要|必要(は|が)?(ありません|ない|なし)|なしで|なくても|いりません|無免許|免除/,
  fr: /sans permis|pas (besoin|nécessaire|requis|obligatoire)|inutile|dispens|aucun permis/i,
};

/** What no language may say: each pattern above must catch its own. */
const FORBIDDEN: Record<Locale, string> = {
  en: 'You don’t need a licence for the VinFast Evo.',
  vi: 'VinFast Evo không cần bằng lái.',
  ko: 'VinFast Evo는 면허가 필요 없어요.',
  zh: 'VinFast Evo 无需驾照。',
  ja: 'VinFast Evoは免許不要です。',
  fr: 'Le VinFast Evo se conduit sans permis.',
};

/** A licence class named anywhere in a text, whatever comes after it. */
const CLASS_NAME = /\bA1?\b/;

/**
 * An element's texts, node by node: joined, "DRIVING LICENCE" and a class after it would touch,
 * and CLASS_NAME would miss the class.
 */
function textNodes(root: Node): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: string[] = [];
  while (walker.nextNode()) found.push(walker.currentNode.textContent ?? '');
  return found;
}
const classesNamed = (root: Node) => textNodes(root).filter((text) => CLASS_NAME.test(text));

/** Every text of a message tree. */
const texts = (tree: object): string[] =>
  Object.values(tree).flatMap((value: unknown) =>
    typeof value === 'string' ? [value] : texts(value as object),
  );

describe('LicenceDesk', () => {
  it('is a section named by its title', () => {
    show([LEAD]);
    const section = screen.getByRole('region', { name: 'Bring the right licence.' });
    expect(within(section).getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(
      within(section).getByText(lead('Honda Lead needs a class A1 motorbike licence.')),
    ).toBeInTheDocument();
    expect(within(section).getByText(CARRY)).toBeInTheDocument();
  });

  it('counts the bikes when every one on the list needs the same class', () => {
    const third = model('VinFast Feliz', 'A1');
    const three = show([LEAD, SIRIUS, third]);
    expect(
      screen.getByText(lead('All three bikes need an A1 motorbike licence.')),
    ).toBeInTheDocument();
    three.unmount();

    const two = show([LEAD, SIRIUS]);
    expect(screen.getByText(lead('Both bikes need an A1 motorbike licence.'))).toBeInTheDocument();
    two.unmount();

    const many = show(
      Array.from({ length: 7 }, (_, index) => model(`Bike ${index + 1}`, 'A')),
      'vi',
    );
    expect(many.container).toHaveTextContent('Cả 7 xe đều cần bằng lái xe máy hạng A.');
    many.unmount();

    // In no language does it name the bikes, or leave a placeholder.
    for (const locale of locales) {
      const view = show([LEAD, SIRIUS, third], locale);
      expect(view.container, locale).not.toHaveTextContent(LEAD.name);
      expect(view.container, locale).not.toHaveTextContent(/[{}]/);
      expect(view.container, locale).toHaveTextContent('A1');
      view.unmount();
    }
  });

  it('names the models that need A1, joined as the language joins a list', () => {
    const { unmount } = show([LEAD, EVO, SIRIUS]);
    expect(
      screen.getByText(lead('Honda Lead and Yamaha Sirius need a class A1 motorbike licence.')),
    ).toBeInTheDocument();
    unmount();

    const alone = show([LEAD]);
    expect(
      screen.getByText(lead('Honda Lead needs a class A1 motorbike licence.')),
    ).toBeInTheDocument();
    alone.unmount();

    for (const locale of locales) {
      const names = new Intl.ListFormat(localeSettings[locale].languageTag, {
        type: 'conjunction',
      }).format([LEAD.name, SIRIUS.name]);
      const view = show([LEAD, EVO, SIRIUS], locale);
      expect(view.container, locale).toHaveTextContent(names);
      view.unmount();
    }
  });

  it('A1 and A each get their sentence', () => {
    show([REBEL, LEAD]);
    expect(
      screen.getByText(
        lead(
          'Honda Lead needs a class A1 motorbike licence. Honda Rebel needs a class A motorbike licence.',
        ),
      ),
    ).toBeInTheDocument();
  });

  it('never names a model of class NONE', () => {
    for (const locale of locales) {
      const { container, unmount } = show([EVO, LEAD], locale);
      expect(container.innerHTML, locale).not.toContain(EVO.name);
      expect(container, locale).toHaveTextContent(LEAD.name);
      unmount();
    }
  });

  it('every model NONE: no class sentence, the IDP sentences stay', () => {
    const one = show([LEAD]);
    // The card's own class is among them, right after its title's text.
    expect(classesNamed(one.container)).toContain('A1');
    one.unmount();
    for (const locale of locales) {
      const { container, unmount } = show([EVO], locale);
      expect(classesNamed(container), locale).toEqual([]);
      unmount();
    }
    const { container } = show([EVO]);
    expect(container).not.toHaveTextContent(/motorbike licence/);
    expect(screen.getByText(IDP)).toBeInTheDocument();
    expect(screen.getByText(CARRY)).toBeInTheDocument();
    expect(screen.getByText('with your own licence')).toBeInTheDocument();
  });

  it.each(locales)('never says a licence is not needed (%s)', (locale) => {
    expect(FORBIDDEN[locale]).toMatch(NOT_NEEDED[locale]);
    for (const text of texts(MESSAGES[locale].story.licence)) {
      expect(text).not.toMatch(NOT_NEEDED[locale]);
    }
    const { container } = show([EVO], locale);
    expect(container.textContent).not.toBe('');
    expect(container.textContent).not.toMatch(NOT_NEEDED[locale]);
    for (const image of screen.getAllByRole('img')) {
      expect(image.getAttribute('aria-label')).not.toMatch(NOT_NEEDED[locale]);
    }
  });

  it('circles the class on the card when the models need only one, no circle without a class', () => {
    const loop = `use[href="${SPRITE}#marker-loop"]`;
    const { container, unmount } = show([LEAD, SIRIUS, EVO]);
    const card = container.querySelector('[data-licence-card]');
    expect(card).toHaveAttribute('aria-hidden', 'true');
    expect(card).toHaveTextContent('DRIVING LICENCE');
    expect(card?.querySelector('[data-licence-class]')).toHaveTextContent(/^A1$/);
    expect(card?.querySelector(loop)).toBeInTheDocument();
    expect(screen.getByText('with your own A1 licence')).toBeInTheDocument();
    unmount();

    const big = show([REBEL]);
    expect(big.container.querySelector('[data-licence-class]')).toHaveTextContent(/^A$/);
    expect(screen.getByText('with your own A licence')).toBeInTheDocument();
    big.unmount();

    const none = show([EVO]).container;
    expect(none.querySelector('[data-licence-card]')).toBeInTheDocument();
    expect(none.querySelector('[data-licence-class]')).toBeNull();
    expect(none.querySelector(loop)).toBeNull();
  });

  it('names no class on the card or in the caption when the models need both', () => {
    const { container } = show([REBEL, LEAD, EVO]);
    expect(container.querySelector('[data-licence-card]')).toBeInTheDocument();
    expect(container.querySelector('[data-licence-class]')).toBeNull();
    expect(container.querySelector(`use[href="${SPRITE}#marker-loop"]`)).toBeNull();
    expect(screen.getByText('with your own licence')).toBeInTheDocument();
    // The two sentences still say which model needs which.
    expect(container.textContent.match(/needs a class A1? motorbike licence\./g)).toHaveLength(2);
  });

  it("the Vietnamese captions' word pairs never part at a line's end", () => {
    const { container } = show([LEAD], 'vi');
    const captions = [...container.querySelectorAll('figcaption')].map((one) =>
      [...one.querySelectorAll('span')].map((part) => part.textContent),
    );
    expect(captions).toEqual([
      [
        'IDP\u00a0·\u00a0Công\u00a0ước 1968',
        'IDP\u00a0·\u00a01968',
        'kèm bằng\u00a0lái A1 của\u00a0bạn',
      ],
      [
        'IDP\u00a0·\u00a0Công\u00a0ước 1949',
        'IDP\u00a0·\u00a01949',
        'không\u00a0có giá\u00a0trị ở\u00a0đây',
      ],
    ]);
  });

  it("a caption's line never ends at the dot after IDP", () => {
    for (const locale of locales) {
      const { ok, no } = MESSAGES[locale].story.licence.captions;
      for (const { permit, short } of [ok, no]) {
        expect(permit, locale).toMatch(/^IDP\u00a0·\u00a0\S/);
        expect(short, locale).toMatch(/^IDP\u00a0·\u00a0\d{4}$/);
      }
    }
  });

  it('the stamps say accepted and not accepted to screen readers', () => {
    show([LEAD]);
    const [accepted, refused] = screen.getAllByRole('img');
    expect(accepted).toHaveAccessibleName('The 1968 permit is accepted in Vietnam');
    expect(accepted?.querySelector('textPath')).toHaveTextContent(
      'ACCEPTED IN VIETNAM ★ ACCEPTED IN VIETNAM ★',
    );
    expect(accepted).toHaveTextContent('1968CONVENTION');
    expect(refused).toHaveAccessibleName('The 1949 permit is not accepted in Vietnam');
    // Drawn for the wide board and, narrower, for a phone; the stamp's name is said once.
    for (const width of [280, 150]) {
      const drawing = refused?.querySelector(`[data-box-stamp="${width}"]`);
      expect(drawing).toHaveAttribute('aria-hidden', 'true');
      expect([...(drawing?.querySelectorAll('text') ?? [])].map((one) => one.textContent)).toEqual([
        'NOT ACCEPTED',
        'IN VIETNAM',
      ]);
    }
    // Each stamp stands with the permit it is about.
    const [first, second] = screen.getAllByRole('figure');
    expect(first).toContainElement(accepted ?? null);
    expect(first).toHaveTextContent('IDP · 1968 Convention');
    expect(second).toContainElement(refused ?? null);
    expect(second).toHaveTextContent('IDP · 1949 Convention');
    expect(second).toHaveTextContent('not valid here');
  });

  it("the booklets carry the real permits' words in every language, for the eye only", () => {
    for (const locale of locales) {
      const { container, unmount } = show([LEAD], locale);
      const booklets = [...container.querySelectorAll('[data-booklet]')];
      expect(booklets.map((booklet) => booklet.textContent)).toEqual([
        'CONVENTION ON ROAD TRAFFIC\u00a0OF 8 NOVEMBER 1968INTERNATIONAL DRIVING PERMITPERMIS DE CONDUIRE INTERNATIONAL1968',
        'CONVENTION ON ROAD TRAFFIC\u00a0OF 19 SEPTEMBER 1949INTERNATIONAL DRIVING PERMITPERMIS DE CONDUIRE INTERNATIONAL1949',
      ]);
      for (const booklet of booklets) {
        expect(booklet).toHaveAttribute('aria-hidden', 'true');
        expect(booklet.querySelector('use')).toHaveAttribute('href', `${SPRITE}#idp-emblem`);
      }
      unmount();
    }
  });

  /** The red stamp's lines in one of its drawings: each one's size, and its width with its spacing. */
  const boxLines = (width: number) =>
    [...document.querySelectorAll(`[data-box-stamp="${width}"] text`)].map((line) => {
      const text = line.textContent;
      const size = Number(line.getAttribute('font-size'));
      const spacing = Number(line.getAttribute('letter-spacing'));
      return { size, width: heavyCapitalsEm(text) * size + spacing * ([...text].length - 1) };
    });

  it.each([
    // The room between the inner frame's lines, five units from each.
    { drawing: 150, room: 118 },
    { drawing: 280, room: 248 },
  ])(
    "the red stamp's words stay inside its $drawing-unit drawing in every language",
    ({ drawing, room }) => {
      for (const locale of locales) {
        const { unmount } = show([LEAD], locale);
        const lines = boxLines(drawing);
        expect(lines, locale).toHaveLength(2);
        for (const { size, width } of lines) {
          expect(size, locale).toBeGreaterThan(0);
          expect(width, locale).toBeLessThanOrEqual(room);
        }
        unmount();
      }
    },
  );

  it('the English red stamp has the sizes of the board, on a phone and on a wide screen', () => {
    show([LEAD]);
    expect(boxLines(150).map(({ size }) => size)).toEqual([13, 11]);
    expect(boxLines(280).map(({ size }) => size)).toEqual([24, 16]);
  });

  it("each stamp's backing lies under its ink, in the drawing that comes down", () => {
    const { container } = show([LEAD]);
    const drawings = [...container.querySelectorAll('[role="img"] svg, svg[role="img"]')];
    expect(drawings).toHaveLength(3);
    for (const drawing of drawings) {
      const back = drawing.querySelector('[data-stamp-back]');
      expect(back?.parentElement).toBe(drawing);
      expect(back?.nextElementSibling?.tagName).toBe('g');
    }
    const ring = drawings[0]?.querySelector('[data-stamp-back]');
    expect(ring).toHaveAttribute('r', '96');
  });
});

describe('the licence desk styles', () => {
  const css = readCss(join(import.meta.dirname, 'licence-desk.module.css'));
  const MOTION = '@media (prefers-reduced-motion: no-preference)';
  const still = without(without(css, '@keyframes'), MOTION);
  const motion = blocks(css, MOTION).join('\n');

  it('the stamps start up only when armed, the red one later', () => {
    // Without motion (or before the script runs) both stamps are down.
    expect(still).not.toMatch(/animation|opacity:\s*0\b|data-reveal/);
    expect(rulesOf(motion, ".stampBox[data-reveal='armed'] .stamp")).toMatch(/opacity:\s*0;/);
    const seen = rulesOf(motion, ".stampBox[data-reveal='seen'] .stamp");
    expect(seen).toMatch(/animation:[^;]*var\(--story-duration-stamp\)[^;]*\bboth;/);
    expect(seen).not.toMatch(/delay/);
    expect(rulesOf(motion, ".refused[data-reveal='seen'] .stamp")).toMatch(
      /animation-delay:\s*var\(--story-delay-second-stamp\);/,
    );
  });

  it("shows one of each pair: a permit's name and the box stamp have a phone's shorter form", () => {
    const phone = without(still, '@media');
    const wide = blocks(still, '@media (min-width: 64rem)')
      .map((block) => blockAt(block, 0))
      .join('\n');
    const hidden = (rules: string) => /display:\s*none;/.test(rules);
    for (const [onPhone, onWide] of [
      ['.permitShort', '.permit'],
      ['.stampPhone', '.stampWide'],
    ] as const) {
      expect(hidden(rulesOf(phone, onWide)), onWide).toBe(true);
      expect(hidden(rulesOf(phone, onPhone)), onPhone).toBe(false);
      expect(hidden(rulesOf(wide, onPhone)), onPhone).toBe(true);
      expect(rulesOf(wide, onWide), onWide).toMatch(/display:\s*block;/);
    }
    // Nothing more specific shows the short name again on the wide board.
    expect(phone).not.toMatch(/\.captionNo \.permitShort/);
    // "Carry both on every ride…" stands on the wide board only.
    expect(hidden(rulesOf(phone, '.carry'))).toBe(true);
    expect(rulesOf(wide, '.carry')).toMatch(/display:\s*block;/);
  });

  it('balances the lines of a caption on the wide board', () => {
    const wide = blocks(still, '@media (min-width: 64rem)')
      .map((block) => blockAt(block, 0))
      .join('\n');
    expect(rulesOf(wide, '.permit')).toMatch(/text-wrap:\s*balance;/);
    expect(rulesOf(wide, '.note')).toMatch(/text-wrap:\s*balance;/);
  });

  it("from 64rem the red stamp leaves the 1949 booklet's year free", () => {
    const tokens = readCss(join(import.meta.dirname, '../home-story/story-tokens.module.css'));
    /** The first number after `start`, the beginning of a token's declaration. */
    const numberAfter = (start: string) =>
      Number(new RegExp(`--story-${start}[^;\\d-]*(-?[\\d.]+)`).exec(tokens)?.[1]);
    // The line of the site's font, in em: the booklet leaves its lines at `normal`.
    const NORMAL_LINE = 1.26;
    expect(rulesOf(css, '.booklet')).toMatch(/line-height:\s*normal;/);
    expect(rulesOf(css, '.year')).not.toMatch(/line-height/);
    // In board pixels, from the booklet's top: the year's line, and the stamp's lower edge at its
    // middle, which stands over the year (its box is 280 × 94, turned about its centre).
    const em = numberAfter('text-permit-1949-wide:');
    const yearLines = numberAfter('place-booklet-year: auto 0 ') + NORMAL_LINE;
    const yearTop =
      (numberAfter('size-booklet-block:') - yearLines * numberAfter('text-booklet-year:')) * em;
    const stampTop = numberAfter('place-stamp-no-wide:') - numberAfter('place-permit-1949-wide:');
    const half = (numberAfter('size-stamp-no-wide:') * 94) / 280 / 2;
    const turn = (numberAfter('angle-stamp-no:') * Math.PI) / 180;
    const stampEdge = stampTop + half + half / Math.cos(turn);
    expect(stampEdge).toBeLessThan(yearTop);
  });

  it('animates opacity and transform only', () => {
    const [frames = ''] = blocks(css, '@keyframes');
    const animated = [...frames.matchAll(/([\w-]+)\s*:[^;{}]*;/g)].map(([, name]) => name);
    expect([...new Set(animated)].sort()).toEqual(['opacity', 'transform']);
  });
});
