# BloodConnect — To-Dos and Security Gaps

The single list of open work. Pick items from here, and when one is done:

1. move it to [Done](#done) with the date (keep it short);
2. add an entry to [`ai-changelog.md`](ai-changelog.md) if the work was done with AI;
3. update the matching gap row in the MVP docs ([combined](mvp.md) §10, [API](../apps/api/docs/mvp.md) §9, [client](../apps/client/docs/mvp.md) §7).

**Priority:** 🔴 high (security or data integrity, do first) · 🟠 medium · 🟢 low.
**Size:** S (under an hour) · M (a few hours) · L (a day or more).

_Last reviewed: 2026-12-19._

---

## 0. Before anything else

- [ ] 🔴 **S** **Install and migrate.** Run `pnpm install` (`express-rate-limit` is a new API dependency), then apply the pending migration `20261217120000_add_donation_cancelled_status` with `pnpm db:migrate` (dev) or `pnpm db:deploy`. The API code already uses `CANCELLED` and `cancelledAt`.
- [ ] 🔴 **S** **Commit the pending work.** Four batches are uncommitted: the blood-group lock (2026-12-17), donor deactivation/reactivation (2026-12-17), the high-priority security fixes (2026-12-19) and the medium-priority fixes (2026-12-19).
- [ ] 🔴 **S** **Manual run-through against the seeded database.** Nothing since 2026-12-16 has been tested against PostgreSQL or clicked through in the browser; so far there have only been typechecks and tests with an in-memory database fake. Check:
  - [ ] route guards, and the auth middleware status codes (401/403);
  - [ ] the 56-day rule (donor accept and staff booking);
  - [ ] the blood-group lock (API + profile page);
  - [ ] suspend, deactivate and both reactivation paths; cancelled donations showing in the UI;
  - [ ] hospital scoping: an admin gets 403 on another hospital's staff, profile and inventory; the "You" row on the Staff page;
  - [ ] staff create and edit (only allowed fields; a duplicate email → 409);
  - [ ] rate limits: the 11th failed login → 429 (and check `req.ip` for S13);
  - [ ] inventory adjustments, including two at once on the same row;
  - [ ] the cookie session: sign in and out as donor and staff, check the token is not in `localStorage` or any response body, an expired session signs you out, and `GET /me` refreshes a blood group changed by staff;
  - [ ] login errors are identical for an unknown email and a wrong password; donors don't receive `patientName`;
  - [ ] the Suspend button (admin only) and the "eligible again on …" labels in the three pickers.

### Open decisions

| ID | Question | Options | Recommendation |
| --- | --- | --- | --- |
| S12 | Who may create hospitals? | Platform-level role · seed/CLI only · leave open to any admin | Seed/CLI only for the MVP; remove `POST /hospitals/new` |
| D3 | Restore cancelled donations when a donor is reactivated? | No (current) · yes, remember what was cancelled | Keep "no" unless staff ask for it |
| Q1 | Test database for integration tests? | Second Compose service · separate schema on the dev DB | Second Compose service (`postgres-test`) |

### Suggested order

1. Everything in this section.
2. 🔴 Q1: tests for the state machines, inventory and permissions, so the fixes so far stay fixed.
3. 🟠 S12 once decided (small).
4. 🟠 Q2 (move logic into services), best done together with Q1.
5. 🟠 D2 (stock expiry), the largest remaining item.

## 1. Security gaps

Sorted by priority, then size. IDs are kept stable; fixed IDs (S1–S8, S11) are in [Done](#done) or were ruled out.

| ID | Pri | Size | Gap | Where | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| S12 | 🟠 | S | **Who may create hospitals?** `POST /hospitals/new` is open to any hospital admin, and creating a hospital is cross-hospital by nature (S2 could not scope it). | `hospital.routes.ts` | Decide: a platform-level role (e.g. `PLATFORM_ADMIN`), seed/CLI only, or remove the route for the MVP. |
| S9 | 🟢 | S | **Remaining status-code oddities.** The `402`s and the `404 ok: true` login answer are fixed (2026-12-19). Left: `GET /staff` and `GET /staff/hospital/:hid` answer an empty list with `404` instead of `200 []`. | `staff.controller.ts` | Return `200` with an empty array. |
| S10 | 🟢 | S | The JWT algorithm isn't pinned, and there's no check that `JWT_SECRET` is long enough. | `auth.middleware.ts`, `config/env.ts` | Pass `{ algorithms: ['HS256'] }` to `jwt.verify`; refuse to start with a missing or short secret. |
| S13 | 🟢 | S | **Check that the rate limits see real client IPs.** The API trusts `X-Forwarded-For` from loopback and private addresses. The `/backend-api` route handler forwards the incoming `X-Forwarded-For` when there is one (behind a reverse proxy), but a route handler can't see the socket IP, so with direct browser → Next traffic every user shares the Next server's IP. Sign-in limits are keyed per email too, so they still work; registration would be limited for everyone together. | `app.ts`, `rate-limit.middleware.ts`, `app/backend-api/[...path]/route.ts` | Log `req.ip` behind `next dev` and in Docker. If it's always the proxy, put a reverse proxy (nginx, Caddy, the host's load balancer) in front of Next that sets `X-Forwarded-For`. |
| S14 | 🟢 | S | **The rate-limit counters live in memory,** so they reset on restart and aren't shared between API instances. | `rate-limit.middleware.ts` | Fine for one instance. With more than one, use a shared store (e.g. Redis). |

## 2. Data integrity

| ID | Pri | Size | Item | Where | Suggested fix |
| --- | --- | --- | --- | --- | --- |
| D2 | 🟠 | L | **Stock never expires.** Verified units stay "available" forever unless used or removed by hand. | inventory design | Add a stock-lot table with `expiresAt`, a scheduled expiry job, and first-in-first-out deduction. |
| D3 | 🟢 | S | Cancelled donations are not restored when a donor is reactivated. A deliberate choice; see [Open decisions](#open-decisions). | `donor.controller.ts` | If wanted, store which donations the deactivation cancelled. |

## 3. Features and UX

| ID | Pri | Size | Item | Where |
| --- | --- | --- | --- | --- |
| F4 | 🟢 | M | Notifications (email or SMS) to compatible, eligible donors when a matching request is created. `nodemailer` is installed but unused. | API |
| F5 | 🟢 | M | Account recovery: password reset and email verification. | API + client |
| F6 | 🟢 | L | Multi-hospital support: hospital onboarding, cross-hospital request visibility, transfers. Hospital scoping (S2) is done; needs the S12 decision first. | API + client |
| F7 | 🟢 | M | A reporting dashboard for the pilot metrics in [mvp.md §11](mvp.md), with CSV export. | client |

## 4. Code quality and tests

| ID | Pri | Size | Item | Where |
| --- | --- | --- | --- | --- |
| Q1 | 🔴 | L | **No automated tests.** Start with API integration tests against a test database, covering the state machines (requests, donations, donor account status), inventory arithmetic (including concurrent adjustments), the permission matrix (hospital scoping, `notSelf`) and the rate limits. The throwaway smoke scripts run for each change on 2026-12-16 to 19 are a good list of cases. Then add Playwright smoke tests for the client acceptance checklist. See [Open decisions](#open-decisions) for the test database. | both apps |
| Q2 | 🟠 | M | **All logic is in the controllers;** `services/*.ts` are empty files. Move the state machines and eligibility rules into services so they can be tested. | `apps/api/src` |
| Q3 | 🟢 | M | The compatibility tables are duplicated in the API and the client. Move them to a shared workspace package (`packages/domain`) or serve them from the API. | `blood-compatibility.ts`, `bloodconnect.ts` |
| Q4 | 🟢 | M | Very large page components: `hospital/requests` (about 1.2k lines) and `hospital/donations` (about 750). Split out the list, detail and modal parts. | client |
| Q5 | 🟢 | S | Remove the leftover `tempMethod` export. Have `auth` put the loaded user on `res.locals`, so `owner`, `admin`, the hospital-scope guards and `getCallerHospitalId` don't query the database for the same user again (a staff admin request can look the caller up 3–4 times). | `donor.controller.ts`, `auth.middleware.ts`, `staff.controller.ts` |
| Q6 | 🟢 | S | `apps/api/dist/` is stale: it still has `ownerOrAdmin` and none of the changes since 2026-12-16. Rebuild it with `pnpm build:api` before running `pnpm start:api`; it's gitignored. | — |

## 5. Documentation

| ID | Pri | Size | Item |
| --- | --- | --- | --- |
| W1 | 🟢 | S | The client README links to `../BloodConnect-api/README.md`, the path from before the monorepo. Point it to `../api/README.md`, and change "exact blood group" to "compatible". |
| W2 | 🟢 | S | The API README is out of date: it still describes "candidate donors" on requests (that table was dropped), the old `DELETE /donors/:id` behaviour and the old route access. It also lacks the deactivate/reactivate routes, hospital scoping, rate limits and the `CANCELLED` donation status. Sync it with `apps/api/docs/mvp.md`. |
| W3 | 🟢 | S | The donor dashboard says "Matches use blood group only", but the filter uses component-aware compatibility (client gap C3). |

---

## Done

| Date | Item |
| --- | --- |
| 2026-12-19 | S8: the JWT lives in an httpOnly `bc_session` cookie set by the `/backend-api` route handler (replaces the rewrite); browser code never sees it; cross-site writes blocked; a 401 signs the user out; `POST /session/logout` |
| 2026-12-19 | F3: `GET /me`; the client confirms the session and refreshes the saved user on load |
| 2026-12-19 | S6: 500s log the detail and return a generic message (`sendServerError`); JSON 404 and error handler mounted (malformed JSON → 400) |
| 2026-12-19 | S5: both logins answer `401 "Wrong email or password"` for an unknown email and a wrong password; staff login refuses inactive/suspended accounts with codes |
| 2026-12-19 | S7: `patientName` left out of request responses for donors |
| 2026-12-19 | S9 (part): no `402`s left; hospital create → 400, staff create as `HOSPITAL_ADMIN` → 403 |
| 2026-12-19 | F1: Suspend button for hospital admins on the Donors page (Modal confirm, reports cancelled donations) |
| 2026-12-19 | F2: donors inside the 56-day window are shown as "eligible again on …" and can't be picked in the matching, request and donation pickers |
| 2026-12-19 | S1: staff edit accepts only `firstName`, `lastName` and `email`; `passwordHash` removed from every staff response (create, edit, role, status) |
| 2026-12-19 | S2 + S3: admins can only act on their own hospital (`ownHospital`, `sameHospitalStaff` guards); new staff join the admin's hospital; `GET /staff` scoped; admins can't change their own role or status |
| 2026-12-19 | S4: rate limits on login (staff and donor), donor reactivation (10 failures / 15 min per IP + email) and registration (10 / hour per IP) |
| 2026-12-19 | D1: inventory adjustments are one conditional `UPDATE` each (no lost updates) |
| 2026-12-17 | Donor deactivation and reactivation (staff and self); suspending or deactivating cancels scheduled donations |
| 2026-12-17 | `DELETE /donors/:id` suspends instead of deleting (admin only) |
| 2026-12-17 | Donor edit accepts only allowed fields; blood group locked once verified (API + profile UI) |
| 2026-12-17 | Donor login refuses suspended/inactive accounts, with machine-readable codes |
| 2026-12-16 | 56-day eligibility enforced for staff bookings (`createDonation`) |
| 2026-12-16 | Auth middleware: correct 401/403/500, no re-throw after responding, null-safe role guards |
| 2026-12-16 | Route guards: donor list and read, staff list, request reads, inventory reads |
