import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { articleFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { GuidePage } from './guide-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/guides/riding-in-da-nang'),
);

describe('GuidePage', () => {
  it('has the title as the one H1, the update date, and the body', () => {
    renderWithIntl(<GuidePage article={articleFixture()} photos={{}} locale="en" />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Riding in Da Nang' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Hi')).toBeInTheDocument();
    const updated = screen.getByText(/^Updated /);
    expect(updated).toHaveTextContent('Updated December 10, 2026');
    expect(updated.tagName).toBe('TIME');
    expect(updated).toHaveAttribute('datetime', '2026-12-10T03:00:00.000Z');
  });

  it('writes the date in the language of the page, as the shop (Da Nang) sees the day', () => {
    renderWithIntl(
      <GuidePage
        article={articleFixture({ publishedAt: '2026-12-10T18:00:00.000Z' })}
        photos={{}}
        locale="vi"
      />,
      { locale: 'vi' },
    );
    expect(screen.getByText(/^Cập nhật /)).toHaveTextContent('Cập nhật 11 tháng 12, 2026');
  });
});
