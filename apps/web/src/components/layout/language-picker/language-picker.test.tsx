import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { languageTargets } from '~/lib/i18n/language-targets';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { LanguagePicker } from './language-picker';
import { LanguageTargetsProvider } from './language-targets';

let pathname = '/xe/honda-lead';
let search = '';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));

vi.mock('~/i18n/navigation', () => ({
  usePathname: () => pathname,
  getPathname: ({ locale, href }: { locale: string; href: string }) => `/${locale}${href}`,
}));

describe('LanguagePicker', () => {
  it('lists the six languages as plain links to the same page, each in its own language', () => {
    renderWithIntl(<LanguagePicker placement="header" />, { locale: 'en' });
    const list = screen.getByRole('list');
    const links = within(list).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/en/xe/honda-lead',
      '/ko/xe/honda-lead',
      '/fr/xe/honda-lead',
      '/zh/xe/honda-lead',
      '/ja/xe/honda-lead',
      '/vi/xe/honda-lead',
    ]);
    const chinese = within(list).getByRole('link', { name: '简体中文' });
    expect(chinese).toHaveAttribute('hreflang', 'zh-Hans');
    expect(chinese).toHaveAttribute('lang', 'zh-Hans');
    expect(within(list).getByRole('link', { name: 'English' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('keeps the bike a model’s page is opened at, and nothing else of the query', () => {
    search = 'gclid=abc&bike=43T1-000.02';
    renderWithIntl(<LanguagePicker placement="header" />, { locale: 'en' });
    search = '';
    expect(screen.getByRole('link', { name: 'Français' })).toHaveAttribute(
      'href',
      '/fr/xe/honda-lead?bike=43T1-000.02',
    );
  });

  it('closes the language menu on Esc, focus back on its button, and on a click outside', async () => {
    const { user, container } = renderWithIntl(
      <>
        <LanguagePicker placement="header" />
        <p>Elsewhere</p>
      </>,
      { locale: 'en' },
    );
    const menu = container.querySelector('details');
    const button = screen.getByText('EN · Language', { selector: 'summary span' });
    await user.click(button);
    expect(menu).toHaveAttribute('open');
    await user.keyboard('{Escape}');
    expect(menu).not.toHaveAttribute('open');
    expect(container.querySelector('summary')).toHaveFocus();

    await user.click(button);
    expect(menu).toHaveAttribute('open');
    fireEvent.pointerDown(screen.getByText('Elsewhere'));
    expect(menu).not.toHaveAttribute('open');
  });

  it('closes when the focus leaves it and when one of its links is chosen', async () => {
    const { user, container } = renderWithIntl(
      <>
        <LanguagePicker placement="header" pages={<a href="#bikes">Bikes</a>} />
        <button type="button">After</button>
      </>,
      { locale: 'en' },
    );
    const menu = container.querySelector('details');
    const button = screen.getByText('EN · Language', { selector: 'summary span' });
    await user.click(button);
    expect(menu).toHaveAttribute('open');
    act(() => screen.getByRole('button', { name: 'After' }).focus());
    expect(menu).not.toHaveAttribute('open');

    await user.click(button);
    await user.click(screen.getByRole('link', { name: 'Bikes' }));
    expect(menu).not.toHaveAttribute('open');
  });

  it('holds the light or dark switch', () => {
    renderWithIntl(<LanguagePicker placement="footer" />, { locale: 'en' });
    expect(
      screen.getByRole('button', { name: 'Switch to dark mode', hidden: true }),
    ).toBeInTheDocument();
  });

  describe('on a guide', () => {
    const ENTRIES = [
      articleEntryFixture({ slug: 'riding', alternates: { en: 'riding', vi: 'chay-xe' } }),
      articleEntryFixture({
        locale: 'vi',
        slug: 'chay-xe',
        alternates: { en: 'riding', vi: 'chay-xe' },
      }),
      articleEntryFixture({
        id: 'art2',
        locale: 'vi',
        slug: 'chi-vi',
        alternates: { vi: 'chi-vi' },
      }),
    ];
    const hrefs = () =>
      within(screen.getByRole('list'))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'));
    const renderOn = (path: string, locale: 'en' | 'vi') => {
      pathname = path;
      renderWithIntl(
        <LanguageTargetsProvider targets={languageTargets(ENTRIES, locale)}>
          <LanguagePicker placement="header" />
        </LanguageTargetsProvider>,
        { locale },
      );
    };

    it("links each language to the guide's own slug there", () => {
      renderOn('/guides/riding', 'en');
      expect(hrefs()).toEqual([
        '/en/guides/riding',
        '/ko/',
        '/fr/',
        '/zh/',
        '/ja/',
        '/vi/guides/chay-xe',
      ]);
    });

    it('sends a language that lacks the guide to its guide list, or else to its home page', () => {
      renderOn('/guides/chi-vi', 'vi');
      expect(hrefs()).toEqual(['/en/guides', '/ko/', '/fr/', '/zh/', '/ja/', '/vi/guides/chi-vi']);
    });

    it('does the same from the guide list', () => {
      renderOn('/guides', 'en');
      expect(hrefs()).toEqual(['/en/guides', '/ko/', '/fr/', '/zh/', '/ja/', '/vi/guides']);
    });

    it('links a site page only in the languages it is published in, and privacy in all', () => {
      const aboutVi = articleEntryFixture({
        kind: 'PAGE',
        page: 'ABOUT',
        locale: 'vi',
        slug: '',
        alternates: {},
      });
      pathname = '/about';
      renderWithIntl(
        <LanguageTargetsProvider targets={languageTargets([aboutVi], 'vi')}>
          <LanguagePicker placement="header" />
        </LanguageTargetsProvider>,
        { locale: 'vi' },
      );
      expect(hrefs()).toEqual(['/en/', '/ko/', '/fr/', '/zh/', '/ja/', '/vi/about']);
    });

    it('leaves every other page at the same path', () => {
      renderOn('/bikes/honda-lead', 'en');
      expect(hrefs()).toEqual([
        '/en/bikes/honda-lead',
        '/ko/bikes/honda-lead',
        '/fr/bikes/honda-lead',
        '/zh/bikes/honda-lead',
        '/ja/bikes/honda-lead',
        '/vi/bikes/honda-lead',
      ]);
    });
  });
});
