import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { z } from 'zod';
import { createZodErrorMap } from '~/i18n/zod-error-map';
import { mswServer } from '~/testing/msw-server';
import { translateVi } from '~/testing/translate-vi';

// Same error messages as the app (main.tsx installs the same map).
z.config({ customError: createZodErrorMap(translateVi) });

beforeAll(() => mswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  mswServer.resetHandlers();
  localStorage.clear();
});
afterAll(() => mswServer.close());
