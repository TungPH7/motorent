import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 config (dùng bởi Prisma CLI: migrate/generate).
// `import 'dotenv/config'` nạp .env để process.env.DATABASE_URL có giá trị.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
