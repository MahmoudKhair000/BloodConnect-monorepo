# BloodConnect Client — MVP Specification

> Package `bloodconnect-client` · Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · lucide-react
> Combined product spec: [docs/mvp.md](../../../docs/mvp.md) · API: [apps/api/docs/mvp.md](../../api/docs/mvp.md)

---

## 1. Purpose

The client is the only user-facing surface of BloodConnect. It has two
portals in one app:

- **Donor portal** (`/donor/*`): register, see compatible open requests, accept one, track donations, keep a profile.
- **Hospital workspace** (`/hospital/*`): run requests, match donors, record and verify donations, manage inventory, the hospital profile and staff.

The client holds no business data of its own. Every action is an API call, and
the API re-checks every rule. The client mirrors the compatibility rules
(`src/lib/bloodconnect.ts`) only to filter lists and show what a user can do.

## 2. MVP screens

### Public
| Route | Purpose |
| --- | --- |
| `/` | Landing page: what BloodConnect is, with entry points to donor sign-up, donor sign-in and staff sign-in |
| `/donor/register` | Donor sign-up form (name, email, password, phone, optional blood group) |
| `/donor/login` | Donor sign-in |
| `/hospital/login` | Staff sign-in |

### Donor portal (needs a `donor` session)
| Route | Nav label | MVP behaviour |
| --- | --- | --- |
| `/donor` | Overview | Welcome card with blood group; counters for *open requests* and *requests matching you*; top 5 compatible pending requests |
| `/donor/donate` | Blood requests | Compatible pending requests (patient name hidden); **Accept** books a scheduled donation; API errors are shown inline (not verified, ineligible, already accepted) |
| `/donor/history` | Donation history | The donor's donations with status and timestamps |
| `/donor/profile` | Profile | Loads the donor fresh from the API; edit name, phone and blood group; verification status is read-only |

### Hospital workspace (needs a `staffMember` session)
| Route | Nav label | Who | MVP behaviour |
| --- | --- | --- | --- |
| `/hospital/dashboard` | Overview | all staff | Counts of all, pending, fulfilled and cancelled requests; recent requests |
| `/hospital/requests` | Requisitions | all staff (status actions by role) | Create and edit requests; *Pending* vs *Fulfilled & cancelled* lists; fulfil or cancel; linked donations per request; record a donation for an eligible donor |
| `/hospital/matching` | Request candidates | all staff | For each pending request: compatible verified donors plus current matching stock; schedule a donation for a candidate |
| `/hospital/donations` | Donations | all staff; verify/reject/expire for verifier or admin only | Donations grouped by status; record a donation; move it through collected → verified, rejected or expired; set the expiry date |
| `/hospital/donors` | Donors | review actions for verifier or admin only | *Pending registrations* queue with verify/reject (and blood-group confirmation); list of other donors |
| `/hospital/inventory` | Inventory | view: all staff; adjust: admin | Blood group × component grid of available and reserved units; add, remove, reserve and release |
| `/hospital/account` | Hospital profile | edit: admin | Hospital name, city and phone |
| `/hospital/staff` | Staff | admin only (hidden in nav for others) | List staff; add a staff member; change role; activate, inactivate or suspend |

## 3. Cross-cutting behaviour

| Concern | MVP implementation |
| --- | --- |
| **API access** | `lib/apiConfig.ts` `apiRequest()` calls `/backend-api/*`, which `next.config.ts` rewrites to `BLOODCONNECT_API_URL` (default `http://localhost:4000`). Because requests are same-origin, the API needs no CORS. |
| **Response handling** | Unwraps `{ ok, data }`. A non-2xx response or `ok: false` throws an `Error` carrying the API's `message`, which pages show through `ErrorState`. |
| **Session** | `AuthProvider` keeps `token` and `user` in `localStorage`, restores them on load, and exposes `login` and `logout`. |
| **Route protection** | `PortalGuard` in `donor/layout.tsx` and `hospital/layout.tsx` shows a "Sign in to continue" card when the session is missing or is the wrong account type. |
| **Role-aware UI** | Pages check `user.role` (`HOSPITAL_ADMIN`, `MEDICAL_VERIFIER`) to hide or disable actions. This only affects display; the API enforces the real permissions. |
| **Layout** | `DashboardShell`: sidebar with top and bottom groups, a mobile hamburger menu, the user's initials and sign-out. |
| **Theme** | `ThemeProvider` + `ThemeToggle`: follows the OS on first visit, then remembers the user's choice. |
| **PWA basics** | `manifest.ts`, dynamic icons at `icons/[size]`, `apple-icon.tsx`. |
| **Feedback states** | `LoadingState` and `ErrorState` on every data-backed page; `Modal` for forms; `StatusBadge`, `BloodGroupPill` and `MetricCard` UI primitives. |

## 4. Code layout

```
src/
  app/                    Routes (App Router); donor/ and hospital/ each have a guarded layout
  components/shared/      AuthProvider, PortalGuard, DashboardShell, AuthForm, RequestForm,
                          BloodRequestTable, RecordPage, ApiState, Theme*, Brand*
  components/ui/          Modal, StatusBadge, BloodGroupPill, MetricCard
  lib/apiConfig.ts        fetch wrapper + token storage
  lib/bloodconnect.ts     shared types, compatibility tables, formatters
  lib/{auth,donors,donations,hospitals,requests,staff}/api.ts   typed API calls
```

## 5. Configuration

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `BLOODCONNECT_API_URL` | `.env.local`, or a Docker build arg plus a runtime env var | `http://localhost:4000` | Target of the `/backend-api` proxy |

- Dev: `pnpm dev:client` → http://localhost:3000
- Build: `pnpm build:client` (standalone output traced from the monorepo root)
- Lint: `pnpm lint`
- Docker: `apps/client/Dockerfile`; Compose starts it after the API health check passes.

## 6. Client acceptance criteria

- [ ] Each route in §2 renders a loading state, then data or a readable error. None crash on API failure.
- [ ] Visiting a donor route as staff, a staff route as a donor, or either signed out shows the sign-in prompt.
- [ ] After login, the user lands in the correct portal. Reloading keeps the session. Sign-out clears it.
- [ ] A donor only sees requests compatible with their blood group and the request's component. A donor with no blood group sees none.
- [ ] Coordinators do not see verify, reject or expire actions. Non-admins do not see the Staff page or inventory adjustment controls.
- [ ] Every create or update refreshes the affected list without a full page reload.
- [ ] The layout works at 360 px width (mobile menu) and on desktop, in both light and dark themes.
- [ ] `pnpm lint` and `pnpm build:client` pass.

## 7. Known client gaps

| ID | Gap | Suggested fix |
| --- | --- | --- |
| C0 | The profile form lets a donor change their **own blood group** after a verifier has confirmed it, and the API accepts the change (API gap G1) | Make blood group read-only once the donor is `VERIFIED`, or send the donor back to `PENDING` when it changes |
| C1 | The JWT is stored in `localStorage` (readable by any injected script). There is no handling of expiry: an expired token only shows up as API errors. | Move to an httpOnly cookie set by a Next.js route handler; on `401`/`403`, sign out and redirect to login |
| C2 | The cached `user` snapshot goes stale: the overview and request pages filter on the blood group saved at login, so a group confirmed by staff only takes effect after signing in again (the profile page does re-fetch) | Re-fetch `/donors/:id` (or a `/me` endpoint) when the app loads |
| C3 | Donor dashboard copy says "Matches use blood group only", but the filter uses component-aware compatibility | Fix the copy |
| C4 | `README.md` links to `../BloodConnect-api/README.md` (the path from before the monorepo) and describes donor browsing as "exact blood group" | Point to `../api/README.md` and update the description |
| C5 | Large page components (`hospital/requests` ~1.2k lines, `hospital/donations` ~750 lines) | Extract the list, detail and modal sub-components |
| C6 | No client tests | Add Playwright smoke tests for the §6 checklist against the seeded stack |
| C7 | Compatibility tables are duplicated in the API and the client | Serve them from an API endpoint, or move them to a shared workspace package (`packages/domain`) |
