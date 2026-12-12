import { screen } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiUrl, problem } from '~/testing/msw/handlers';
import { mswServer } from '~/testing/msw/server';
import { renderWithProviders } from '~/testing/render-with-providers';
import { translateVi } from '~/testing/translate-vi';
import { UsersPage } from './users-page';

describe('UsersPage', () => {
  it('says why the list could not load', async () => {
    mswServer.use(http.get(apiUrl('/users'), () => problem(403, 'FORBIDDEN')));
    renderWithProviders(<UsersPage />, { route: '/users' });
    expect(await screen.findByText(translateVi('errors.FORBIDDEN'))).toBeInTheDocument();
    expect(screen.queryByText(translateVi('errors.UNKNOWN'))).toBeNull();
  });
});
