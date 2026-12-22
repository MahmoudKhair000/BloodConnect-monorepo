# AI-Assisted Changes Log

A record of every change made to this repository with an AI assistant. Each
entry says what changed, why, which files it touched, how it was checked, and
what is still open, so the work can be reviewed and traced later.

**How to add an entry**

- Put the newest entry at the top, under [Entries](#entries).
- Use the template below. Keep it short and factual; link to the commit or PR once there is one.
- Record what was verified (typecheck, tests, manual run) and what was *not*.

```markdown
### YYYY-MM-DD — Short title

- **Tool / model:** e.g. Claude Code (Claude Opus 5.5)
- **Request:** what was asked, in one line
- **Changes:**
  - `path/to/file`: what changed
- **Why:** the problem being solved
- **Verification:** what was run or checked, and the result
- **Not verified / follow-ups:** open items, decisions still pending
- **Commit / PR:** hash or link (fill in after committing)
```

---

## Entries

### 2026-12-22 — Arabic / English language switch with RTL

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** add a language switch between Arabic and English, with RTL support and translated messages, for the current content.
- **Changes:**
  - `apps/client/src/i18n/`: `config.ts` (locales, `bc_locale` cookie, boot script that sets `<html lang dir>` before paint), `translate.ts` (`t()`, `message()`, `enumLabel()`, `bloodGroup()`, `dateTime()`/`date()`, `ltr()`, `donationWaitLabel()`), `messages/ar.ts` (Arabic for every UI string, keyed by the English text, plus enum labels), `apiMessages.ts` (Arabic for API error and confirmation messages, exact and pattern matches);
  - `apps/client/src/components/shared/LanguageProvider.tsx`, `LanguageToggle.tsx`; `ThemeToggle.tsx` adds `HeaderControls` (language and theme switches), used in every header;
  - `apps/client/src/app/layout.tsx`: reads the cookie inside `<Suspense>` (Cache Components) and passes the locale to the provider; Noto Sans Arabic font; `globals.css`: Arabic font stack and no letter-spacing in Arabic;
  - every page and shared component under `apps/client/src/app` and `apps/client/src/components`: text goes through `t()`; dates, enums and blood groups use the localized helpers; `ErrorState` translates API messages; directional classes changed to logical ones (`text-start`, `ms-`, `pe-`, `start-0`, `border-e`, `lg:ps-`); the mobile drawer slides in from the right in Arabic; arrow icons flip in RTL; email and phone fields stay left-to-right;
  - `apps/client/README.md`: how languages work and how to add a string.
- **Why:** the client was English-only.
- **Verification:** `tsc --noEmit` and `eslint` clean; `next build` succeeds; Playwright e2e suite 18/18 passed (one dev-mode hydration-timing flake on a first run, which passed when re-run and in a second full run); manual browser check of the built app in Arabic: server-rendered Arabic from the cookie, toggle and reload persistence, RTL sidebar on desktop and mobile, the API's "Wrong email or password" shown in Arabic.
- **Not verified / follow-ups:** the Arabic wording has not been reviewed by a native speaker. The page `<title>`/metadata stays English. API messages not listed in `apiMessages.ts` are shown in English. The unused `RecordPage` component was left untranslated. Since the root layout reads a cookie, pages are no longer served from a fully static shell.
- **Commit / PR:** not committed yet.

### 2026-12-22 — S9 and S10: empty staff lists, JWT hardening

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** fix S9 and S10.
- **Changes:**
  - `apps/api/src/controllers/staff.controller.ts`: `GET /staff` and `GET /staff/hospital/:hid` answer `200` with `[]` instead of `404` for an empty list (S9);
  - `apps/api/src/config/env.ts` (was empty): `JWT_ALGORITHM` (HS256), `MIN_JWT_SECRET_LENGTH` (32), `assertValidEnv()`;
  - `apps/api/src/server.ts`: checks the configuration before loading the app and exits with every problem listed (S10);
  - `apps/api/src/middlewares/auth.middleware.ts`: `jwt.verify` only accepts HS256; `staff.controller.ts`, `donor.controller.ts`: sign with HS256 explicitly (S10);
  - `apps/api/test/`: `config.test.ts` (secret checks; the server exits on a short secret), and in `auth.test.ts` HS512 and `alg: none` tokens are rejected and login tokens are HS256;
  - `apps/api/README.md`, `.env.example`: the 32-character minimum and how to generate a secret; `docs/todo.md`: S9 and S10 moved to Done.
- **Why:** an unpinned algorithm list and an unchecked secret length (S10); a `404` for a normal empty result (S9).
- **Verification:** `pnpm test`: 124 passed; `pnpm test:e2e`: 18 passed (the API starts normally); `pnpm build:api` passes. The local and Docker `.env` secrets are both 64 characters, so they still work.
- **Not verified / follow-ups:** S9 can't happen through the API today (an admin always sees at least themself), so no test reaches it.
- **Commit / PR:** not committed yet.

### 2026-12-22 — CI with GitHub Actions

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** add CI with GitHub Actions.
- **Changes:**
  - `.github/workflows/ci.yml`: on push to `main`, pull requests and by hand; three jobs: lint + build + API test typecheck; API tests with a `postgres:17-alpine` service on port 5435; Playwright tests with the same service, uploading the report and traces on failure. Node 24, pnpm from `packageManager`, pnpm store cached, older runs on the same ref cancelled, read-only token;
  - `apps/client/playwright.config.ts`: on CI, the `github` and `list` reporters plus the HTML report (for the artifact);
  - `README.md`: test scripts and a "Tests and CI" section; `docs/todo.md`: Q1 updated.
- **Why:** run the test suites on every change, not only locally.
- **Verification:** locally: `pnpm lint` and `pnpm build` pass, `pnpm install --frozen-lockfile` is up to date, the workflow parses as YAML, `CI=1 playwright test --list` finds the 18 tests. The suites themselves passed earlier the same day.
- **Not verified / follow-ups:** the workflow has not run on GitHub yet (nothing is pushed), and `actionlint` was not run. Action versions are the latest major tags at the time (checkout v7, setup-node v7, pnpm/action-setup v6, upload-artifact v7). `pnpm-lock.yaml` must be committed with the new dev dependencies or `--frozen-lockfile` fails.
- **Commit / PR:** not committed yet.

### 2026-12-22 — Fix the bugs the tests found (S15–S18)

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** fix the bugs the new tests found.
- **Changes:**
  - `apps/api/src/routes/hospital.routes.ts`: `GET /hospitals/:id/inventory` adds `ownHospital()` (S15);
  - `apps/api/src/controllers/donor.controller.ts`: verification omits `passwordHash` (S16) and answers 404 for an unknown or malformed id; registration validates `bloodGroup` (empty means not provided) and answers 409 for an email already registered (S17);
  - `apps/api/src/middlewares/auth.middleware.ts`: `admin`, `verifier`, `coordinator` and `selfOrAdmin` answer 403 to a signed-in donor, 401 only without a session (S18);
  - `apps/api/test/`: the five `it.fails` tests and the inventory `todo` are now normal tests; added a test for an empty blood group at registration;
  - `apps/api/README.md`, `apps/api/docs/mvp.md`, `docs/todo.md`: inventory route access; S15–S18 moved to Done.
- **Why:** the security gap (S15), the leaked hash (S16) and wrong status codes (S17, S18).
- **Verification:** `pnpm test`: 118 passed, no expected failures left. `pnpm test:e2e`: 18 passed. `tsc` passes for the API and its tests.
- **Not verified / follow-ups:** none for these items.
- **Commit / PR:** not committed yet.

### 2026-12-22 — More API tests; Playwright browser tests

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** carry on with the Q1 tests; use Playwright for the client.
- **Changes:**
  - `apps/api/test/`: `donations.test.ts`, `donor-accounts.test.ts`, `donors.test.ts`, `rate-limits.test.ts`, more fixtures in `helpers.ts`; `e2e-db.ts` (empties and re-seeds `postgres-test` for the browser tests; script `test:e2e:db`);
  - `apps/client/`: `@playwright/test`, `playwright.config.ts` (starts its own API on 4100 and `next dev` on 3100), `e2e/` (session, roles, donor, workflows specs), scripts `test:e2e` and `test:e2e:ui`, Playwright output git-ignored; root script `test:e2e`;
  - docs: client README "Browser tests", client gap C6, `docs/todo.md` (Q1 progress, new gaps S16–S18).
- **Why:** cover the rest of the Q1 list and the client acceptance checklist.
- **Verification:** `pnpm test`: 9 files, 111 passed, 5 expected failures (known bugs), 1 todo. `pnpm test:e2e`: 18 passed, twice in a row. `tsc` passes for the API tests and the client; `eslint` passes for the client.
- **Not verified / follow-ups:** no CI yet. The known bugs (S15–S18) are recorded, not fixed. Browser tests run against `next dev`, not a production build. `next dev` keeps adding an agent-feedback block to `apps/client/AGENTS.md` (from `experimental.agentFeedback` in `next.config.ts`); no feedback was sent.
- **Commit / PR:** not committed yet.

### 2026-12-22 — Q1: test database and first API integration tests

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** decide the test database (Q1) and start the automated tests.
- **Changes:**
  - `compose.yaml`: `postgres-test` service (profile `test`, port 5435, tmpfs storage);
  - `package.json`: `test`, `test:db:up`, `test:db:down`; `apps/api/package.json`: `test`, `test:watch`, `typecheck:test`, dev dependencies `vitest`, `supertest`, `@types/supertest`;
  - `apps/api/vitest.config.ts`, `apps/api/tsconfig.test.json`, `apps/api/test/`: global setup (guard + `prisma migrate deploy`), per-test truncation, fixtures, and tests for auth, permissions, inventory and blood requests (46 tests, 1 `todo`);
  - `apps/api/README.md`: "Tests" section; `docs/todo.md`: Q1 decision closed and progress recorded, new gap S15.
- **Why:** nothing guarded the security and data-integrity fixes from regressions.
- **Verification:** `pnpm test` passes (5 files, 46 tests) against `postgres-test`; `tsc` passes for `src` and for the tests.
- **Not verified / follow-ups:** did not deliberately break code to confirm the tests catch it. Not covered yet: donations, donor account status, registration/verification, rate limits, client, CI. Found S15 (inventory reads not hospital-scoped).
- **Commit / PR:** not committed yet.

### 2026-12-22 — Single hospital: remove `POST /hospitals/new` (S12)

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** decide who may create hospitals; the app will run for one hospital, so remove the create route.
- **Changes:**
  - `apps/api/src/routes/hospital.routes.ts`: removed `POST /hospitals/new` and its TODO; a comment says the seed creates the hospital;
  - `apps/api/src/controllers/hospital.controller.ts`: removed `createHospital`;
  - `apps/api/src/config/openapi.ts`: removed the `/hospitals/new` path and the `HospitalCreate` schema;
  - `apps/api/README.md`, `apps/api/docs/mvp.md`, `docs/mvp.md`: removed the endpoint row; noted that the seed creates the single hospital;
  - `docs/todo.md`: S12 moved to Done and out of "Open decisions" and "Suggested order"; F6 updated.
- **Why:** any hospital admin could create hospitals, and those hospitals could never get staff (new staff join the caller's hospital and `HOSPITAL_ADMIN` can't be created through the API). The client never called the route.
- **Verification:** `tsc --noEmit` in `apps/api` passes; no remaining references outside generated Prisma code.
- **Not verified / follow-ups:** not run against PostgreSQL. The seed holds demo data; a real deployment needs a production seed with the real hospital and first admin. Hospital scoping (`hospitalId`, `ownHospital()`) is kept on purpose.
- **Commit / PR:** not committed yet.

### 2026-12-19 — Commit the pending work

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** commit the changes, with details.
- **Changes:**
  - committed the four pending batches as `a428f0c` on branch `security-hardening-and-donor-status`;
  - filled in the commit hash on the six entries below;
  - `docs/todo.md`: the "commit the pending work" step is checked off.
- **Why:** record where the work landed.
- **Verification:** `git status` was clean after the commit.
- **Not verified / follow-ups:** the branch is not merged or pushed yet.
- **Commit / PR:** this follow-up commit (docs only)

### 2026-12-19 — Close the medium-priority gaps: S5, S6, S7, S8, F1, F2, F3 (+S9 in part)

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** leave testing for later and work through the medium-priority gaps in `docs/todo.md`.
- **Changes:**
  - **S6, raw errors in 500s:**
    - new `apps/api/src/utils/http-errors.ts`: `sendServerError(res, err, message)` logs the method, URL and error, then returns a generic `500`;
    - all five controllers: 28 `catch` blocks that sent `err.message` now call it. The deliberate `409` messages (`RequestActionError`, `DonationConflictError`) are kept;
    - `apps/api/src/middlewares/error.middleware.ts` (was empty): JSON `404` for unknown routes and a last-resort error handler (malformed JSON → `400`, other errors → `sendServerError`). Mounted last in `app.ts`.
  - **S5, email enumeration** (`donor.controller.ts`, `staff.controller.ts`):
    - both logins answer `401 "Wrong email or password"` for an unknown email and for a wrong password;
    - staff login now reads the body safely, answers missing fields with `400`, and refuses an account that is not `ACTIVE` with `403` and `code: ACCOUNT_INACTIVE` / `ACCOUNT_SUSPENDED` (it didn't check status before);
    - donor login: a missing `JWT_SECRET` is now a `500`.
  - **S9, in part:** no `402`s are left. Hospital create with missing fields → `400`; staff create with role `HOSPITAL_ADMIN` → `403`.
  - **S7, patient names** (`blood-request.controller.ts`): `GET /requests` and `GET /requests/:id` omit `patientName` when the caller is a donor. The client type documents this (`lib/bloodconnect.ts`).
  - **F3, fresh session data:**
    - new `GET /me` (`controllers/me.controller.ts`, `routes/me.routes.ts`, mounted in `app.ts`), which returns `{ type, ...account }` without the hash;
    - `AuthProvider.tsx` restores the saved user, then confirms and refreshes it with `/me`; `401`/`403` signs the user out.
  - **S8, token storage** (client):
    - new `src/app/backend-api/[...path]/route.ts` replaces the `next.config.ts` rewrite. It forwards every method to `BLOODCONNECT_API_URL` (read at request time) and adds `Authorization: Bearer` from the httpOnly `bc_session` cookie. On a successful donor login, donor reactivation or staff login, it moves the token from the body into the cookie (`SameSite=Lax`, `Secure` in production, 1 h donor / 3 h staff). It also blocks cross-site writes with `403`, clears the cookie on a `401`, passes the rate-limit headers through, and returns `502` when the API is down;
    - new `src/lib/session.ts` (cookie settings, sign-in paths, cross-site check) and `src/app/session/logout/route.ts` (`POST`, clears the cookie);
    - `lib/apiConfig.ts`: removed `getJWToken` / `setJWToken` / `delJWToken` and the `Authorization` header; a `401` outside sign-in fires `bloodconnect:unauthorized`; added `endSession()`;
    - `AuthProvider.tsx`: `login(user)` takes no token, only a user snapshot is stored, the old `token` key is removed on load, it listens for the unauthorized event, and `logout` is async and clears the cookie;
    - `AuthForm.tsx` no longer expects a token in the response; `lib/auth/api.ts` drops `token` from `AuthResponse` and adds `getCurrentAccount()` / `CurrentAccount`;
    - `DashboardShell.tsx` and `donor/profile/page.tsx` await the async `logout`.
  - **F1, suspend button:** `lib/donors/api.ts` adds `suspendDonor(id)`. `hospital/donors/page.tsx` adds a **Suspend** button for hospital admins on non-suspended donors, a confirmation `Modal`, and a notice with the number of cancelled donations.
  - **F2, 56-day window in pickers:**
    - `lib/bloodconnect.ts` adds `lastDonated` to `Donor`, plus `DONATION_INTERVAL_DAYS`, `getDonorNextEligibleDate` and `formatDonationWaitLabel`;
    - the matching, requests and donations pages show "Donated recently · eligible again on …" and disable those donors.
  - **OpenAPI** (`config/openapi.ts`): new `Session` tag and `/me`; the login responses list `400`/`401`/`403` with codes; the request reads note the `patientName` omission.
  - **Docs:**
    - `docs/todo.md`: moved S5–S8, F1–F3 and part of S9 to Done; narrowed S9 to the `404` on empty staff lists; S13 now explains the route handler's IP limitation; refreshed the run-through checklist and the suggested order;
    - MVP docs: architecture and session sections, gap rows (combined #8, client C1/C2), page table;
    - fixed pre-existing drift in `apps/api/docs/mvp.md`: `GET /requests*` and the inventory read were listed as public, but they require auth (staff for inventory) since 2026-12-16.
- **Why:** these were the 🟠 items in `docs/todo.md`. They cover login responses that revealed registered emails, internal errors sent to clients, patient names visible to donors, a token any injected script could read, and stale session data. On the staff side, there was no suspend button and the pickers still offered donors who can't donate yet.
- **Verification:**
  - `tsc --noEmit` passes for the API and the client; `eslint` passes on every changed client file (the API has no ESLint config);
  - API smoke script (Express app with faked Prisma models, deleted afterwards), 14/14 passed: identical 401s for an unknown email and a wrong password (donor and staff), staff missing fields → 400, suspended staff → 403 `ACCOUNT_SUSPENDED`, `/me` for donor and staff without the hash, `/me` without a token → 401, `patientName` omitted for donors and kept for staff, a DB error → generic 500 with the detail logged;
  - error middleware smoke: malformed JSON → `400` JSON, unknown route → `404` JSON;
  - proxy smoke (the route handlers called directly against a stub upstream), 9/9 passed: the token moved into an httpOnly cookie and stripped from the body (donor and staff, correct Max-Age), body and query forwarded, bearer added from the cookie, cross-site `DELETE` and logout blocked before reaching the API, a `401` clears the cookie, logout clears it, API down → `502`.
- **Not verified / follow-ups:**
  - nothing has run against PostgreSQL or in a real browser (`next dev` / `next build` not run); see the run-through checklist in `docs/todo.md`;
  - everyone has to sign in again once after this change (the old `localStorage` token is discarded);
  - S13: a route handler can't see the client's socket IP, so the registration limit may be shared unless a reverse proxy sets `X-Forwarded-For`;
  - JWTs are still not revocable: logout only removes the cookie;
  - still open: S12 (decision), Q2, D2.
- **Commit / PR:** `a428f0c`

### 2026-12-19 — Refresh docs/todo.md

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** update the to-do list.
- **Changes** (`docs/todo.md`):
  - **Section 0:**
    - added `pnpm install` (new dependency) next to the migration step;
    - added "commit the three pending batches";
    - extended the manual run-through checklist with the 2026-12-19 fixes: hospital scoping, staff create and edit, rate limits, concurrent inventory.
  - **New "Open decisions" table:** S12 (who creates hospitals), D3 (restore cancelled donations?), Q1 (which test database), each with a recommendation.
  - **New "Suggested order" list.**
  - **Security table:** sorted by priority, then size.
    - S6 re-counted: about 20 raw-error `catch` blocks remain; the deliberate 409 messages are excluded.
    - S9 now lists the remaining `402` uses and the `ok: true` 404 exactly.
  - **Other items:**
    - Q1: names the cases to cover.
    - Q5: mentions the repeated lookups of the calling user.
    - Q6: `dist` lacks every change since 2026-12-16.
    - W2: lists the newer behaviour missing from the API README.
    - F6: S2 is done; it now needs the S12 decision.
- **Why:** the list was out of date after the 2026-12-19 fixes, and the open decisions were spread through the item rows.
- **Verification:** re-counted the `err.message` responses and the `402` uses with `grep` across `apps/api/src/controllers`.
- **Not verified / follow-ups:** none; this is a documentation-only change.
- **Commit / PR:** `a428f0c`

### 2026-12-19 — Close the high-priority security gaps: S1, S2 (+S3), S4, D1

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** discuss and solve the highest-priority gaps in `docs/todo.md`.
- **Changes:**
  - **S1, staff mass assignment and hash leaks** (`apps/api/src/controllers/staff.controller.ts`):
    - `editStaffMember` accepts only `firstName`, `lastName` and `email` (validated; a taken email → 409). It used to write any field except `role`/`hospitalId`, including `passwordHash` and `status`.
    - `passwordHash` is no longer returned by staff create, edit, role change or status change; all four used to return it.
    - `addStaffMember` validates the email and the role.
  - **S2 + S3, hospital scoping** (`apps/api/src/middlewares/auth.middleware.ts`, staff and hospital routes):
    - New guards: `ownHospital(param)`, `sameHospitalStaff` and `notSelf`.
    - They apply to: hospital edit; inventory adjust; staff list by hospital; staff member read and edit; staff status and role.
    - `addStaffMember` always creates the member in the admin's hospital; a different `hospitalId` → 403.
    - `GET /staff` returns only the admin's own hospital.
    - Admins can't change their own role or status, so the last admin can't lock everyone out.
  - **S4, rate limiting** (new `apps/api/src/middlewares/rate-limit.middleware.ts`, the `express-rate-limit` 8.7.6 dependency, `app.ts`, donor and staff routes):
    - Staff login, donor login and donor reactivation: 10 failed attempts per IP + email per 15 minutes; successful attempts don't count.
    - Donor registration: 10 per IP per hour.
    - `trust proxy` is set to loopback/link-local/private addresses, so the Next.js proxy's `X-Forwarded-For` is trusted and a direct request from the internet can't spoof it.
  - **D1, inventory race** (`apps/api/src/controllers/hospital.controller.ts`): `adjustHospitalInventory` makes each operation one conditional `updateMany` (increment/decrement plus a `gte` guard) instead of read → compute → write.
  - `apps/api/src/config/openapi.ts`: staff create (`hospitalId` optional, 403/409), staff edit (fields, secured), 429 on both logins.
  - `apps/client/src/app/hospital/staff/page.tsx`: the admin's own row shows "You" instead of role and status controls, which the API now refuses.
  - `docs/todo.md`, `docs/mvp.md`, `apps/api/docs/mvp.md`: S1–S4 and D1 moved to Done; new items S12–S14; endpoint rows and guards updated; G4 and G9 marked fixed.
- **Why:** these were the 🔴 items in `docs/todo.md`: an admin call could overwrite password hashes and responses leaked them; admins could manage other hospitals; logins could be brute-forced; concurrent inventory adjustments could lose updates.
- **Verification:**
  - API and client `tsc --noEmit` pass; `eslint` passes on the staff page.
  - HTTP smoke tests ran against the real Express app with an in-memory fake of Prisma.
    - **S1:** forbidden fields are ignored (only `firstName` stored); no hash in any response; a forbidden-only body or a bad email → 400.
    - **S2:** all 8 cross-hospital actions → 403; an unknown staff id → 404; `GET /staff` returns only H1; staff create without `hospitalId` or with the own one → created in H1; another `hospitalId` → 403; a duplicate email → 409; an invalid role → 400.
    - **Self lock-out:** an admin suspending or demoting themselves → 403.
    - **D1:** two concurrent `REMOVE 3` from 5 → one 200 and one 409, ending at 2. `RESERVE`, `RELEASE` and `ADD` arithmetic correct; over-release → 409.
    - **S4:** failed login attempts 1–10 → 402; attempt 11 → 429; a different email from the same IP is not limited.
- **Not verified / follow-ups:**
  - The D1 test shows the logic is right, but only real PostgreSQL proves the atomicity; nothing ran against a database.
  - Whether the Next.js proxy sends `X-Forwarded-For` is unchecked (S13).
  - `POST /hospitals/new` is still open to any admin (S12, needs a decision).
  - The limiter keeps its counters in memory (S14).
  - During this work a slicing mistake temporarily broke `staff.controller.ts`. It was caught by `tsc`, restored from git and redone, and the final diff was reviewed.
- **Commit / PR:** `a428f0c`

### 2026-12-17 — Add a to-do and security-gap tracker

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** make a file of to-dos and security gaps to focus on later.
- **Changes:**
  - `docs/todo.md` (new): one prioritised list of open work.
    - Items carry a priority (🔴🟠🟢) and a size (S/M/L).
    - Sections: before anything else, security gaps (S1–S10), data integrity (D1–D3), features and UX (F1–F7), code quality and tests (Q1–Q6), docs (W1–W3), and a Done log.
    - It pulls together the open gap rows from the three MVP docs and the follow-ups from earlier changelog entries.
  - `README.md`: links to the new file.
- **Why:** open items were spread across three MVP docs and several changelog entries.
- **Verification:** checked the new items against the code.
  - **Found while checking:** `editStaffMember` saves any field except `role`/`hospitalId` and returns `passwordHash` (S1). Staff login answers an unknown email with a 404 and `ok: true` (S5). Inventory adjustment reads and then writes, so concurrent updates can be lost (D1). About 25 `catch` blocks return the raw `err.message` (S6).
  - **Ruled out:** `editHospital` already accepts only allowed fields.
- **Not verified / follow-ups:** none of the listed items were fixed in this change. S1, S1's sibling S2, S4 and D1 are the suggested next steps.
- **Commit / PR:** `a428f0c`

### 2026-12-17 — Donor deactivation and reactivation; suspension cancels scheduled donations

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** suspending should cancel scheduled donations; add a route to reactivate donors, for staff and for donors; let a donor deactivate their own account.
- **Changes:**
  - **Database:** new `CANCELLED` value on `DonationStatus` and a new `Donation.cancelledAt` column.
    - `apps/api/prisma/schema.prisma`.
    - `apps/api/prisma/migrations/20261217120000_add_donation_cancelled_status/migration.sql` (hand-written).
    - The Prisma client was regenerated.
  - `apps/api/src/controllers/donor.controller.ts`:
    - **Shared status change:** `changeDonorAccountStatus` sets the donor's status. If the new status isn't `ACTIVE`, it also cancels the donor's `SCHEDULED` donations in the same transaction. Collected and later donations are untouched.
    - **`suspendDonor`** now uses it, so suspending cancels scheduled donations.
    - **New `deactivateDonor`** (`PATCH /donors/:id/deactivate`, the donor themself): sets `INACTIVE`.
    - **New `reactivateDonor`** (`PATCH /donors/:id/reactivate`, staff): any staff member can reactivate an `INACTIVE` donor; lifting a suspension needs `HOSPITAL_ADMIN`.
    - **New `reactivateOwnDonorAccount`** (`POST /donors/reactivate`, public, email + password): an inactive donor has no token, so the credentials are checked here instead. It works only on `INACTIVE` accounts, not `SUSPENDED`, and signs the donor in on success.
    - **Login:** returns a 403 with `code: ACCOUNT_INACTIVE` or `ACCOUNT_SUSPENDED`. Token issuing moved into `issueDonorSession`, which login and reactivation share.
  - `apps/api/src/routes/donor.routes.ts`: wired up the three new routes.
  - `apps/api/src/controllers/donation.controller.ts`: added the `cancelledAt` timestamp case.
  - `apps/api/src/controllers/blood-request.controller.ts`: a `CANCELLED` donation no longer blocks accepting the same request again.
  - `apps/api/src/config/openapi.ts`: documented the new routes, the login 403 codes, and that suspension cancels donations.
  - **Client:**
    - `apps/client/src/lib/apiConfig.ts`: new `ApiError` that carries the HTTP status and the API's `code`.
    - `apps/client/src/lib/bloodconnect.ts`: added `CANCELLED` and `cancelledAt` to the types.
    - `apps/client/src/lib/auth/api.ts`, `apps/client/src/lib/donors/api.ts`: new API calls.
    - `apps/client/src/components/shared/AuthForm.tsx`: a deactivated donor signing in is offered **Reactivate my account**. Session setup moved into `finishSignIn`.
    - `apps/client/src/app/donor/profile/page.tsx`: a **Deactivate my account** section, confirmed in the app's `Modal`; it signs the donor out on success.
    - `apps/client/src/app/hospital/donors/page.tsx`: account-status badge, and a **Reactivate** button for staff (suspended donors: admins only).
    - `apps/client/src/app/hospital/donations/page.tsx`: cancelled donations are listed under "Expired and cancelled donations", and the donor picker now leaves out donors who aren't active.
  - `docs/mvp.md`, `apps/api/docs/mvp.md`, `apps/client/docs/mvp.md`: endpoints, donation and account state machines, screens.
- **Why:** a suspended or inactive donor kept scheduled donations; there was no way back from suspension; donors could not pause their account.
- **Verification:**
  - `prisma validate` and `prisma generate` pass. API and client `tsc --noEmit` pass. `eslint` passes on the 8 changed client files.
  - Called the handlers directly with in-memory fakes for `donor`, `donation`, `staffMember` and `$transaction`. Everything behaved as expected:
    - suspend and deactivate each cancel exactly the 2 `SCHEDULED` donations and set `cancelledAt`; the `COLLECTED` one is left alone;
    - login returns `ACCOUNT_INACTIVE` or `ACCOUNT_SUSPENDED`;
    - self-reactivation: a wrong password or unknown email gives the same 401; an inactive account → 200 with a token; already active → 409; suspended → 403;
    - staff reactivation: a coordinator lifting a suspension → 403; an admin → 200; an inactive donor reactivated by a coordinator → 200; an already active donor → 409.
- **Not verified / follow-ups:**
  - **Migration not applied anywhere yet:** run `pnpm db:migrate` (dev) or `pnpm db:deploy`. Nothing was tested against PostgreSQL, and the client screens were not clicked through.
  - **No undo for cancellations:** reactivating does not restore cancelled donations; they have to be booked again.
  - **No suspend button in the UI:** admins can only suspend through `DELETE /donors/:id`.
  - **Email enumeration (not changed):** `POST /donors/login` still answers differently for an unknown email (404) and a wrong password (402), which reveals which emails are registered. `POST /donors/reactivate` deliberately does not.
- **Commit / PR:** `a428f0c`

### 2026-12-17 — Lock verified blood group; DELETE /donors/:id suspends instead of deleting

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** lock a donor's blood group once it is verified, and suspend donors on the DELETE request.
- **Changes:**
  - `apps/api/src/controllers/donor.controller.ts`:
    - `editDonor` accepts only `firstName`, `lastName`, `contactPhone` and `bloodGroup`, with validation. Every other field is ignored, which closes the mass-assignment hole (`verificationStatus`, `status`, `passwordHash`, …).
    - Changing `bloodGroup` on a `VERIFIED` donor returns 409. Re-sending the same value is allowed.
    - The response no longer includes `passwordHash`.
    - Database errors return a generic 500 and are logged on the server.
    - New `suspendDonor`: sets `status = SUSPENDED` and returns 404 or 409 for a missing or already-suspended donor. Records are never hard-deleted, so donation history is kept.
    - `loginDoner` refuses suspended or inactive accounts with 403. Before, it issued a token that every other endpoint then rejected.
  - `apps/api/src/routes/donor.routes.ts`: `DELETE /donors/:id` → `auth, admin, suspendDonor`.
  - `apps/api/src/config/openapi.ts`: documented the editable fields, the 409 lock, and the suspend behaviour, and marked both routes as secured.
  - `apps/client/src/app/donor/profile/page.tsx`: the blood group select is disabled once the donor is `VERIFIED`, with a hint, and `bloodGroup` is left out of the save request. Without this, a verified donor saving their name would get the new 409.
  - `apps/client/src/lib/donors/api.ts`: `UpdateDonorData.bloodGroup` is now optional.
  - `docs/mvp.md`, `apps/api/docs/mvp.md`, `apps/client/docs/mvp.md`:
    - marked G1, G3 and C0 (combined 1 and 3) as fixed;
    - marked G2 and G4 (combined 2) as fixed, since the 2026-12-16 route-guard change had already closed them;
    - updated the donor endpoint rows and the guards row.
  - **Correction:** the 2026-12-16 `selfOrAdmin` rename entry says `apps/api/docs/mvp.md` was updated, but that doc edit was lost before commit (probably overwritten by an editor buffer). It has now been applied.
- **Why:** donors could change their own verified blood group or verification status; the DELETE route was broken; a suspended donor could still get a login token.
- **Verification:**
  - API and client `tsc --noEmit` pass; `eslint` passes on the changed client files.
  - Called `editDonor` and `suspendDonor` directly with an in-memory fake of `prisma.donor`. These behaved as expected:
    - changing a verified group returns 409; the same group plus a name change returns 200;
    - a body with only forbidden fields returns 400; mixed fields write only `{lastName}`;
    - a pending donor can set a group;
    - an invalid group, an empty name or a bad id returns 400;
    - suspend returns 200, then 409 when repeated, and 404 for a missing donor.
- **Not verified / follow-ups:**
  - Not tested against a real database or through HTTP, because no PostgreSQL was running. The login 403 and the profile UI were not exercised.
  - Suspending a donor does not cancel their `SCHEDULED` donations. Decide whether it should.
  - There is no way to reactivate a suspended donor yet (staff have `PUT /staff/status/...`; donors have no equivalent).
  - Only admins can suspend a donor. Donors cannot close their own account.
- **Commit / PR:** `a428f0c`

### 2026-12-16 — Fix auth middleware bugs and enforce the 56-day rule for staff bookings

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** fix the auth middleware bugs and add the missing 56-day check.
- **Changes:**
  - `apps/api/src/middlewares/auth.middleware.ts`:
    - `auth` now returns 401 for a missing, malformed, wrongly signed or expired token, for a token without an `id` or with an unknown `type`, and for a deleted account (was 402 or 403, or hung with no response).
    - An inactive or suspended account gets 403 with a correct message (`toLowerCase()` was not being called).
    - A database failure gets a generic 500; the detail is logged on the server, not sent to the client.
    - Removed the `throw err` that ran after a response had already been sent.
    - `next()` now runs outside the `try`, so errors from later handlers are no longer reported as auth failures.
    - `selfOrAdmin`, `admin`, `verifier` and `coordinator` no longer crash when no session is set (they used to read fields from `undefined`, giving a 500 instead of a 401).
  - `apps/api/src/utils/donor-eligibility.ts` (new): `DONATION_ELIGIBILITY_INTERVAL_DAYS`, `isEligibleToDonate` and `getNextEligibleDonationDate`.
  - `apps/api/src/controllers/blood-request.controller.ts`: `acceptRequest` uses the shared check, and now returns a separate message that gives the next eligible date.
  - `apps/api/src/controllers/donation.controller.ts`: `createDonation` now refuses donors inside the 56-day window (409, with the next eligible date).
  - `docs/mvp.md`, `apps/api/docs/mvp.md`: marked these gaps as fixed and updated the eligibility rule.
- **Why:** wrong status codes and messages; a possible crash from responding twice; staff could book a donor who wasn't eligible yet.
- **Verification:**
  - `tsc --noEmit` passes.
  - Ran the real Express app with a smoke script against `GET /donors`. These cases returned 401: no token, a garbage token, a wrong secret, an expired token (with the "Session expired" message), a missing `type`, and an unknown `type`. With the database unreachable it returned a 500 with a generic message.
- **Not verified / follow-ups:**
  - Not tested against a live database. Not tested: the deleted-account 401, the suspended-account 403, or either 56-day path.
  - The client was not changed. The hospital matching and request pages don't filter by `lastDonated`, so staff can still pick an ineligible donor and will now see the 409 message. A client-side filter would be better.
  - Invalid tokens now get 401 instead of 403. The client only shows the message, so nothing depends on this, but it is a behaviour change.
- **Commit / PR:** `b4072bd` (branch `mvp-docs-and-api-security`)

### 2026-12-16 — Add the AI changelog (backfilled)

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** add a documentation file just for the changes made with AI.
- **Changes:**
  - `docs/ai-changelog.md` (new): how to add an entry, the entry template, and entries for the earlier changes from today.
  - `README.md`: added a link to the changelog in the "MVP documentation" section.
- **Why:** to keep a reviewable record of AI-assisted work.
- **Verification:** checked that the links resolve to existing files.
- **Not verified / follow-ups:** this entry was added afterwards, when every edit became required to have one.
- **Commit / PR:** "Add MVP documentation and AI changelog" (branch `mvp-docs-and-api-security`)

### 2026-12-16 — Rename `ownerOrAdmin` guard to `selfOrAdmin`

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** rename the `ownerOrAdmin` middleware to `selfOrAdmin`.
- **Changes:**
  - `apps/api/src/middlewares/auth.middleware.ts`: renamed the export.
  - `apps/api/docs/mvp.md`: updated the guards list, and the `DELETE /donors/:id` row (now `auth, admin`).
- **Why:** the name now matches the new `selfOrStaff` guard.
- **Verification:** `tsc --noEmit` passes; no remaining references in `src/`.
- **Not verified / follow-ups:** no route uses `selfOrAdmin` now. It only accepts staff sessions, so "self" never matches a donor. `apps/api/dist/` still has the old name until the next `pnpm build:api`.
- **Commit / PR:** `b4072bd` (branch `mvp-docs-and-api-security`)

### 2026-12-16 — Add auth guards to API routes (security gaps, part 1)

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** close the known API security gaps, starting with the auth middleware in the route files.
- **Changes:**
  - `apps/api/src/middlewares/auth.middleware.ts`: added `staff` (any signed-in staff member) and `selfOrStaff` (the donor's own `:id`, or any staff member).
  - `apps/api/src/routes/donor.routes.ts`: `GET /donors` → `auth, staff`; `GET /donors/:id` → `auth, selfOrStaff`; `PATCH /donors/:id/verification-status` → `auth, staff`; `DELETE /donors/:id` → `auth, admin` (previously had no `auth`).
  - `apps/api/src/routes/staff.routes.ts`: `GET /staff` → `auth, admin` (was public).
  - `apps/api/src/routes/blood-request.routes.ts`: `GET /requests` and `GET /requests/:id` → `auth` (were public and exposed patient names).
  - `apps/api/src/routes/hospital.routes.ts`: `GET /hospitals/:id/inventory` → `auth, staff` (was public).
  - `apps/api/src/config/openapi.ts`: marked these routes as secured in Swagger.
- **Why:** donors could read every donor's personal data; staff lists, patient names and inventory were public; the DELETE route skipped auth.
- **Verification:** `tsc --noEmit` passes. Checked that every client caller of these endpoints is already behind sign-in (`PortalGuard`).
- **Not verified / follow-ups:**
  - Not run against a live API or database; the 401/403 responses are untested.
  - Still to do:
    - the `editDonor` mass-assignment bug;
    - `DELETE /donors/:id` still calls `editDonor`;
    - admins can act on other hospitals;
    - bugs in the `auth` middleware (402 status, `toLowerCase` message, re-throw after responding);
    - the 56-day check in `createDonation`;
    - rate limiting on login and registration.
- **Commit / PR:** `b4072bd` (branch `mvp-docs-and-api-security`)

### 2026-12-16 — MVP documentation for API, client and combined platform

- **Tool / model:** Claude Code (Claude Opus 5.5)
- **Request:** write MVP documentation for each app and for the combined product.
- **Changes:**
  - `docs/mvp.md`: combined platform spec (scope, roles, workflows, business rules, acceptance checklist, known gaps, roadmap).
  - `apps/api/docs/mvp.md`: API spec (auth model, permission matrix, endpoints, state machines, gaps G1–G10).
  - `apps/client/docs/mvp.md`: client spec (screens, cross-cutting behaviour, acceptance criteria, gaps C0–C7).
  - `README.md`: added an "MVP documentation" section that links to all three.
- **Why:** there was no single description of the MVP scope, the rules or the known risks.
- **Verification:** the content was checked against the source code (routes, controllers, Prisma schema, client pages).
- **Not verified / follow-ups:** the docs describe the code as of this date; update them when behaviour changes.
- **Commit / PR:** "Add MVP documentation and AI changelog" (branch `mvp-docs-and-api-security`)
