import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { LanguagePicker } from './language-picker';

vi.mock('~/i18n/navigation', () => ({
  usePathname: () => '/xe/honda-lead',
  getPathname: ({ locale, href }: { locale: string; href: string }) => `/${locale}${href}`,
}));

describe('LanguagePicker', () => {
  it('lists the six languages as plain links to the same page, each in its own language', () => {
    renderWithIntl(<LanguagePicker />, { locale: 'en' });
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

  it('closes the language menu on Esc, focus back on its button, and on a click outside', async () => {
    const { user, container } = renderWithIntl(
      <>
        <LanguagePicker />
        <p>Elsewhere</p>
      </>,
      { locale: 'en' },
    );
    const menu = container.querySelector('details');
    const button = screen.getByText('English', { selector: 'summary span' });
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
});
