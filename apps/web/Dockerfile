# syntax=docker/dockerfile:1
# Build context: the repo root (see /.dockerignore).
FROM node:24.17.0-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH HUSKY=0 NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo

# Every workspace manifest is copied so the frozen lockfile matches; only web and its deps get installed.
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/admin/package.json apps/admin/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/brand/package.json packages/brand/
COPY packages/living-photo/package.json packages/living-photo/
RUN pnpm install --frozen-lockfile --filter @motorent/web...
COPY packages/contracts packages/contracts
COPY packages/brand packages/brand
COPY packages/living-photo packages/living-photo
COPY apps/web apps/web
RUN pnpm --filter @motorent/contracts build && pnpm --filter @motorent/web build

# The standalone server: no pnpm, no sources. Settings (API_URL, SITE_URL…) come at run time.
FROM node:24.17.0-bookworm-slim AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build /repo/apps/web/.next/standalone/ ./
COPY --from=build /repo/apps/web/.next/static/ ./apps/web/.next/static/
COPY --from=build /repo/apps/web/public/ ./apps/web/public/
RUN mkdir -p apps/web/.next/cache && chown node:node apps/web/.next/cache
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
