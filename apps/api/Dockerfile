# syntax=docker/dockerfile:1
# Build context: the repo root (see /.dockerignore).
FROM node:24.17.0-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH HUSKY=0
RUN corepack enable
WORKDIR /repo

# Every workspace manifest is copied so the frozen lockfile matches; only api and its deps get installed.
# The install layer depends on manifests and the lockfile only: a new migration must not reinstall (and
# re-ship) every dependency. --ignore-scripts skips our own postinstall (`prisma generate` needs the
# schema, copied later); `pnpm rebuild` then runs the dependency builds allowed in pnpm-workspace.yaml.
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/admin/package.json apps/admin/
COPY packages/contracts/package.json packages/contracts/
COPY packages/brand/package.json packages/brand/
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @motorent/api... && pnpm rebuild
COPY packages/contracts packages/contracts
COPY apps/api apps/api
RUN pnpm --filter @motorent/api db:generate \
  && pnpm --filter @motorent/contracts build \
  && pnpm --filter @motorent/api build

FROM base AS prod-deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY apps/admin/package.json apps/admin/
COPY packages/contracts/package.json packages/contracts/
COPY packages/brand/package.json packages/brand/
# --ignore-scripts: postinstall would run `prisma generate`, but the client is already compiled into dist.
RUN pnpm install --prod --frozen-lockfile --ignore-scripts --filter @motorent/api...

# One-off jobs: `prisma migrate deploy` (default) and `pnpm user:create-owner` (tsx is a dev dependency, present here).
FROM build AS migrate
WORKDIR /repo/apps/api
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

FROM node:24.17.0-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=prod-deps --chown=node:node /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=prod-deps --chown=node:node /repo/packages/contracts/node_modules ./packages/contracts/node_modules
COPY --from=build --chown=node:node /repo/packages/contracts/package.json ./packages/contracts/
COPY --from=build --chown=node:node /repo/packages/contracts/dist ./packages/contracts/dist
COPY --from=build --chown=node:node /repo/apps/api/dist ./apps/api/dist
COPY --chown=node:node apps/api/package.json ./apps/api/
WORKDIR /repo/apps/api
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
