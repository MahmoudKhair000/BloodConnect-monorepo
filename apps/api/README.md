# BloodConnect API

BloodConnect is a REST API for coordinating blood donations between hospitals, staff members, and donors. It is built with Express 5, TypeScript, Prisma 7, and PostgreSQL.

The API supports staff and donor authentication, hospital blood inventory, blood requests, donor candidate matching, donation lifecycle management, and atomic inventory updates.

## Stack

| Component | Technology |
| --- | --- |
| Runtime | Node.js 22 |
| Language | TypeScript |
| HTTP framework | Express 5 |
| ORM | Prisma 7 |
| Database | PostgreSQL 17 |
| PostgreSQL adapter | `@prisma/adapter-pg` |
| Authentication | JWT bearer tokens and bcrypt |
| API documentation | Swagger UI / OpenAPI |
| Package manager | pnpm |

## Features

- Staff and donor login with JWT bearer authentication
- Staff account, role, and status management
- Hospital management
- Per-hospital inventory for every blood group and blood component
- Blood request creation, editing, cancellation, and fulfillment
- Compatible verified donor candidate matching
- Scheduled, collected, verified, rejected, and expired donation states
- Atomic inventory updates during verification and request fulfillment
- PostgreSQL migrations and an idempotent development seed
- Interactive Swagger documentation

## Requirements

- Node.js 22 or newer
- pnpm 11
- Docker with Docker Compose, or a reachable PostgreSQL database

## Configuration

Create a `.env` file in the project root:

```dotenv
POSTGRES_USER=bloodconnect
POSTGRES_PASSWORD=replace-with-a-strong-password
POSTGRES_DB=bloodconnect
DATABASE_URL=postgresql://bloodconnect:replace-with-a-strong-password@localhost:5432/bloodconnect
JWT_SECRET=replace-with-a-long-random-secret
SEED_PASSWORD=replace-with-a-development-only-password
PORT=4000
```

Environment variables:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection used by Prisma and the API |
| `JWT_SECRET` | Yes | Signs and verifies authentication tokens (HS256). At least 32 characters, or the server refuses to start. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` |
| `PORT` | No | HTTP port; defaults to `4000` |
| `POSTGRES_USER` | Docker only | PostgreSQL role created by Compose |
| `POSTGRES_PASSWORD` | Docker only | PostgreSQL password used by Compose |
| `POSTGRES_DB` | Docker only | PostgreSQL database created by Compose |
| `SEED_PASSWORD` | No | Password assigned to seed accounts; defaults to `Password123!` |

Never commit real credentials or `.env` files.

## Quick Start with Docker

1. Create `.env` as described above.
2. Start PostgreSQL and the API:

```powershell
pnpm docker:up
```

This runs `docker compose up -d --build`. Docker Compose builds the API image, starts PostgreSQL on host port `5432`, waits for PostgreSQL to become healthy, applies pending Prisma migrations, and starts the API on port `4000`.

Endpoints:

- API: `http://localhost:4000`
- Swagger UI: `http://localhost:4000/docs`
- OpenAPI JSON: `http://localhost:4000/openapi.json`

Useful commands:

```powershell
docker compose ps
docker compose logs -f api
docker compose down
docker compose down -v  # Also deletes the PostgreSQL volume
```

The PostgreSQL container uses the `postgres_data` named volume. `docker compose down` preserves that volume.

## Run from Source

Start PostgreSQL through Compose while running the API with pnpm:

```powershell
docker compose up -d postgres
pnpm install
pnpm prisma:generate
pnpm exec prisma migrate deploy
pnpm dev
```

To use a custom API port:

```powershell
$env:PORT = "4001"
pnpm dev
```

The source workflow requires `DATABASE_URL` to be available in `.env` or the current terminal environment.

Build and run the production-style JavaScript output:

```powershell
pnpm build
pnpm start
```

The build writes to `dist/` and `pnpm start` runs `dist/server.js`.

## Database

Prisma configuration is in `prisma7.config.ts`, the data model is in `prisma/schema.prisma`, and migrations are in `prisma/migrations/`.

| Command | Purpose |
| --- | --- |
| `pnpm prisma:generate` | Generate the Prisma client |
| `pnpm prisma:migrate` | Create and apply a development migration |
| `pnpm prisma:studio` | Open Prisma Studio |
| `pnpm prisma:seed` | Insert or update the sample development dataset |
| `pnpm prisma:reset` | Reset the database and reapply migrations |
| `pnpm exec prisma migrate deploy` | Apply existing migrations in a deployment environment |

Seed the development database:

```powershell
pnpm prisma:seed
```

The seed is idempotent and creates a `Central Blood Center` hospital, complete
inventory rows, sample staff, and 21 donor accounts across all blood groups and
verification/account statuses. It also creates requests across the blood groups
and components, with pending, fulfilled, and cancelled examples, plus linked
donations in scheduled, collected, verified, rejected, and expired states.

Development seed accounts:

| Email | Role / status |
| --- | --- |
| `admin@bloodconnect.local` | `HOSPITAL_ADMIN` |
| `coordinator@bloodconnect.local` | `COORDINATOR` |
| `verifier@bloodconnect.local` | `MEDICAL_VERIFIER` |
| `donor.one@bloodconnect.local` | Verified donor |
| `donor.two@bloodconnect.local` | Pending donor |
| `donor.three@bloodconnect.local` | Verified donor |
| `donor.four@bloodconnect.local` | Verified donor |

Additional donor accounts follow the same naming pattern from
`donor.five@bloodconnect.local` through `donor.twenty-one@bloodconnect.local`.
They share the same seed password and cover varied blood groups and account
statuses for development and UI testing.

All seed accounts use `SEED_PASSWORD`, or `Password123!` when `SEED_PASSWORD` is not set. Do not use seed credentials or seed data in production.

## Tests

Integration tests (Vitest + supertest) call the Express app directly and run against a throwaway PostgreSQL database: the `postgres-test` Compose service on port 5435, stored in memory, so every start is empty.

```bash
pnpm test:db:up      # from the repo root: start postgres-test
pnpm test            # apply the migrations, run the tests
pnpm test:db:down    # remove the container
```

- Every table is emptied before each test; each test creates the data it needs with the helpers in `test/helpers.ts`.
- The tests refuse to run unless `DATABASE_URL` points at port 5435, database `bloodconnect_test`, so they can't wipe the dev database. Override the URL with `TEST_DATABASE_URL` (same rule).
- Test files run one at a time because they share the database.
- `pnpm --filter bloodconnect-api typecheck:test` typechecks the tests.

## Authentication

Staff and donors log in directly through their own route groups:

```http
POST /staff/login
POST /donors/login
```

Both login endpoints return a JWT in the `token` field. Send it in protected requests:

```http
Authorization: Bearer <token>
```

There is no `/auth` route group. Staff tokens contain a staff member session and donor tokens contain a donor session. JWT lifetime is defined by the login controllers.

## API Overview

All JSON request and response bodies use:

```http
Content-Type: application/json
```

Responses generally use:

```json
{
  "ok": true,
  "message": "Description",
  "data": {}
}
```

Error responses generally use:

```json
{
  "ok": false,
  "message": "Description"
}
```

Use the live [Swagger UI](http://localhost:4000/docs) for complete request schemas and current route definitions.

### Staff

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/staff` | Public |
| `GET` | `/staff/hospital/:hid` | Authenticated hospital admin |
| `GET` | `/staff/member/:id` | Authenticated hospital admin |
| `POST` | `/staff/login` | Public |
| `POST` | `/staff/new` | Authenticated hospital admin |
| `POST` | `/staff/edit/:id` | Authenticated hospital admin |
| `PUT` | `/staff/status/:action/:id` | Authenticated hospital admin |
| `PATCH` | `/staff/role/admin/:id` | Authenticated hospital admin |
| `PATCH` | `/staff/role/:role/:id` | Authenticated hospital admin |

Staff roles are `COORDINATOR`, `MEDICAL_VERIFIER`, and `HOSPITAL_ADMIN`. Account statuses are `ACTIVE`, `INACTIVE`, and `SUSPENDED`.

Staff creation accepts `firstName`, `lastName`, `email`, `password`, `hospitalId`, and `role`. `HOSPITAL_ADMIN` cannot be assigned through `/staff/new`; it is handled by the dedicated role route.

Example:

```json
{
  "firstName": "Alex",
  "lastName": "Morgan",
  "email": "alex@example.com",
  "password": "replace-with-a-secure-password",
  "hospitalId": "10000000-0000-4000-8000-000000000001",
  "role": "COORDINATOR"
}
```

### Donors

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/donors` | Authenticated |
| `GET` | `/donors/:id` | Authenticated |
| `POST` | `/donors/new` | Public |
| `POST` | `/donors/login` | Public |
| `POST` | `/donors/edit/:id` | Authenticated owner |
| `PATCH` | `/donors/:id/verification-status` | Staff; medical verifier or hospital admin |
| `DELETE` | `/donors/:id` | Owner/admin middleware, but no auth middleware on this route |

Registration fields:

```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "password": "replace-with-a-secure-password",
  "contactPhone": "+962-79-555-0100",
  "bloodGroup": "O_POSITIVE"
}
```

Donor verification statuses are `PENDING`, `VERIFIED`, and `REJECTED`. Updating verification uses:

```json
{
  "status": "VERIFIED",
  "bloodGroup": "O_POSITIVE"
}
```

### Hospitals and Inventory

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/hospitals` | Public |
| `GET` | `/hospitals/:id` | Authenticated |
| `POST` | `/hospitals/edit/:id` | Authenticated hospital admin |
| `GET` | `/hospitals/:id/inventory` | Staff of that hospital |
| `POST` | `/hospitals/:id/inventory/adjust` | Authenticated hospital admin |

BloodConnect runs for a single hospital, created by the seed (`pnpm prisma:seed`) together with its inventory; there is no API route to create hospitals. The seed and the inventory endpoints ensure stock rows cover all 8 blood groups and 4 blood components.

Inventory adjustment example:

```json
{
  "bloodGroup": "O_POSITIVE",
  "component": "RED_CELLS",
  "units": 4,
  "operation": "ADD"
}
```

Supported operations are `ADD`, `REMOVE`, `RESERVE`, and `RELEASE`.

### Blood Requests

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/requests` | Public |
| `GET` | `/requests/:id` | Public |
| `POST` | `/requests/new` | Staff; must belong to the target hospital |
| `POST` | `/requests/:id/accept` | Verified donor with a compatible blood group |
| `PATCH` | `/requests/edit/:id` | Staff; request must belong to the caller's hospital |
| `PATCH` | `/requests/:id/:status` | Staff; request must belong to the caller's hospital |

Creation example:

```json
{
  "patientName": "Example Patient",
  "bloodGroup": "A_POSITIVE",
  "component": "RED_CELLS",
  "units": 2,
  "hospitalId": "10000000-0000-4000-8000-000000000001",
  "requiredBy": "2027-01-15T12:00:00.000Z"
}
```

Blood request statuses are `PENDING`, `FULFILLED`, and `CANCELLED`. Only pending requests can be edited or fulfilled. Fulfillment requires enough available inventory for the matching blood group and component and deducts units atomically.

Blood request responses contain request data only; eligible donors are fetched separately and matched by blood group and component.

### Donations

All donation routes require authentication.

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/donations` | Caller scope |
| `GET` | `/donations/:id` | Caller scope |
| `POST` | `/donations/new` | Hospital staff |
| `POST` | `/donations/edit/:id` | Hospital staff |
| `PATCH` | `/donations/:id/status` | Hospital staff; verifier/admin for verification states |

Donation creation example:

```json
{
  "donorId": "30000000-0000-4000-8000-000000000001",
  "requestId": "40000000-0000-4000-8000-000000000001"
}
```

`requestId` is optional. Donation statuses:

```text
SCHEDULED -> COLLECTED -> VERIFIED
                         -> REJECTED
                         -> EXPIRED
SCHEDULED -> REJECTED
```

- Collection updates `lastDonated` for the donor.
- Verification requires a future `expiresAt` value.
- Verification atomically adds the donation units to matching hospital inventory.
- Only medical verifiers or hospital administrators can verify, reject, or expire donations.

## Enums

### Blood Groups

```text
A_POSITIVE  A_NEGATIVE
B_POSITIVE  B_NEGATIVE
AB_POSITIVE AB_NEGATIVE
O_POSITIVE  O_NEGATIVE
```

### Blood Components

```text
WHOLE_BLOOD
RED_CELLS
PLATELETS
PLASMA
```

### Request and Donation Statuses

```text
BloodRequestStatus: PENDING, FULFILLED, CANCELLED
DonationStatus:     SCHEDULED, COLLECTED, VERIFIED, REJECTED, EXPIRED
```

## Data Model

- `Hospital` owns staff, blood requests, donations, and one inventory.
- `HospitalInventory` contains per-blood-group and per-component `InventoryStock` rows.
- `StaffMember` belongs to a hospital and has a role and account status.
- `Donor` stores identity, blood group, verification state, account status, and last donation date.
- `BloodRequest` stores patient information, blood requirement, hospital, lifecycle timestamps, and candidate donors.
- `Donation` connects a donor to a hospital and optional blood request and records lifecycle timestamps.

Status timestamps include `pendingAt`, `fulfilledAt`, and `cancelledAt` for requests, and `scheduledAt`, `collectedAt`, `verifiedAt`, `rejectedAt`, and `expiredAt` for donations.

## Project Structure

```text
src/
  app.ts                 Express application and route mounting
  server.ts              HTTP server entry point
  config/                Environment and OpenAPI configuration
  controllers/           HTTP request handlers
  generated/prisma/      Generated Prisma client
  lib/                   Shared Prisma client
  middlewares/           Authentication and authorization middleware
  routes/                Express route definitions
  scripts/               Database utility scripts
  services/              Domain services
  utils/                 Compatibility and helper utilities
prisma/
  schema.prisma          Prisma data model
  seed.ts                Development seed script
  migrations/            PostgreSQL migrations
Dockerfile               Multi-stage production image
compose.yaml             PostgreSQL and API services
prisma7.config.ts        Prisma CLI datasource configuration
```

## Implementation Notes

- The API has no root route; use `/openapi.json` or `/docs` for discovery.
- CORS is not enabled in the current application.
- Prisma and the API require `DATABASE_URL` even for commands that generate or migrate the client.
- Inventory updates are verified/checked in application transactions, but inventory lot expiry tracking is not implemented.
- Existing records may contain null status timestamps where those transitions were not previously recorded.
- The `/donors/:id` DELETE route currently calls the donor edit handler and does not include `auth`, unlike the `/donors/edit/:id` route.
