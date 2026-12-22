import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { articleFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { SiteArticlePage } from './site-article-page';

vi.mock('~/i18n/navigation', async () =>
  (await import('~/testing/navigation-mock')).navigationMock('/about'),
);

const about = (overrides = {}) =>
  articleFixture({ kind: 'PAGE', page: 'ABOUT', slug: '', title: 'About us', ...overrides });

describe('SiteArticlePage', () => {
  it('has the title as the one H1, then the note, the body and the children in that order', () => {
    renderWithIntl(
      <SiteArticlePage article={about()} photos={{}} locale="en" note={<p>The note</p>}>
        <p>After the body</p>
      </SiteArticlePage>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'About us' })).toBeInTheDocument();
    const order = ['About us', 'The note', 'Hi', 'After the body'].map((label) =>
      screen.getByText(label),
    );
    for (const [index, element] of order.slice(1).entries()) {
      const before = order[index] as HTMLElement;
      expect(
        before.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the preview banner for a draft, leaving to the page itself', () => {
    renderWithIntl(<SiteArticlePage article={about({ preview: true })} photos={{}} locale="vi" />, {
      locale: 'vi',
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/api/preview/exit?path=%2Fvi%2Fabout',
    );
  });

  it('shows what it is given in place of the body', () => {
    renderWithIntl(
      <SiteArticlePage article={about()} photos={{}} locale="en" body={<p>Own body</p>} />,
    );
    expect(screen.getByText('Own body')).toBeInTheDocument();
    expect(screen.queryByText('Hi')).not.toBeInTheDocument();
  });
});
