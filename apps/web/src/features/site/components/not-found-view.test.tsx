import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { NotFoundView } from './not-found-view';

vi.mock('~/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

describe('NotFoundView', () => {
  it('says the page is missing in the page language and links home', () => {
    renderWithIntl(<NotFoundView />, { locale: 'ja' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ページが見つかりません');
    expect(screen.getByRole('link', { name: 'ホームに戻る' })).toHaveAttribute('href', '/');
  });
});
