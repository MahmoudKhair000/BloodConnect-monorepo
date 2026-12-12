# BloodConnect Client

The Next.js frontend for donor and hospital staff workflows.

## Run locally

1. Start the Express API and PostgreSQL database using the [API setup guide](../BloodConnect-api/README.md).
2. Install and start this app:

   ```powershell
   pnpm install
   pnpm dev
   ```

3. Open `http://localhost:3000`.

The frontend proxies `/backend-api/*` to `http://localhost:4000` by default, so browser requests stay same-origin. Set `BLOODCONNECT_API_URL` in `.env.local` to override the API origin.

The appearance toggle follows the operating-system theme on first visit and remembers the selected light or dark mode.

## Current API-backed workflows

- Donor registration and login, donor profile display, and blood-request browsing by exact blood group.
- Hospital staff login, hospital profile display/update, staff listing, and blood-request listing/creation/status transitions.
- Blood-group-compatible donor matching for hospital requests.
- Hospital inventory viewing and hospital-admin inventory adjustments.
- Scheduled, collected, verified, rejected, and expired donation workflows.
- Donor donation history and editable donor profile details.
- Donor registration review, with verification/rejection actions for authorized staff.
