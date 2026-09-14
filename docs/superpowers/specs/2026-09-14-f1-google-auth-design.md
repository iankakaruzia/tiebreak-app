# F1 Google Auth Design

## Scope

Implement creator authentication for the F1 slice using Better Auth's Google
social provider only. Creators can sign up, log in, persist a session across
refreshes, access `/dashboard`, and log out. Voter links remain public and do
not redirect through authentication. Email/password and every other provider
are out of scope and will be removed from the existing setup.

## Approach

Use separate `/signup` and `/login` routes with one shared client auth shell.
The shell matches the named handoff HTML: 30rem content column, cream tabletop,
cocoa outlines, Gabarito/Karla typography, butter headline offset, one
tangerine-deep `Continue with Google` button, official Google mark, reciprocal
auth navigation, and a cream-outline `Try as guest` escape hatch. The existing
`/login` route becomes the log-in screen; `/signup` is added for the sign-up
screen. The auth action calls Better Auth's browser client social sign-in API
with `provider: "google"` and `callbackURL: "/dashboard"`.

The server auth factory configures `socialProviders.google` with environment
credentials and does not enable `emailAndPassword`. The existing Drizzle
adapter, Next.js catch-all handler, `nextCookies` plugin, and server-side
dashboard session check remain the integration boundaries. Logout uses the
Better Auth client and returns the creator to `/login`.

## Flow and boundaries

1. A creator opens `/signup` or `/login` and sees only the Google action.
2. Activating the action starts Google OAuth and returns to `/dashboard`.
3. The dashboard server component calls `auth.api.getSession`; missing sessions
   redirect to `/login`.
4. A public voter URL is not wrapped in the creator guard and remains reachable
   without a session.
5. Logout invalidates the Better Auth session and routes to `/login`.

OAuth initiation failures are rendered as an accessible status message without
adding a second provider or credential fallback. The button exposes a pending
state and remains keyboard/focus accessible. Auth screens retain a 3px teal
focus ring, 44px minimum secondary target, and 56px primary target.

## Configuration and security

Add required Google client ID and client secret environment variables to the
web environment contract and pass them into the auth package's typed config.
Keep the existing `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and trusted-origin
configuration. The OAuth callback is handled only by Better Auth's existing
`/api/auth/[...all]` route. No tokens are exposed to the client beyond the
Better Auth session API.

## Verification

- Unit/component tests prove the Google action requests the Google provider and
  dashboard callback, the auth config has Google enabled and password auth
  disabled, and logout invokes the client API.
- Type and lint checks run across the workspace.
- A browser pass checks `/signup` and `/login` against the handoff at desktop
  and mobile widths, confirms the Google action's loading/error behavior, and
  confirms `/dashboard` redirects without a session.
- A public voter route check confirms no authentication wall is introduced.

## Files expected to change

- `packages/auth/src/index.ts` and its environment/config contract
- `apps/web/src/lib/auth-client.ts`
- `apps/web/src/app/login/page.tsx` and new `apps/web/src/app/signup/page.tsx`
- Shared auth UI and logout surface under `apps/web/src/components/`
- Focused tests for auth configuration and UI behavior
- `README.md` for the creator/public-link access trade-off
- `docs/FEATURES.md` to mark F1 complete and advance Now to F2

No poll schema, seed data, voting behavior, or next-slice UI is included.
