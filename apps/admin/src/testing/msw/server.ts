import { setupServer } from 'msw/node';
import { defaultHandlers } from './handlers';

/** MSW server of the unit tests; a test overrides handlers with `mswServer.use(...)`. */
export const mswServer = setupServer(...defaultHandlers);
