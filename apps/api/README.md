# @motorent/api (A3)

API của Motorent: NestJS 11, Prisma 7, PostgreSQL 17. Thiết kế ở `docs/superpowers/specs/2026-12-11-motorent-design.md`.

## Chạy ở máy

```bash
docker compose up -d                       # ở root: Postgres trên cổng 5433
cp apps/api/.env.example apps/api/.env     # rồi đổi JWT_ACCESS_SECRET
pnpm install
pnpm --filter @motorent/contracts build
pnpm --filter @motorent/api exec prisma migrate dev
pnpm --filter @motorent/api start:dev      # http://localhost:3000
```

- Mọi route nằm dưới `/api/v1/...`. Health ở `/health` và `/health/ready`.
- Swagger ở `/docs`, chỉ bật khi không phải production.
- Lỗi trả về dạng RFC 9457 (`application/problem+json`) với `code` ổn định trong `@motorent/contracts/errors`.

## Kiểm tra

```bash
pnpm --filter @motorent/api lint
pnpm --filter @motorent/api typecheck
pnpm --filter @motorent/api test        # unit
pnpm --filter @motorent/api test:e2e    # cần Docker: Testcontainers tự dựng Postgres riêng
pnpm --filter @motorent/api build
```

## Database

- Sửa `prisma/schema.prisma`, rồi `pnpm --filter @motorent/api exec prisma migrate dev --name <tên>`.
- Client Prisma sinh vào `src/generated/prisma` (không commit), chạy lại bằng `pnpm --filter @motorent/api db:generate`.
