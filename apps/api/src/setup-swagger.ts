import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * Swagger UI at `/docs` and the OpenAPI JSON at `/docs-json`, outside the `api` prefix.
 * Called after configureApp so the document shows the `/api/v1` paths. Not mounted in production.
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Motorent API')
    .setDescription('A3: api of the Motorent admin (A2) and public site (A1).')
    .setVersion('1.0')
    .addCookieAuth('mr_at')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, documentFactory);
}
