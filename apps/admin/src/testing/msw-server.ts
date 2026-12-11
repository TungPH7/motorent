import { setupServer } from 'msw/node';

/** MSW server of the unit tests; each test adds the handlers it needs with `mswServer.use(...)`. */
export const mswServer = setupServer();
