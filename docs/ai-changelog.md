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
