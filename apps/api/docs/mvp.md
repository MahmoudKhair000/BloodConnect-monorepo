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
| Login | `POST /donors/login`, `POST /staff/login` → `{ ok, token, user }`. An unknown email and a wrong password both get `401 "Wrong email or password"`; an account that is not `ACTIVE` gets `403` with `code: ACCOUNT_INACTIVE` or `ACCOUNT_SUSPENDED` |
| Current account | `GET /me` (auth) → `{ type, ...account }` without `passwordHash` |
| Token | HS256 JWT signed with `JWT_SECRET`; payload `{ id, email, type: 'donor' \| 'staffMember' }` |
| Lifetime | Donor 1 hour, staff 3 hours; no refresh endpoint |
| Transport | `Authorization: Bearer <token>`. The web client never handles the token: its Next.js proxy keeps it in an httpOnly cookie and adds the header |
| Per-request check | `auth` loads the user from the DB on every call and refuses any account that is not `ACTIVE` |
| Guards | `auth`, `admin` (role `HOSPITAL_ADMIN`), `owner` (`:id` = caller), `selfOrAdmin` (staff only), `staff` (any staff), `selfOrStaff` (own donor record or any staff), `ownHospital` / `sameHospitalStaff` (target must be the caller's hospital), `notSelf` (no changes to your own role or status); inline role checks in the donation, request and verification handlers |
| Hospital scope | Staff reads and writes of requests and donations are filtered by `staff.hospitalId` |
| Passwords | bcrypt, cost 12; `passwordHash` is omitted from every response |
| Errors | Unexpected failures are logged with the method and URL and answered with a generic `500` (`utils/http-errors.ts` `sendServerError`); unknown routes get a JSON `404` and malformed JSON a `400` (`middlewares/error.middleware.ts`) |

### Permission matrix

| Action | Donor | Coordinator | Verifier | Admin | Public |
| --- | :-: | :-: | :-: | :-: | :-: |
| Register donor / log in | ✅ | ✅ (staff login) | ✅ | ✅ | ✅ |
| List hospitals | ✅ | ✅ | ✅ | ✅ | ✅ |
| List/read requests (donors don't get `patientName`) | ✅ | ✅ | ✅ | ✅ | |
| Read inventory | | ✅ | ✅ | ✅ | |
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
| GET | `/staff` | auth, admin | Staff of the admin's own hospital, without `role` or `passwordHash` |
| GET | `/staff/hospital/:hid` | auth, admin, ownHospital | Staff of the admin's own hospital only |
| GET | `/staff/member/:id` | auth, admin, sameHospitalStaff | |
| POST | `/staff/login` | public, rate-limited | Returns the JWT (3 h). `429` after 10 failed attempts per IP + email in 15 minutes |
| POST | `/staff/new` | auth, admin | Body: `firstName, lastName, email, password, role` (not `HOSPITAL_ADMIN`). Always created in the admin's hospital; a different `hospitalId` → `403` |
| POST | `/staff/edit/:id` | auth, admin, sameHospitalStaff | Only `firstName, lastName, email` |
| PUT | `/staff/status/:action/:id` | auth, admin, sameHospitalStaff, notSelf | `action`: `activate` \| `inactivate` \| `suspend` |
| PATCH | `/staff/role/admin/:id` | auth, admin, sameHospitalStaff, notSelf | Promote to `HOSPITAL_ADMIN` |
| PATCH | `/staff/role/:role/:id` | auth, admin, sameHospitalStaff, notSelf | Other roles |

### Donors `/donors`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| POST | `/donors/new` | public, rate-limited (10/hour per IP) | `firstName, lastName, email, password, contactPhone, bloodGroup?`; starts `PENDING` |
| POST | `/donors/login` | public, rate-limited | Returns the JWT (1 h). `403` with `code: ACCOUNT_INACTIVE` (deactivated) or `ACCOUNT_SUSPENDED` |
| POST | `/donors/reactivate` | public, rate-limited (`email`, `password`) | A donor who deactivated their account turns it back on, and is signed in (same response as login). `403` if suspended, `409` if already active |
| GET | `/donors` | auth, staff | |
| GET | `/donors/:id` | auth, selfOrStaff | A donor can only read their own record |
| POST | `/donors/edit/:id` | auth, owner | Accepts only `firstName, lastName, contactPhone, bloodGroup`. Once the donor is `VERIFIED`, changing `bloodGroup` returns `409` |
| PATCH | `/donors/:id/verification-status` | auth, staff + verifier/admin | `{ status: VERIFIED \| REJECTED, bloodGroup? }` |
| PATCH | `/donors/:id/deactivate` | auth, owner | The donor sets their own account to `INACTIVE`; their `SCHEDULED` donations are cancelled |
| PATCH | `/donors/:id/reactivate` | auth, staff | Any staff member reactivates an `INACTIVE` donor; lifting a `SUSPENDED` account needs `HOSPITAL_ADMIN`. Cancelled donations are not restored |
| DELETE | `/donors/:id` | auth, admin | **Soft delete:** sets the status to `SUSPENDED` and cancels the donor's `SCHEDULED` donations; the record and donation history are kept. `409` if already suspended |

### Hospitals `/hospitals`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| GET | `/hospitals` | public | |
| GET | `/hospitals/:id` | auth | |
| POST | `/hospitals/new` | auth, admin | Creates the hospital, its inventory and 32 stock rows |
| POST | `/hospitals/edit/:id` | auth, admin, ownHospital | `name, city, contactPhone` |
| GET | `/hospitals/:id/inventory` | auth, staff | |
| POST | `/hospitals/:id/inventory/adjust` | auth, admin, ownHospital | `{ bloodGroup, component, units, operation: ADD \| REMOVE \| RESERVE \| RELEASE }` |

### Blood requests `/requests`
| Method | Path | Guard | Notes |
| --- | --- | --- | --- |
| GET | `/requests` | auth | `patientName` is left out for donors |
| GET | `/requests/:id` | auth | Same |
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
    ├───────► REJECTED
    └───────► CANCELLED  (automatic: the donor was suspended or deactivated their account)
```
- `COLLECTED` sets `donatedAt` and `donor.lastDonated`.
- `VERIFIED`, `REJECTED` and `EXPIRED` need the `MEDICAL_VERIFIER` or `HOSPITAL_ADMIN` role.
- A linked request must be open, at the same hospital, the same component, and compatible with the donor.
- `CANCELLED` (with `cancelledAt`) is never set through the status endpoint; it is set in the same transaction that suspends or deactivates the donor. A cancelled donation does not stop the donor from accepting the same request again later.

### 5.3a Donor account status

```
ACTIVE ──► INACTIVE   (donor: PATCH /donors/:id/deactivate)       → SCHEDULED donations cancelled
ACTIVE ──► SUSPENDED  (admin: DELETE /donors/:id)                  → SCHEDULED donations cancelled
INACTIVE ──► ACTIVE   (donor: POST /donors/reactivate, or any staff: PATCH /donors/:id/reactivate)
SUSPENDED ──► ACTIVE  (admin only: PATCH /donors/:id/reactivate)
```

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
| ~~G1~~ | ✅ **Fixed 2026-12-17.** `editDonor` used to write `req.body` to the DB as-is. It now accepts only the listed fields, and the blood group is locked once the donor is verified | See `docs/ai-changelog.md` |
| ~~G2~~ | ✅ **Fixed 2026-12-16.** Donor list is staff-only; a donor can only read their own record | See `docs/ai-changelog.md` |
| ~~G3~~ | ✅ **Fixed 2026-12-17.** `DELETE /donors/:id` now requires an admin and suspends the donor (soft delete) | See `docs/ai-changelog.md` |
| ~~G4~~ | ✅ **Fixed 2026-12-16 / 2026-12-19.** `GET /staff` requires an admin and is scoped to the admin's hospital; all admin actions are hospital-scoped | See `docs/ai-changelog.md` |
| ~~G5~~ | ✅ **Fixed 2026-12-16.** `auth` used to send `402` for an unknown user, call `toLowerCase` without parentheses, and re-throw after responding | See `docs/ai-changelog.md` |
| ~~G6~~ | ✅ **Fixed 2026-12-16.** `createDonation` now enforces the 56-day interval through the shared `utils/donor-eligibility.ts` | See `docs/ai-changelog.md` |
| G7 | Stock already added to inventory has no expiry | Lot table with `expiresAt`, a scheduled expiry job, FIFO deduction |
| G8 | Logic sits in the controllers; `services/*.ts` are empty; there are no tests | Move the state machines into services; add integration tests against a test DB |
| ~~G9~~ | ✅ **Fixed 2026-12-19.** Login, donor reactivation and registration are rate-limited | See `docs/ai-changelog.md` |
| G10 | The README mentions "candidate donors" on requests (that table was dropped) | Update the README |
