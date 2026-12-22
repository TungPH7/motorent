import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { articleEntryFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { GuideListPage } from './guide-list-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides'),
);

describe('GuideListPage', () => {
  it('lists each guide with its title, description and link, in the order given', () => {
    renderWithIntl(
      <GuideListPage
        entries={[
          articleEntryFixture({ slug: 'newer', title: 'Newer guide', description: 'About new' }),
          articleEntryFixture({
            id: 'b',
            slug: 'older',
            title: 'Older guide',
            description: 'About old',
          }),
        ]}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Travel guides' })).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const first = within(items[0]!);
    expect(first.getByRole('link', { name: 'Newer guide' })).toHaveAttribute(
      'href',
      '/guides/newer',
    );
    expect(first.getByText('About new')).toBeInTheDocument();
    expect(within(items[1]!).getByRole('link', { name: 'Older guide' })).toHaveAttribute(
      'href',
      '/guides/older',
    );
  });
});
