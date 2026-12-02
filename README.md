# EventSphere Ticketing

COMP60010 ECDWA2 pilot. The Vite single-page app uses vanilla JavaScript and Tailwind CSS. The Express mock API uses synthetic seed records.

## Run locally

Use Node.js 22 or later. Run these commands from the repository root.

```powershell
npm install
Copy-Item frontend/.env.example frontend/.env
npm run dev
```

Open the Local URL printed by Vite. The API runs at `http://localhost:4000`. Choose a demo role on the sign-in page. Use **Sign out** to switch roles. `npm run mock` starts just the API.

Organisers can create events and change the capacity of events they own. Enter event times in your local time. The API stores ISO timestamps and prices in pence, and the UI displays event times in the UK time zone. The mock confirms reservations immediately and issues one ticket per place about three seconds later. Venue staff can enter a ticket ID to mark it as used. Issued tickets appear under Active tickets, and used tickets appear in Ticket History.

Last Seat Test Night starts with one place left. Ask for two tickets to see the sold-out response. Open `#/reservations/RES-50001` as Sarah Jenkins to see the ownership error for another attendee’s reservation.

To check event ownership, sign in as David Vance, open `#/organiser/edit/EVT-C401` for Community Choir Evening, and save a capacity change. The mock returns 403 because another organiser owns that event.

To exercise the retry card, set `$env:MOCK_FAIL_MODE = 'unavailable'` for HTTP 503 or `$env:MOCK_FAIL_MODE = 'timeout'` for HTTP 504 before launching the mock. Both flags affect reservation creation. Clear the flag with `Remove-Item Env:MOCK_FAIL_MODE` and restart the mock to allow new reservations.

## Tests

```powershell
npm test
npx playwright install chromium
npm run test:e2e
```

Vitest covers request deadlines, retry rules, error parsing, Cognito roles, and event form validation. Playwright starts a fresh mock API on port 4401 and Vite on port 5217, independently of the regular dev servers. It exercises event management, capacity and ownership errors, reservation and issuance, ticket validation and reuse, and the 375px-wide layouts.

## Build and preview

```powershell
npm run build
npm run preview
```

Vite writes the static bundle to `frontend/dist/`. Keep the mock API running in a separate terminal to preview a mock build. For S3 and CloudFront, set the API URL and Cognito values before building, then upload the contents of `frontend/dist/`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API origin or base URL before `/v1`. |
| `VITE_AUTH_MODE` | `mock` for local demo roles or `cognito` for Cognito sign-in. |
| `VITE_COGNITO_AUTHORITY` | Cognito user pool issuer URL used for OIDC discovery. |
| `VITE_COGNITO_CLIENT_ID` | Public Cognito app client ID. Enable authorization code flow with PKCE and the `openid` and `profile` scopes. |
| `VITE_COGNITO_REDIRECT_URI` | App URL registered as both an allowed callback and sign-out URL. Use a URL without a hash fragment. |
| `MOCK_FAIL_MODE` | Optional mock API setting. Use `timeout` for 504 or `unavailable` for 503 on reservation creation. |

Vite reads its settings from `frontend/.env` or the build environment. Set `MOCK_FAIL_MODE` in the shell that launches Express. Commit only `frontend/.env.example`. Vite embeds its settings in the browser bundle, so use public client configuration.

## Known limitations

- The mock uses unsigned demo credentials, simulated payments, and in-memory storage. Events, reservation and ticket changes, validation status, and request keys reset on restart. Use the mock for local development only.
- The validator accepts ticket IDs from the keyboard or a scanner that types the ID. Recent validations are held in browser memory and clear on sign-out or reload.
- The included tests use mock auth. A deployment with Cognito requires a configured user pool, an API that enforces access, and a live sign-in check.
