import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CONSENT_REOPEN_EVENT } from '~/lib/measurement/consent';
import { renderWithIntl } from '~/testing/render';
import { CookieSettingsButton } from './cookie-settings-button';

describe('CookieSettingsButton', () => {
  it('asks the banner to open again', async () => {
    const onReopen = vi.fn();
    window.addEventListener(CONSENT_REOPEN_EVENT, onReopen);
    const { user } = renderWithIntl(<CookieSettingsButton />);
    await user.click(screen.getByRole('button', { name: 'Cookie settings' }));
    expect(onReopen).toHaveBeenCalledTimes(1);
    window.removeEventListener(CONSENT_REOPEN_EVENT, onReopen);
  });
});
