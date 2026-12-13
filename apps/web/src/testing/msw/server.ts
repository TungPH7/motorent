import { setupServer } from 'msw/node';

/** The fake api for tests; each test adds its own handlers. */
export const server = setupServer();
