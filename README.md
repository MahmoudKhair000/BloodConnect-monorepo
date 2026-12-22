# BloodConnect

BloodConnect is a blood donation coordination application: a Next.js client,
an Express + Prisma API, and a PostgreSQL database, managed as one pnpm
workspace.

```
BloodConnect-monorepo/
├── apps/
│   ├── api/        Express 5 + Prisma 7 API        (package: bloodconnect-api)
│   └── client/     Next.js 16 web client           (package: bloodconnect-client)
├── compose.yaml    PostgreSQL + api + client
├── package.json    root scripts (run everything from here)
├── pnpm-workspace.yaml
└── pnpm-lock.yaml  single lockfile for the whole workspace
```

## MVP documentation

- [Combined platform MVP](docs/mvp.md): scope, roles, end-to-end workflows, business rules, acceptance checklist, known gaps, roadmap
- [API MVP](apps/api/docs/mvp.md): auth model, permission matrix, endpoints, state machines
- [Client MVP](apps/client/docs/mvp.md): screens per portal, cross-cutting behaviour, UI acceptance criteria
- [To-dos and security gaps](docs/todo.md): the prioritised list of open work
- [AI-assisted changes log](docs/ai-changelog.md): every change made with an AI assistant, with how it was verified and what is still open

## Requirements

- Node.js 22 or 24 (Prisma 7 supports 20.19+, 22.12+, 24+)
- pnpm 11 (`packageManager` pins `pnpm@11.28.13`)
- Docker with Docker Compose, or a local PostgreSQL 17 server

## First-time setup

```powershell
pnpm install                       # installs both apps from the root lockfile
Copy-Item .env.example .env        # Compose: POSTGRES_* and JWT_SECRET
Copy-Item apps/client/.env.example apps/client/.env.local
```

Create `apps/api/.env` with a database URL matching the credentials in the
root `.env`:

```dotenv
DATABASE_URL=postgresql://bloodconnect:change-this-url-safe-password@localhost:5432/bloodconnect?schema=public
JWT_SECRET=replace-with-a-long-random-secret
PORT=4000
SEED_PASSWORD=replace-with-a-development-only-password
```

Use the same `JWT_SECRET` and PostgreSQL password as in the root `.env`. Use a
URL-safe PostgreSQL password, or percent-encode special characters.

## Local development

```powershell
pnpm db:up          # start PostgreSQL only (docker compose up -d postgres)
pnpm db:generate    # generate the Prisma client
pnpm db:migrate     # apply migrations (prisma migrate dev)
pnpm db:seed        # load sample data (idempotent)
pnpm dev            # run API (tsx watch) and client (next dev) in parallel
```

Or run one side at a time with `pnpm dev:api` / `pnpm dev:client`.

- Client: http://localhost:3000 (proxies `/backend-api/*` to `BLOODCONNECT_API_URL`, default `http://localhost:4000`)
- API: http://localhost:4000, Swagger UI at http://localhost:4000/docs

## Root scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | API + client in watch mode, in parallel |
| `pnpm dev:api` / `pnpm dev:client` | one app in watch mode |
| `pnpm build` | Prisma generate, then build every app |
| `pnpm build:api` / `pnpm build:client` | build one app |
| `pnpm start:api` / `pnpm start:client` | run a production build |
| `pnpm lint` | lint every app that has a `lint` script |
| `pnpm db:up` / `pnpm db:down` | start / stop the PostgreSQL container |
| `pnpm db:generate` | `prisma generate` |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:deploy` | `prisma migrate deploy` (production-style) |
| `pnpm db:seed` / `pnpm db:studio` / `pnpm db:reset` | seed, Prisma Studio, reset |
| `pnpm docker:up` / `pnpm docker:down` / `pnpm docker:logs` | full stack in Docker |
| `pnpm test:db:up` / `pnpm test:db:down` | start / remove the throwaway test database (`postgres-test`, port 5435) |
| `pnpm test` | API integration tests (Vitest) against the test database |
| `pnpm test:e2e` | browser tests (Playwright): re-seeds the test database, starts the API and client on ports 4100/3100 |

To add a dependency to one app: `pnpm --filter bloodconnect-api add <pkg>`
(or `bloodconnect-client`).

## Build

```powershell
pnpm build
```

The API builds to `apps/api/dist/`. The client builds to `apps/client/.next/`
(standalone output, traced from the monorepo root).

## Tests and CI

```bash
pnpm test:db:up   # once: start the test database
pnpm test         # API tests
pnpm test:e2e     # browser tests (first time: pnpm --filter bloodconnect-client exec playwright install chromium)
```

Details: [API tests](apps/api/README.md#tests), [browser tests](apps/client/README.md#browser-tests-playwright).

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every push to `main` and every pull request, in three parallel jobs:

| Job | Runs |
| --- | --- |
| Lint, typecheck and build | `pnpm lint`, `pnpm build` (includes the Next.js type check), the API tests' typecheck |
| API integration tests | `pnpm test` against a PostgreSQL service container |
| Browser tests (Playwright) | `pnpm test:e2e` against a PostgreSQL service container; on failure the HTML report and traces are uploaded as the `playwright-report` artifact |

A newer push to the same branch or PR cancels the run in progress. It can also be started by hand from the Actions tab (`workflow_dispatch`).

## Run the full application with Docker

```powershell
pnpm docker:up      # docker compose up -d --build
```

Both images build with the monorepo root as context
(`apps/api/Dockerfile`, `apps/client/Dockerfile`) and install only their own
app's dependencies from the shared lockfile.

Open http://localhost:3000. The API is on http://localhost:4000 and PostgreSQL
on port `5432`. The API waits for PostgreSQL and applies pending Prisma
migrations on startup; the client waits for the API health check.

Stop with `pnpm docker:down`. To also remove the database volume, run
`docker compose down --volumes`.
