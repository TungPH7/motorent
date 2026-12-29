import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ROUTES } from '~/config/routes';
import { renderWithIntl } from '~/testing/render';
import { GuidePager } from './guide-pager';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides'),
);

const show = (page: number, pages: number) =>
  renderWithIntl(<GuidePager page={page} pages={pages} hrefOf={ROUTES.guidesPage} />);
const links = () =>
  within(screen.getByRole('navigation', { name: 'Pages' }))
    .getAllByRole('link')
    .map((link) => [
      link.getAttribute('aria-label') ?? link.textContent,
      link.getAttribute('href'),
    ]);

describe('GuidePager', () => {
  it('links every page by its address, and turns to the older guides', () => {
    show(1, 3);
    expect(links()).toEqual([
      ['Page 1', '/guides'],
      ['Page 2', '/guides/page/2'],
      ['Page 3', '/guides/page/3'],
      ['Older guides', '/guides/page/2'],
    ]);
    expect(screen.getByRole('link', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Page 2' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Older guides' })).toHaveAttribute('rel', 'next');
  });

  it('turns back to the newer guides on the last page', () => {
    show(3, 3);
    expect(screen.queryByRole('link', { name: 'Older guides' })).not.toBeInTheDocument();
    const newer = screen.getByRole('link', { name: 'Newer guides' });
    expect(newer).toHaveAttribute('href', '/guides/page/2');
    expect(newer).toHaveAttribute('rel', 'prev');
  });

  it('is not there with a single page', () => {
    const { container } = show(1, 1);
    expect(container).toBeEmptyDOMElement();
  });
});
