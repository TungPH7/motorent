import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { PreviewBanner } from './preview-banner';

describe('PreviewBanner', () => {
  it('says it is a draft and links to leave, back to this page', () => {
    renderWithIntl(<PreviewBanner path="/en/guides/riding-in-da-nang" />);
    expect(screen.getByRole('status')).toHaveTextContent('Draft preview');
    expect(screen.getByRole('link', { name: 'Exit preview' })).toHaveAttribute(
      'href',
      '/api/preview/exit?path=%2Fen%2Fguides%2Friding-in-da-nang',
    );
  });

  it('speaks the language of the page', () => {
    renderWithIntl(<PreviewBanner path="/vi/guides/x" />, { locale: 'vi' });
    expect(screen.getByRole('status')).toHaveTextContent('Bản nháp');
    expect(screen.getByRole('link', { name: 'Thoát' })).toBeInTheDocument();
  });
});
