# BloodConnect API — MVP Specification

> Package `bloodconnect-api` · Express 5 · TypeScript · Prisma 7 · PostgreSQL 17
> Combined product spec: [docs/mvp.md](../../../docs/mvp.md) · Client: [apps/client/docs/mvp.md](../../client/docs/mvp.md)
> Live reference: Swagger UI at `http://localhost:4000/docs`, spec at `/openapi.json`

---

## 1. Purpose

The API is the system of record for BloodConnect. It owns authentication,
authorization, every business rule (compatibility, eligibility, status
transitions) and all inventory arithmetic. The client is a thin UI over it.
Every rule in this document is enforced on the server.

## 2. MVP responsibilities

1. **Identity:** donor self-registration; donor and staff login returning a JWT.
2. **Authorization:** account-type checks (donor vs. staff), role checks (coordinator, verifier, admin), and hospital scoping.
3. **Donor registry:** profile, blood group, verification status, account status, last donation date.
4. **Hospitals and inventory:** hospital profile; one stock row per blood group × component; admin adjustments.
5. **Blood requests:** CRUD plus the `PENDING → FULFILLED | CANCELLED` state machine, with stock deducted on fulfilment.
6. **Donations:** scheduling (by staff or donor acceptance), then `SCHEDULED → COLLECTED → VERIFIED | REJECTED | EXPIRED`, with stock added on verification.
7. **Operability:** migrations, an idempotent seed, a Docker image, and OpenAPI docs.

## 3. Authentication and authorization model

| Aspect | MVP behaviour |
| --- | --- |
| Login | `POST /donors/login`, `POST /staff/login` → `{ ok, token, user }` |
| Token | HS256 JWT signed with `JWT_SECRET`; payload `{ id, email, type: 'donor' \| 'staffMember' }` |
| Lifetime | Donor 1 hour, staff 3 hours; no refresh endpoint |
| Transport | `Authorization: Bearer <token>` |
| Per-request check | `auth` loads the user from the DB on every call and refuses any account that is not `ACTIVE` |
| Guards | `auth`, `admin` (role `HOSPITAL_ADMIN`), `owner` (`:id` = caller), `ownerOrAdmin`; inline role checks in the donation, request and verification handlers |
| Hospital scope | Staff reads and writes of requests and donations are filtered by `staff.hospitalId` |
| Passwords | bcrypt, cost 12; `passwordHash` is omitted from every response |

### Permission matrix

| Action | Donor | Coordinator | Verifier | Admin | Public |
| --- | :-: | :-: | :-: | :-: | :-: |
| Register donor / log in | ✅ | ✅ (staff login) | ✅ | ✅ | ✅ |
| List/read requests, list hospitals, read inventory | ✅ | ✅ | ✅ | ✅ | ✅ |
| Accept a request | ✅ (verified, compatible, eligible) | | | | |
| Create / edit / cancel / fulfil requests (own hospital) | | ✅ | ✅ | ✅ | |
| Record or edit a donation; mark it collected | | ✅ | ✅ | ✅ | |
| Verify / reject / expire a donation | | | ✅ | ✅ | |
| Verify or reject a donor registration | | | ✅ | ✅ | |
| Edit own donor profile | ✅ | | | | |
| Hospital create/edit, inventory adjust | | | | ✅ | |
| Staff create/edit, role and status changes | | | | ✅ | |

## 4. Endpoint catalogue (MVP surface)

All bodies are JSON. Success: `{ ok: true, message, data }`. Error: `{ ok: false, message }`.

### Staff `/staff`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| GET | `/staff` | public | Lists staff without `role` or `passwordHash` (see gap G4) |
| GET | `/staff/hospital/:hid` | auth, admin | Staff of one hospital |
| GET | `/staff/member/:id` | auth, admin | |
| POST | `/staff/login` | public | Returns the JWT (3 h) |
| POST | `/staff/new` | auth, admin | Body: `firstName, lastName, email, password, hospitalId, role` (not `HOSPITAL_ADMIN`) |
| POST | `/staff/edit/:id` | auth, admin | |
| PUT | `/staff/status/:action/:id` | auth, admin | `action`: `activate` \| `inactivate` \| `suspend` |
| PATCH | `/staff/role/admin/:id` | auth, admin | Promote to `HOSPITAL_ADMIN` |
| PATCH | `/staff/role/:role/:id` | auth, admin | Other roles |

### Donors `/donors`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| POST | `/donors/new` | public | `firstName, lastName, email, password, contactPhone, bloodGroup?`; starts `PENDING` |
| POST | `/donors/login` | public | Returns the JWT (1 h) |
| GET | `/donors` | auth | Any account type (see gap G2) |
| GET | `/donors/:id` | auth | |
| POST | `/donors/edit/:id` | auth, owner | Writes the body through unfiltered (see gap G1) |
| PATCH | `/donors/:id/verification-status` | auth + verifier/admin | `{ status: VERIFIED \| REJECTED, bloodGroup? }` |
| DELETE | `/donors/:id` | ownerOrAdmin only | Broken (see gap G3) |

### Hospitals `/hospitals`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| GET | `/hospitals` | public | |
| GET | `/hospitals/:id` | auth | |
| POST | `/hospitals/new` | auth, admin | Creates the hospital, its inventory and 32 stock rows |
| POST | `/hospitals/edit/:id` | auth, admin | `name, city, contactPhone` |
| GET | `/hospitals/:id/inventory` | public | |
| POST | `/hospitals/:id/inventory/adjust` | auth, admin | `{ bloodGroup, component, units, operation: ADD \| REMOVE \| RESERVE \| RELEASE }` |

### Blood requests `/requests`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| GET | `/requests` | public | |
| GET | `/requests/:id` | public | |
| POST | `/requests/new` | auth, staff of the target hospital | `patientName, bloodGroup, component, units, hospitalId, requiredBy?` |
| POST | `/requests/:id/accept` | auth, donor | Creates a 1-unit `SCHEDULED` donation (serialisable transaction) |
| PATCH | `/requests/edit/:id` | auth, staff of the same hospital | `PENDING` requests only |
| PATCH | `/requests/:id/:status` | auth, staff of the same hospital | `FULFILLED` deducts stock; `CANCELLED` |

### Donations `/donations` (all routes need auth)
| Method | Path | Notes |
| --- | --- | --- |
| GET | `/donations` | A donor sees their own; staff see their hospital's |
| GET | `/donations/:id` | Same scoping |
| POST | `/donations/new` | Staff only. `{ donorId, component, units, expiresAt, requestId? }` |
| POST | `/donations/edit/:id` | Staff; `SCHEDULED` or `COLLECTED` donations only |
| PATCH | `/donations/:id/status` | `{ status }`. Verification states need a verifier or admin |

## 5. Business rules and state machines

### 5.1 Blood compatibility (`src/utils/blood-compatibility.ts`)

| Component | Rule |
| --- | --- |
| `RED_CELLS` | Standard recipient → donor table (O− universal donor, AB+ universal recipient) |
| `PLASMA` | ABO reverse: recipient O ← O/A/B/AB; A ← A/AB; B ← B/AB; AB ← AB |
| `WHOLE_BLOOD`, `PLATELETS` | Exact group match |

### 5.2 Blood request

```
PENDING ──► FULFILLED   (needs Σ available compatible stock ≥ units; deducts across compatible rows)
   └──────► CANCELLED
```
- Edits are only allowed while the request is `PENDING`.
- Status timestamps `pendingAt`, `fulfilledAt` and `cancelledAt` are set on each transition.
- A concurrent change gets `409 … reload and try again`.

### 5.3 Donation

```
SCHEDULED ──► COLLECTED ──► VERIFIED   (+units to inventory[group, component]; needs future expiresAt)
    │             ├───────► REJECTED
    │             └───────► EXPIRED    (needs expiresAt in the past)
    └───────► REJECTED
```
- `COLLECTED` sets `donatedAt` and `donor.lastDonated`.
- `VERIFIED`, `REJECTED` and `EXPIRED` need the `MEDICAL_VERIFIER` or `HOSPITAL_ADMIN` role.
- A linked request must be open, at the same hospital, the same component, and compatible with the donor.

### 5.4 Donor acceptance (`POST /requests/:id/accept`)

The caller must be a donor who is `ACTIVE`, `VERIFIED` and has a blood group
that is compatible with the request. Their `lastDonated` must be at least
**56 days** ago, and they must not already have a donation for this request.
The request must not be closed. The result is a donation of 1 unit at the
request's hospital, for the request's component.

### 5.5 Inventory adjustments

| Operation | Effect | Guard |
| --- | --- | --- |
| `ADD` | available += n | — |
| `REMOVE` | available −= n | n ≤ available |
| `RESERVE` | available −= n, reserved += n | n ≤ available |
| `RELEASE` | reserved −= n, available += n | n ≤ reserved |

## 6. Data model

See `prisma/schema.prisma`. Entities: `Hospital`, `HospitalInventory`,
`InventoryStock` (unique on `inventoryId + bloodGroup + component`),
`StaffMember`, `Donor`, `BloodRequest`, `Donation`. Enums: `AccountStatus`,
`VerificationStatus`, `BloodRequestStatus`, `DonationStatus`, `BloodGroup`,
`StaffRole`, `BloodComponent`.

## 7. Configuration and operations

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | — | PostgreSQL connection |
| `JWT_SECRET` | yes | — | Token signing |
| `PORT` | no | `4000` | HTTP port |
| `SEED_PASSWORD` | no | `Password123!` | Password for the seed accounts |

- Dev: `pnpm dev:api` (tsx watch). Build: `pnpm build:api` → `dist/`.
- DB: `pnpm db:migrate`, `pnpm db:deploy`, `pnpm db:seed`, `pnpm db:studio`, `pnpm db:reset`.
- Docker: a multi-stage image; it applies pending migrations on start. Compose checks health through `/openapi.json`.

## 8. API acceptance criteria

- [ ] Every route in §4 is listed in `/openapi.json` and works from Swagger UI.
- [ ] Protected routes return `401` without a token and `403` for a wrong role, a wrong hospital or an inactive account.
- [ ] Each invalid transition in §5 returns `409` with a readable message and changes nothing.
- [ ] Fulfilling with short stock returns `409` and leaves inventory unchanged. A successful fulfil reduces stock by exactly `units`.
- [ ] Verifying a donation increases the matching stock row by exactly `units`, once (retrying returns `409`).
- [ ] Running `pnpm db:seed` twice gives the same data.

## 9. Known API gaps (must fix before production)

| ID | Gap | Fix |
| --- | --- | --- |
| G1 | `editDonor` writes `req.body` to the DB as-is (mass assignment of `verificationStatus`, `status`, `bloodGroup`, `passwordHash`, …). The client's profile form already sends `bloodGroup`, so a verified donor can change their group today. | Whitelist `firstName, lastName, contactPhone`; lock `bloodGroup` once verified (or reset to `PENDING` on change); hash a new password separately |
| G2 | Any authenticated donor can list or read all donors | Limit `GET /donors` to staff; allow `GET /donors/:id` for the owner or staff |
| G3 | `DELETE /donors/:id` has no `auth`, uses a staff-only guard, and calls `editDonor` | Add `auth` and a real deactivate/delete handler, or remove the route |
| G4 | `GET /staff` is public | Require auth + admin, or remove it |
| ~~G5~~ | ✅ **Fixed 2026-12-16.** `auth` used to send `402` for an unknown user, call `toLowerCase` without parentheses, and re-throw after responding | See `docs/ai-changelog.md` |
| ~~G6~~ | ✅ **Fixed 2026-12-16.** `createDonation` now enforces the 56-day interval through the shared `utils/donor-eligibility.ts` | See `docs/ai-changelog.md` |
| G7 | Stock already added to inventory has no expiry | Lot table with `expiresAt`, a scheduled expiry job, FIFO deduction |
| G8 | Logic sits in the controllers; `services/*.ts` are empty; there are no tests | Move the state machines into services; add integration tests against a test DB |
| G9 | No rate limiting on the login and registration endpoints | Add `express-rate-limit` or similar |
| G10 | The README mentions "candidate donors" on requests (that table was dropped) | Update the README |
