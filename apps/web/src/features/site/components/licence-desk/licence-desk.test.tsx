import { join } from 'node:path';
import type { LicenseClass } from '@motorent/contracts/fleet';
import type { PublicBikeModel } from '@motorent/contracts/public-site';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { localeSettings, locales, type Locale } from '~/config/i18n';
import { blocks, readCss, rulesOf, without } from '~/testing/css-blocks';
import { bikeModelFixture } from '~/testing/msw/public-api';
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
    expect(within(section).getByText(IDP)).toBeInTheDocument();
    expect(within(section).getByText(CARRY)).toBeInTheDocument();
  });

  it('names the models that need A1, joined as the language joins a list', () => {
    const { unmount } = show([LEAD, EVO, SIRIUS]);
    expect(
      screen.getByText('Honda Lead and Yamaha Sirius need a class A1 motorbike licence.'),
    ).toBeInTheDocument();
    unmount();

    const alone = show([LEAD]);
    expect(screen.getByText('Honda Lead needs a class A1 motorbike licence.')).toBeInTheDocument();
    alone.unmount();

    for (const locale of locales) {
      const names = new Intl.ListFormat(localeSettings[locale].languageTag, {
        type: 'conjunction',
      }).format([LEAD.name, SIRIUS.name]);
      const view = show([LEAD, SIRIUS], locale);
      expect(view.container, locale).toHaveTextContent(names);
      view.unmount();
    }
  });

  it('A1 and A each get their sentence', () => {
    show([REBEL, LEAD]);
    const sentences = screen.getAllByText(/motorbike licence\.$/).map((p) => p.textContent);
    expect(sentences).toEqual([
      'Honda Lead needs a class A1 motorbike licence.',
      'Honda Rebel needs a class A motorbike licence.',
    ]);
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
    expect(screen.getAllByText(/needs a class A1? motorbike licence\.$/)).toHaveLength(2);
  });

  it("the Vietnamese captions' word pairs never part at a line's end", () => {
    const { container } = show([LEAD], 'vi');
    const captions = [...container.querySelectorAll('figcaption')].map((one) => one.textContent);
    expect(captions).toEqual([
      'IDP\u00a0·\u00a0Công\u00a0ước 1968 kèm bằng\u00a0lái A1 của\u00a0bạn',
      'IDP\u00a0·\u00a0Công\u00a0ước 1949 không\u00a0có giá\u00a0trị ở\u00a0đây',
    ]);
  });

  it("a caption's line never ends at the dot after IDP", () => {
    for (const locale of locales) {
      const { ok, no } = MESSAGES[locale].story.licence.captions;
      for (const { permit } of [ok, no]) expect(permit, locale).toMatch(/^IDP\u00a0·\u00a0\S/);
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
    expect([...(refused?.querySelectorAll('text') ?? [])].map((line) => line.textContent)).toEqual([
      'NOT ACCEPTED',
      'IN VIETNAM',
    ]);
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
        'CONVENTION ON ROAD TRAFFIC OF 8 NOVEMBER 1968INTERNATIONAL DRIVING PERMITPERMIS DE CONDUIRE INTERNATIONAL1968',
        'CONVENTION ON ROAD TRAFFIC OF 19 SEPTEMBER 1949INTERNATIONAL DRIVING PERMITPERMIS DE CONDUIRE INTERNATIONAL1949',
      ]);
      for (const booklet of booklets) {
        expect(booklet).toHaveAttribute('aria-hidden', 'true');
        expect(booklet.querySelector('use')).toHaveAttribute('href', `${SPRITE}#idp-emblem`);
      }
      unmount();
    }
  });

  it("a stamp's longer words are set smaller, inside its frame", () => {
    const sizeOf = (stamp: number, line: number) =>
      Number(
        screen
          .getAllByRole('img')
          [stamp]?.querySelectorAll('text')
          [line]?.getAttribute('font-size'),
      );
    const { unmount } = show([LEAD]);
    const english = sizeOf(1, 0);
    unmount();
    show([LEAD], 'vi');
    expect(screen.getAllByRole('img')[1]).toHaveTextContent('KHÔNG CHẤP NHẬN');
    expect(sizeOf(1, 0)).toBeLessThan(english);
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

  it('balances the lines of a caption', () => {
    expect(rulesOf(still, '.permit')).toMatch(/text-wrap:\s*balance;/);
    expect(rulesOf(still, '.note')).toMatch(/text-wrap:\s*balance;/);
  });

  it.each([
    ['on a phone', ''],
    ['from 64rem', '-wide'],
  ])("%s the red stamp leaves the 1949 booklet's year free", (_layout, wide) => {
    const tokens = readCss(join(import.meta.dirname, '../home-story/story-tokens.module.css'));
    /** The first number after `start`, the beginning of a token's declaration. */
    const numberAfter = (start: string) =>
      Number(new RegExp(`--story-${start}[^;\\d-]*(-?[\\d.]+)`).exec(tokens)?.[1]);
    // In board pixels, from the booklet's top: the year's line, and the stamp's lower edge at its
    // middle, which stands over the year (its box is 280 × 94, turned about its centre).
    const em = numberAfter(`text-permit-1949${wide}:`);
    const yearLines =
      numberAfter('place-booklet-year: auto 0 ') + numberAfter('leading-booklet-title:');
    const yearTop =
      (numberAfter('size-booklet-block:') - yearLines * numberAfter('text-booklet-year:')) * em;
    const stampTop =
      numberAfter(`place-stamp-no${wide}:`) - numberAfter(`place-permit-1949${wide}:`);
    const half = (numberAfter(`size-stamp-no${wide}:`) * 94) / 280 / 2;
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
