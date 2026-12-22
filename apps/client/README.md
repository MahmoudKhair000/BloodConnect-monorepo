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

## Languages (English / Arabic)

Every header has a language switch (English ⇄ العربية). Arabic renders right-to-left.

- The choice is kept in the `bc_locale` cookie. The root layout reads it, so the server renders the chosen language. An inline script sets `<html lang dir>` before the first paint.
- UI text goes through `useI18n().t('English text')` ([src/components/shared/LanguageProvider.tsx](src/components/shared/LanguageProvider.tsx)). Keys are the English strings. `t()` only accepts keys that exist in [src/i18n/messages/ar.ts](src/i18n/messages/ar.ts), so **a new string must get an Arabic entry before it type-checks**. Use `{name}` placeholders for values: `t('Welcome, {name}', { name })`.
- API messages arrive in English. `ErrorState` and `message()` translate them using [src/i18n/apiMessages.ts](src/i18n/apiMessages.ts), which matches exact messages and patterns for the dynamic ones. Unknown messages are shown as sent.
- Use `enumLabel()`, `bloodGroup()`, `dateTime()` / `date()` and `donationWaitLabel()` from `useI18n()` instead of the plain formatters in `lib/bloodconnect.ts`. In Arabic, `bloodGroup()` and `ltr()` wrap left-to-right text (A+, phone numbers, emails) so it keeps its order.
- For layout, use logical Tailwind classes (`ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`, `border-e`) instead of `ml-`/`pl-`/`left-`/`text-left`. Flip directional icons with `rtl:-scale-x-100`.

## Current API-backed workflows

- Donor registration and login, donor profile display, and blood-request browsing by exact blood group.
- Hospital staff login, hospital profile display/update, staff listing, and blood-request listing/creation/status transitions.
- Blood-group-compatible donor matching for hospital requests.
- Hospital inventory viewing and hospital-admin inventory adjustments.
- Scheduled, collected, verified, rejected, and expired donation workflows.
- Donor donation history and editable donor profile details.
- Donor registration review, with verification/rejection actions for authorized staff.
