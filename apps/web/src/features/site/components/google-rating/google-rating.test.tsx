import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { GoogleRating } from './google-rating';

describe('GoogleRating', () => {
  it('shows the score, the hidden reading and the count', () => {
    renderWithIntl(
      <GoogleRating rating={{ stars: 4.8, reviewCount: 1 }} reviewUrl="" locale="en" />,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Rated on Google' })).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('4.8 out of 5')).toBeInTheDocument();
    expect(screen.getByText('1 review')).toBeInTheDocument();
  });

  it('writes the numbers the way the page language does', () => {
    renderWithIntl(
      <GoogleRating rating={{ stars: 4.8, reviewCount: 1200 }} reviewUrl="" locale="fr" />,
      { locale: 'fr' },
    );
    expect(screen.getByText('4,8')).toBeInTheDocument();
    const formatted = new Intl.NumberFormat('fr').format(1200);
    // The group separator is a no-break space, which the text matcher folds into a plain one.
    expect(screen.getByText(`${formatted} avis`.replace(/\s/g, ' '))).toBeInTheDocument();
  });

  it('fills the stars by the score and hides them from screen readers', () => {
    const { container } = renderWithIntl(
      <GoogleRating rating={{ stars: 4.8, reviewCount: 3 }} reviewUrl="" locale="en" />,
    );
    const stars = container.querySelector('[data-role="stars"]');
    expect(stars).toHaveAttribute('aria-hidden', 'true');
    expect(stars).toHaveStyle({ '--rating-fill': '96%' });
    expect(stars?.querySelectorAll('[data-role="stars-fill"] svg')).toHaveLength(5);
  });

  it('has no link without a review url', () => {
    renderWithIntl(<GoogleRating rating={{ stars: 5, reviewCount: 3 }} reviewUrl="" locale="en" />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('links to the reviews in a new tab', () => {
    renderWithIntl(
      <GoogleRating
        rating={{ stars: 5, reviewCount: 3 }}
        reviewUrl="https://g.page/r/example/review"
        locale="en"
      />,
    );
    const link = screen.getByRole('link', { name: 'Read the reviews on Google' });
    expect(link).toHaveAttribute('href', 'https://g.page/r/example/review');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
