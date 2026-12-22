# BloodConnect — MVP Specification (Combined Platform)

> Scope: the whole BloodConnect product as shipped from this monorepo: the
> Next.js client (`apps/client`), the Express + Prisma API (`apps/api`) and the
> PostgreSQL database.
> Per-app detail: [API MVP](../apps/api/docs/mvp.md) · [Client MVP](../apps/client/docs/mvp.md)
> Setup and scripts: [root README](../README.md)

---

## 1. Problem and goal

Hospitals that need blood rely on phone calls, spreadsheets and walk-in donors.
They often cannot tell which registered donors match a patient's blood group,
who is still too soon after their last donation to give again, or how much
usable stock they already hold.

**MVP goal:** give one hospital and its donors a shared system where:

1. donors register, get verified, and answer requests they are compatible with;
2. hospital staff publish blood requests, find compatible donors, and record
   each donation from scheduling to verification;
3. stock levels per blood group and component stay correct, and are updated in
   the same transaction as the request or donation that changes them.

## 2. Users and roles

| Persona | Account type | What they need from the MVP |
| --- | --- | --- |
| **Donor** | `donor` | Register, keep a profile, see requests they can answer, accept one, see their donation history |
| **Coordinator** | staff, `COORDINATOR` | Create and manage blood requests, find donors, schedule and collect donations |
| **Medical verifier** | staff, `MEDICAL_VERIFIER` | Verify donor blood groups, then verify, reject or expire donations |
| **Hospital admin** | staff, `HOSPITAL_ADMIN` | Everything above, plus hospital profile, inventory adjustments and staff management |

Every account also has an **account status** (`ACTIVE`, `INACTIVE` or
`SUSPENDED`). Only `ACTIVE` accounts can use authenticated endpoints.
A donor can deactivate their own account (`INACTIVE`) and reactivate it by
signing in again. Only an admin can suspend a donor, and only an admin can
lift a suspension. Both cancel the donor's scheduled donations.

## 3. MVP scope

### In scope

| # | Capability | Donor | Staff |
| --- | --- | :---: | :---: |
| 1 | Sign up (donor) and sign in (donor and staff) with a JWT | ✅ | ✅ |
| 2 | Donor profile view and edit | ✅ | |
| 3 | Donor verification (confirm the blood group, then verify or reject) | | ✅ verifier/admin |
| 4 | Blood requests: create, edit, cancel, fulfil | | ✅ |
| 5 | Browse compatible open requests and accept one (books a donation) | ✅ | |
| 6 | Compatibility-based donor matching for a request | | ✅ |
| 7 | Donation lifecycle: scheduled → collected → verified / rejected / expired | view | ✅ |
| 8 | Hospital inventory per blood group × component (available and reserved) | | ✅ view, admin adjusts |
| 9 | Hospital profile and staff management (create, role, status) | | ✅ admin |
| 10 | Donor donation history | ✅ | |
| 11 | Light/dark theme and installable web-app manifest | ✅ | ✅ |
| 12 | One-command local stack (Docker Compose) and seeded demo data | dev | dev |

### Out of scope for the MVP (deliberately deferred)

- Notifications (email, SMS, push). `nodemailer` is installed but not used.
- Self-service hospital onboarding. Hospitals are created by an admin or by the seed.
- Appointment slots or capacity planning. These were tried and removed (see migration `20261205204200_remove_appointments`).
- Inventory lot tracking and automatic expiry of stock already in inventory.
- Inter-hospital transfers, or sharing requests across hospitals.
- Password reset, email verification, refresh tokens, MFA.
- Geolocation or distance-based donor search.
- Reporting and analytics beyond the dashboard counters.

## 4. System architecture

```
 Browser ──► Next.js client (port 3000)
               │  same-origin fetch to /backend-api/*
               ▼  (Next.js route handler proxy, set by BLOODCONNECT_API_URL;
               │   adds the JWT from the httpOnly session cookie)
             Express 5 API (port 4000)  ── Swagger UI at /docs, spec at /openapi.json
               │  Prisma 7 + @prisma/adapter-pg
               ▼
             PostgreSQL 17 (port 5432)
```

- **One pnpm workspace** with a single lockfile. Root scripts run both apps (`pnpm dev`, `pnpm build`, `pnpm docker:up`).
- **Auth:** stateless JWT bearer tokens. Donor tokens last 1 h and staff tokens 3 h. The token lives in an httpOnly `bc_session` cookie that the `/backend-api` route handler sets at sign-in and turns into an `Authorization` header on each call; browser code never sees it. The client keeps only a display snapshot of the user in `localStorage` and refreshes it from `GET /me` on load.
- **No CORS is needed:** the browser only talks to the Next.js origin, and the client proxies API calls server-side.
- **Docker Compose:** `postgres` (health-checked) → `api` (runs migrations, health check on `/openapi.json`) → `client`.

## 5. Core end-to-end workflows

### 5.1 Donor onboarding and verification

1. The donor registers on `/donor/register`, which calls `POST /donors/new`. The account starts `verificationStatus = PENDING`.
2. A verifier or admin opens **Hospital → Donors → Pending registrations**, confirms the blood group, and sets the status to `VERIFIED` or `REJECTED` (`PATCH /donors/:id/verification-status`).
3. Only `ACTIVE` + `VERIFIED` donors with a blood group can accept requests or have donations recorded.

### 5.2 Blood request → donation → fulfilment

```
Staff creates request (PENDING)
   │
   ├── Donor accepts it from the donor portal ─┐
   │     (POST /requests/:id/accept)           ├──► Donation SCHEDULED (1 unit, linked to the request)
   └── Staff records a donation from the       ┘
         matching page (POST /donations/new)
                         │
              Staff marks it COLLECTED  → donor.lastDonated = now
                         │
     Verifier/admin marks it VERIFIED   → inventory availableUnits += units
           (or REJECTED / EXPIRED)
                         │
Staff marks the request FULFILLED  → compatible stock decremented by request.units
   (or CANCELLED)                    (fails if stock is short; all in one transaction)
```

### 5.3 Inventory

- Every hospital has an inventory row for each of the **8 blood groups × 4 components** (32 rows), created with the hospital by the seed (BloodConnect runs for a single hospital; there is no API route to create one).
- An admin can `ADD`, `REMOVE`, `RESERVE` or `RELEASE` units manually.
- A verified donation adds units. A fulfilled request takes units from all *compatible* stock rows.

## 6. Business rules (single source of truth)

| Rule | Where it is enforced |
| --- | --- |
| **Compatibility:** red cells follow the standard ABO/Rh donor table. Plasma uses ABO-only reverse compatibility. Whole blood and platelets need an exact group match. | API `utils/blood-compatibility.ts`, mirrored in client `lib/bloodconnect.ts` |
| **Eligibility interval:** a donor cannot accept a request, or be booked by staff, within **56 days** of `lastDonated` | API `utils/donor-eligibility.ts`, used by `acceptRequest` and `createDonation` |
| A donor can have only one donation per request | API `acceptRequest` |
| Request transitions: `PENDING → FULFILLED`, `PENDING → CANCELLED` only. Only `PENDING` requests can be edited. | API blood-request controller |
| Donation transitions: `SCHEDULED → COLLECTED / REJECTED`; `COLLECTED → VERIFIED / REJECTED / EXPIRED`; `SCHEDULED → CANCELLED` automatically when the donor is suspended or deactivates | API donation and donor controllers |
| Donors are never hard-deleted: `DELETE /donors/:id` suspends. Deactivation is the donor's own reversible pause. | API donor controller |
| Only a `MEDICAL_VERIFIER` or `HOSPITAL_ADMIN` can verify, reject or expire a donation | API donation controller |
| Verifying a donation needs a future `expiresAt`. Expiring one needs `expiresAt` in the past. | API donation controller |
| Staff can only act on requests and donations of **their own hospital** | API controllers (scoped by `staff.hospitalId`) |
| Stock changes run in serialisable or conditional transactions. A conflict returns `409`, and the client asks the user to reload. | API |
| `HOSPITAL_ADMIN` can only be granted through the dedicated role route | API staff controller |

## 7. Data model (summary)

```
Hospital 1──1 HospitalInventory 1──* InventoryStock (bloodGroup × component, available/reserved)
Hospital 1──* StaffMember (role, status)
Hospital 1──* BloodRequest (patient, group, component, units, requiredBy, status + timestamps)
Hospital 1──* Donation *──1 Donor (group, verificationStatus, lastDonated, status)
BloodRequest 1──* Donation (optional link)
```

The full schema is in `apps/api/prisma/schema.prisma`, and the 13 migrations are in `apps/api/prisma/migrations/`.

## 8. Non-functional requirements (MVP level)

| Area | MVP target |
| --- | --- |
| Security | bcrypt password hashes (cost 12); JWT on every protected route; role checks on the server; password hashes never returned |
| Data integrity | Inventory and status changes are atomic; optimistic `updateMany … where status = previous` guards |
| Deployability | `pnpm docker:up` brings up the whole stack; migrations apply on API start |
| Developer experience | Swagger UI; idempotent seed (1 hospital, 3 staff, 21 donors, sample requests and donations) |
| UX | Responsive layout (mobile menu); light/dark theme; loading and error states on every API-backed page |
| Browser support | Current evergreen browsers |

## 9. MVP acceptance checklist (demo script)

Run against seeded data (`pnpm db:seed`, password = `SEED_PASSWORD` or `Password123!`).

- [ ] A new donor registers and appears under **Pending registrations** for `verifier@bloodconnect.local`.
- [ ] The verifier verifies the donor with a blood group; the donor's profile shows it after signing in again.
- [ ] `coordinator@bloodconnect.local` creates a request (e.g. A+ red cells, 2 units).
- [ ] A compatible verified donor (O−, O+, A− or A+) sees the request and accepts it. A `SCHEDULED` donation appears in **Hospital → Donations**.
- [ ] Accepting the same request again is refused. An incompatible donor does not see the request.
- [ ] The coordinator marks the donation **Collected**. The donor's history shows it, and the donor can no longer accept new requests (56-day rule).
- [ ] The coordinator cannot verify. The verifier verifies, and inventory goes up by the donation's units.
- [ ] Fulfilling a request with too little stock fails with a clear message. With enough stock it succeeds and inventory goes down.
- [ ] `admin@bloodconnect.local` adjusts inventory, creates a staff member, changes a role, and suspends an account. The suspended account is rejected on its next API call.

## 10. Known gaps and risks to fix before a production launch

| # | Issue | Impact | Location |
| --- | --- | --- | --- |
| 1 | ✅ **Fixed 2026-12-17.** Donor edit used to save any field sent. It now accepts only name, phone and blood group, and the blood group is locked once verified (API and profile UI) | — | `donor.controller.ts`, `donor/profile/page.tsx` |
| 2 | ✅ **Fixed 2026-12-16.** Donor list is staff-only; a donor can only read their own record | — | `donor.routes.ts` |
| 3 | ✅ **Fixed 2026-12-17.** `DELETE /donors/:id` now requires an admin and suspends the donor instead of deleting them | — | `donor.controller.ts` `suspendDonor` |
| 4 | ✅ **Fixed 2026-12-19.** Admin actions (staff, hospital profile, inventory) and `GET /staff` are scoped to the admin's own hospital; staff edit no longer saves arbitrary fields or returns password hashes | — | `auth.middleware.ts`, `staff.controller.ts` |
| 5 | ✅ **Fixed 2026-12-16.** The `auth` middleware returned `402` for a missing user, built a broken message, and re-threw after responding | — | `auth.middleware.ts` |
| 6 | ✅ **Fixed 2026-12-16.** The 56-day rule now also applies when staff record a donation | — | `utils/donor-eligibility.ts` |
| 7 | Verified stock never expires or leaves inventory except through fulfilment or manual removal | Expired blood can be counted as available | inventory design |
| 8 | ✅ **Fixed 2026-12-19.** Tokens used to be kept in `localStorage`. They now live in an httpOnly cookie set by the Next.js proxy, and a `401` signs the user out. Still no refresh or revocation (the API re-checks account status on each call) | — | `app/backend-api/[...path]/route.ts` |
| 9 | There are no automated tests (unit, integration or end-to-end) | Regressions in the transition and inventory logic go unnoticed | both apps |
| 10 | The `services/*.ts` files are empty; all logic lives in the controllers | Harder to test and reuse | `apps/api/src/services` |
| 11 | Docs have drifted: the client README links to `../BloodConnect-api/README.md`, and the API README describes "candidate donors" on requests (that table was dropped) | Onboarding confusion | READMEs |
| 12 | The donor dashboard says "Matches use blood group only", but the filter actually uses component-aware compatibility | Misleading copy | `apps/client/src/app/donor/page.tsx` |

## 11. Success metrics for the MVP pilot

- Time from request creation to the first scheduled donation (median).
- Share of requests fulfilled before `requiredBy`.
- Share of donations that reach `VERIFIED` (vs. `REJECTED`/`EXPIRED`).
- Number of verified donors, and the median time from registration to verification.
- Inventory accuracy: physical count vs. system count at weekly reconciliation.

## 12. Post-MVP roadmap (suggested order)

1. Fix the gaps in §10 (security items 1–6 and 8 first) and add API integration tests for the state machines.
2. Notifications: tell compatible eligible donors when a matching request is created, and remind them before an appointment.
3. Stock-lot tracking with automatic expiry and FIFO deduction.
4. Multi-hospital support: hospital onboarding, cross-hospital request visibility, transfers.
5. Account recovery (password reset, email verification), refresh tokens with httpOnly cookies.
6. Reporting dashboard (the metrics in §11), with CSV export.
