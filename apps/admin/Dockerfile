# syntax=docker/dockerfile:1
# Build context: the repo root (see /.dockerignore).
FROM node:24.17.0-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH HUSKY=0
RUN corepack enable
WORKDIR /repo

# Every workspace manifest is copied so the frozen lockfile matches; only admin and its deps get installed.
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/admin/package.json apps/admin/
COPY packages/contracts/package.json packages/contracts/
COPY packages/brand/package.json packages/brand/
COPY packages/living-photo/package.json packages/living-photo/
RUN pnpm install --frozen-lockfile --filter @motorent/admin...
COPY packages/contracts packages/contracts
COPY packages/brand packages/brand
COPY packages/living-photo packages/living-photo
COPY apps/admin apps/admin
RUN pnpm --filter @motorent/contracts build && pnpm --filter @motorent/admin build

# Same Caddy version as the one in front of it on the VPS.
FROM caddy:2.11.8-alpine AS runtime
COPY --from=build /repo/apps/admin/dist /srv
COPY apps/admin/Caddyfile /etc/caddy/Caddyfile
EXPOSE 8080
