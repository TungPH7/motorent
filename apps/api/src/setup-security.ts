import { INestApplication } from '@nestjs/common';
import helmet from 'helmet';

/**
 * HTTP security layer, shared by main.ts and the e2e tests (called from `configureApp`).
 * helmet sets HSTS, X-Content-Type-Options, X-Frame-Options… and hides X-Powered-By.
 * CSP stays off here: the api answers JSON only, and Swagger UI (`/docs`, non-production) uses inline scripts.
 * No CORS: the admin calls the api on its own origin through Caddy, and the web app calls it from its server.
 */
export function configureSecurity(app: INestApplication): void {
  app.use(helmet({ contentSecurityPolicy: false }));
}
