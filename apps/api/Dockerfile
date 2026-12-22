# Build context: the monorepo root (see compose.yaml).
#   docker build -f apps/api/Dockerfile .

FROM node:22-bookworm-slim AS base
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@11.28.13 --activate
WORKDIR /repo
# Workspace manifests only, so the dependency layers stay cached until they change.
# Every workspace package.json is needed for --frozen-lockfile to validate.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/client/package.json apps/client/package.json

FROM base AS build
RUN pnpm install --frozen-lockfile --filter bloodconnect-api
COPY apps/api apps/api
RUN DATABASE_URL=postgresql://build:build@localhost:5432/bloodconnect pnpm --filter bloodconnect-api prisma:generate \
    && pnpm --filter bloodconnect-api build

FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --prod --filter bloodconnect-api

FROM node:22-bookworm-slim AS runner
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
ENV PORT=4000

# Keep the workspace layout: apps/api/node_modules links into /repo/node_modules/.pnpm.
WORKDIR /repo
COPY --from=prod-deps --chown=node:node /repo/node_modules ./node_modules
COPY --from=prod-deps --chown=node:node /repo/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=node:node /repo/apps/api/package.json ./apps/api/package.json
COPY --from=build --chown=node:node /repo/apps/api/dist ./apps/api/dist
COPY --from=build --chown=node:node /repo/apps/api/prisma ./apps/api/prisma
COPY --from=build --chown=node:node /repo/apps/api/prisma7.config.ts ./apps/api/prisma7.config.ts

WORKDIR /repo/apps/api
USER node

EXPOSE 4000

# prisma is in apps/api/node_modules/.bin (isolated linker) or
# /repo/node_modules/.bin (nodeLinker: hoisted in pnpm-workspace.yaml).
CMD ["sh", "-c", "PATH=./node_modules/.bin:/repo/node_modules/.bin:$PATH; prisma migrate deploy && exec node dist/server.js"]
