import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { HomePlaceholder } from './home-placeholder';

describe('HomePlaceholder', () => {
  it('heads the page with one title in the page language', () => {
    renderWithIntl(<HomePlaceholder />, { locale: 'vi' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Cho thuê xe máy ở Đà Nẵng',
    );
  });
});
