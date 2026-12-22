import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { siteFixture } from '~/testing/msw/public-api';
import { renderWithIntl } from '~/testing/render';
import { ShopDetails } from './shop-details';

describe('ShopDetails', () => {
  it('shows the address, phone, email and hours, with no map link unless asked for', () => {
    renderWithIntl(<ShopDetails site={siteFixture()} locale="en" idPrefix="x" />);
    expect(screen.getByRole('heading', { name: 'Contact' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Opening hours' })).toBeInTheDocument();
    expect(screen.getByText('1 Bạch Đằng, Hải Châu, Đà Nẵng')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Map' })).not.toBeInTheDocument();
  });

  it('adds the map link with the text it is given', () => {
    renderWithIntl(
      <ShopDetails site={siteFixture()} locale="en" idPrefix="x" mapLinkLabel="Map" />,
    );
    expect(screen.getByRole('link', { name: 'Map' })).toHaveAttribute('target', '_blank');
  });

  it('shows nothing when the shop has set nothing', () => {
    const { container } = renderWithIntl(
      <ShopDetails
        site={siteFixture({ phone: '', address: '', email: '', openingHours: null })}
        locale="en"
        idPrefix="x"
        mapLinkLabel="Map"
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
