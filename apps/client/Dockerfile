# Build context: the monorepo root (see compose.yaml).
#   docker build -f apps/client/Dockerfile .

FROM node:22-bookworm-slim AS dependencies
RUN corepack enable && corepack prepare pnpm@11.28.13 --activate
WORKDIR /repo
# Every workspace package.json is needed for --frozen-lockfile to validate.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/client/package.json apps/client/package.json
RUN pnpm install --frozen-lockfile --filter bloodconnect-client

FROM dependencies AS builder
ENV NEXT_TELEMETRY_DISABLED=1
ARG BLOODCONNECT_API_URL=http://api:4000
ENV BLOODCONNECT_API_URL=${BLOODCONNECT_API_URL}
COPY apps/client apps/client
RUN pnpm --filter bloodconnect-client build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# outputFileTracingRoot is the monorepo root, so the standalone output mirrors
# the workspace layout: server.js lives at apps/client/server.js.
COPY --from=builder --chown=node:node /repo/apps/client/.next/standalone ./
COPY --from=builder --chown=node:node /repo/apps/client/.next/static ./apps/client/.next/static
COPY --from=builder --chown=node:node /repo/apps/client/public ./apps/client/public

USER node

EXPOSE 3000

CMD ["node", "apps/client/server.js"]
