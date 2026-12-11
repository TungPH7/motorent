import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 config, used by the Prisma CLI (migrate, generate).
// `import 'dotenv/config'` loads .env so process.env.DATABASE_URL is set (it never overrides a set variable).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
