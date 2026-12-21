import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IntlProvider } from '~/i18n/intl-provider';
import { translateVi } from '~/testing/translate-vi';
import { appRouteObjects } from './router';
import { RouteError } from './route-error';

function Crashing(): never {
  throw new Error('boom');
}

afterEach(() => vi.restoreAllMocks());

describe('RouteError', () => {
  it('says in Vietnamese that a screen crashed, instead of the router English page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const router = createMemoryRouter([
      { path: '*', element: <Crashing />, errorElement: <RouteError /> },
    ]);
    render(
      <IntlProvider>
        <RouterProvider router={router} />
      </IntlProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(translateVi('routeError.title'));
    expect(screen.queryByText(/Unexpected Application Error/)).toBeNull();
  });

  it('is what the app router shows', () => {
    expect(appRouteObjects[0]?.errorElement).toBeDefined();
  });
});
