# F1 Google Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the scaffolded credential auth flow with Google-only creator auth while matching the Sign Up and Log In handoff screens and keeping voter links public.

**Architecture:** Keep Better Auth in `packages/auth` with the existing Drizzle adapter, Next.js catch-all route, and server-side `/dashboard` session guard. Expose separate `/signup` and `/login` pages that compose one client-side `AuthScreen`; its single action calls `authClient.signIn.social` with Google and `/dashboard`, while `UserMenu` owns logout and redirects to `/login`.

**Tech Stack:** Next.js 16 App Router, React 19, Better Auth 1.7.3, Drizzle PostgreSQL adapter, Tailwind v4 shared tokens, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-09-14-f1-google-auth-design.md`

## Global Constraints

- Google OAuth only via Better Auth `socialProviders.google`; no email/password or other providers.
- Creator sessions persist across refreshes; `/dashboard` and future creator management routes require a session.
- Vote and public result URLs never require authentication.
- Auth screens use the handoff's cream/cocoa palette, 22px card radius, pill buttons, one tangerine-deep Google button, official Google mark, and 3px teal focus ring.
- Copy uses the handoff text and never introduces “write-in”.
- Do not port `support.js`, modify poll/vote behavior, or start F2 work.

---

### Task 1: Add Google configuration contract

**Files:**
- Modify: `apps/web/.env.schema`
- Modify: `packages/auth/src/index.ts`
- Test: `packages/auth/src/index.test.ts`
- Modify: `packages/auth/package.json`

**Interfaces:**
- `AuthConfig` gains `GOOGLE_CLIENT_ID: string` and `GOOGLE_CLIENT_SECRET: string`.
- `createAuth(env, database)` continues to return the Better Auth instance.
- Add a testable `createAuthOptions(env)` helper that returns the Better Auth options used by `createAuth`.

- [ ] **Step 1: Add the failing config test**

Create a Vitest test that calls `createAuthOptions` with fake Google credentials and asserts:

```ts
expect(options.emailAndPassword).toBeUndefined();
expect(options.socialProviders?.google).toEqual({
  clientId: "google-client-id",
  clientSecret: "google-client-secret",
});
```

Also assert the existing secret, base URL, and trusted origin remain in the returned options.

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `pnpm --filter @tiebreak-app/auth exec vitest run src/index.test.ts`

Expected: FAIL because `createAuthOptions` and the Google configuration do not exist yet.

- [ ] **Step 3: Implement the minimal typed configuration**

Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `AuthConfig`. Extract the existing Better Auth options into `createAuthOptions(env)`; preserve the Drizzle adapter and `nextCookies()` as the last plugin. Add only:

```ts
socialProviders: {
  google: {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
  },
},
```

Remove `emailAndPassword` entirely. Have `createAuth` call `betterAuth({ ...createAuthOptions(env), database: drizzleAdapter(database, { provider: "pg", schema }) })`, so the testable provider configuration stays independent of the database adapter.

- [ ] **Step 4: Add the test runner and environment schema entries**

Add `vitest@4.1.11` as a dev dependency and a `test` script to `packages/auth/package.json`. Add required `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` entries to `apps/web/.env.schema`. Regenerate `apps/web/src/env.ts` with `pnpm run env:generate`; do not edit the generated file manually.

- [ ] **Step 5: Run the focused test and type check**

Run: `pnpm --filter @tiebreak-app/auth exec vitest run src/index.test.ts`

Expected: PASS.

Run: `pnpm --filter @tiebreak-app/auth check-types`

Expected: PASS with the expanded `AuthConfig` accepted by `apps/web/src/services.ts`.

- [ ] **Step 6: Commit the configuration slice**

```bash
git add apps/web/.env.schema apps/web/src/env.ts packages/auth/package.json packages/auth/src/index.ts packages/auth/src/index.test.ts pnpm-lock.yaml
git commit -m "feat: configure Google OAuth"
```

### Task 2: Replace credential screens with handoff auth screens

**Files:**
- Create: `apps/web/src/components/auth-screen.tsx`
- Modify: `apps/web/src/app/login/page.tsx`
- Create: `apps/web/src/app/signup/page.tsx`
- Modify: `apps/web/src/lib/auth-client.ts`
- Test: `apps/web/src/components/auth-screen.test.tsx`
- Create: `apps/web/vitest.config.mts`
- Create: `apps/web/vitest.setup.ts`
- Modify: `apps/web/package.json`

**Interfaces:**
- `AuthScreen({ mode }: { mode: "login" | "signup" })` renders the selected handoff copy and uses the same Google action.
- `authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" })` is the only sign-in call.

- [ ] **Step 1: Add the failing component tests**

Configure the web package's Vitest/jsdom test command with `apps/web/vitest.config.mts` and `apps/web/vitest.setup.ts`; add `vitest@4.1.11`, `jsdom`, `@testing-library/react`, and `@testing-library/jest-dom` as web dev dependencies. Add tests that mock `@/lib/auth-client`, render each mode, and assert:

```tsx
expect(screen.getByRole("heading", { name: "Sign up" })).toBeInTheDocument();
expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
```

Clicking the Google button must call `signIn.social` with `{ provider: "google", callbackURL: "/dashboard" }`. Add equivalent assertions for log-in copy, pending text/disabled state, and an accessible error/status message when the mocked call reports an error.

- [ ] **Step 2: Run the component tests and verify they fail**

Run: `pnpm --filter web exec vitest run src/components/auth-screen.test.tsx`

Expected: FAIL because the shared screen and Google-only client behavior do not exist.

- [ ] **Step 3: Implement the shared screen**

Build `AuthScreen` as a client component using existing app/shared UI conventions and global tokens. Recreate the handoff values: nav wordmark with reciprocal auth link, `max-width: 30rem`, 56px top content spacing, Gabarito 2.75rem H1 with butter offset, Karla body copy, cream card with 2.5px cocoa border and 22px radius, 56px tangerine-deep pill button, official multicolor Google G mark with a text alternative hidden from the accessible name, scope note, voter-only copy, and cream-outline `Try as guest` link. Use real links for `/login`, `/signup`, and `/`.

The Google button must be keyboard reachable, disable while pending, show a clear pending label without changing its accessible purpose, and render a `role="status"` or `aria-live="polite"` error message if initiation fails. Do not add email/password fields or provider choices.

- [ ] **Step 4: Wire routes and client API**

Make `/login/page.tsx` render `<AuthScreen mode="login" />` and add `/signup/page.tsx` rendering `<AuthScreen mode="signup" />`. Configure `createAuthClient` only as needed for the existing API base; keep it free of provider-specific secrets. Delete the obsolete `sign-in-form.tsx` and `sign-up-form.tsx` once no imports remain.

- [ ] **Step 5: Run component tests and type checks**

Run: `pnpm --filter web exec vitest run src/components/auth-screen.test.tsx`

Expected: PASS.

Run: `pnpm --filter web check-types`

Expected: PASS with both auth routes included in the App Router type set.

- [ ] **Step 6: Commit the auth screens**

```bash
git add apps/web/package.json apps/web/vitest.config.mts apps/web/vitest.setup.ts apps/web/src/components/auth-screen.tsx apps/web/src/components/auth-screen.test.tsx apps/web/src/app/login/page.tsx apps/web/src/app/signup/page.tsx apps/web/src/lib/auth-client.ts apps/web/src/components/sign-in-form.tsx apps/web/src/components/sign-up-form.tsx pnpm-lock.yaml
git commit -m "feat: add Google-only auth screens"
```

### Task 3: Make logout and creator route behavior explicit

**Files:**
- Modify: `apps/web/src/components/user-menu.tsx`
- Modify: `apps/web/src/app/dashboard/page.tsx`
- Test: `apps/web/src/components/user-menu.test.tsx`

**Interfaces:**
- `UserMenu` keeps using `authClient.useSession()` and calls `authClient.signOut` with an `onSuccess` redirect to `/login`.
- `DashboardPage` continues to call `auth.api.getSession({ headers: await headers() })` and redirects unauthenticated requests to `/login`.

- [ ] **Step 1: Add the failing logout test**

Mock the session hook and router, render a signed-in user menu, activate `Sign Out`, and assert `authClient.signOut` receives a success callback. Invoke that callback and assert `router.push("/login")`. Add an unauthenticated assertion that the menu links to `/login`, not a protected page.

- [ ] **Step 2: Run the test and verify it fails**

Run: `pnpm --filter web exec vitest run src/components/user-menu.test.tsx`

Expected: FAIL because the current logout target is `/`.

- [ ] **Step 3: Update logout and preserve the server guard**

Change only the successful logout destination to `/login`. Keep the existing loading state and signed-out link. Confirm the dashboard guard tests the full session object and redirects before rendering protected content; do not add middleware that could affect future public vote routes.

- [ ] **Step 4: Run the test and type check**

Run: `pnpm --filter web exec vitest run src/components/user-menu.test.tsx`

Expected: PASS.

Run: `pnpm --filter web check-types`

Expected: PASS.

- [ ] **Step 5: Commit the session behavior**

```bash
git add apps/web/src/components/user-menu.tsx apps/web/src/components/user-menu.test.tsx apps/web/src/app/dashboard/page.tsx
git commit -m "feat: finish creator session flow"
```

### Task 4: Document slice status and access trade-off

**Files:**
- Modify: `README.md`
- Modify: `docs/FEATURES.md`

- [ ] **Step 1: Update README**

Document that Tiebreak uses Google OAuth only for creators, sessions persist through Better Auth, `/dashboard` is creator-only, and shared vote/result URLs use an unguessable poll link rather than requiring voter accounts. State that the casual voter identity/token model belongs to the later voting slice and is not changed here.

- [ ] **Step 2: Advance the board**

Change the board header to `Now: **F2 Schema and seed**`, `Next: F3 Landing and guest`, and check only the F1 Google auth box. Leave every later slice untouched.

- [ ] **Step 3: Commit documentation**

```bash
git add README.md docs/FEATURES.md
git commit -m "docs: advance board after F1"
```

### Task 5: Verify the complete slice

**Files:**
- No new production files; inspect the branch diff and generated route output.

- [ ] **Step 1: Run fresh static checks**

Run: `pnpm run check-types`

Expected: PASS for all workspace packages.

Run: `pnpm run check`

Expected: Biome completes without unformatted or lint errors. Review any formatting diff before committing it.

- [ ] **Step 2: Run focused tests**

Run: `pnpm --filter @tiebreak-app/auth exec vitest run src/index.test.ts` and `pnpm --filter web exec vitest run src/components/auth-screen.test.tsx src/components/user-menu.test.tsx`.

Expected: all focused tests PASS.

- [ ] **Step 3: Perform the browser pass**

Start the existing web dev server with the repository's normal command and inspect `/signup` and `/login` at desktop and 375px widths. Confirm the handoff copy, spacing, colors, one tangerine object, official Google mark, focus ring, and no credential/provider fields. Visit `/dashboard` without a session and confirm redirect to `/login`. Visit a public voter URL if one exists in the current app and confirm it does not redirect to auth; do not create F2 poll data to manufacture one.

- [ ] **Step 4: Run deslop and inspect the diff**

Use the `deslop` skill on the branch diff. Remove unnecessary comments, abstractions, compatibility code, and generated noise while preserving the handoff and auth contract. Then run `git diff --check`, `git status --short`, and `git diff main...HEAD`.

- [ ] **Step 5: Request review and fix findings**

Use `requesting-code-review` against the complete branch diff. Address valid findings, rerun the relevant tests and checks, and commit fixes as separate focused commits.

- [ ] **Step 6: Push and open the PR**

Run:

```bash
git push -u origin slice/f1-google-auth
gh pr create --base main --head slice/f1-google-auth --title "F1: Google auth" --body "$(cat <<'EOF'
## What landed
- Google-only Better Auth creator authentication with persistent sessions and logout
- Handoff-faithful sign-up and log-in screens with the official Google mark
- Protected dashboard access while public voter links remain unauthenticated
- F1 board and README documentation updates

## Spec and handoff
- `spec/core-requirements.md` — Creator Accounts
- `spec/technical-requirements.md` — Creator Auth
- `docs/design_handoff_tiebreak/Sign Up - Google.dc.html`
- `docs/design_handoff_tiebreak/Log In - Google.dc.html`
- `docs/design_handoff_tiebreak/README.md` — screens 02 and 03

## Test plan
- `pnpm run check-types`
- `pnpm run check`
- Focused Vitest auth/config tests
- Browser pass for `/signup`, `/login`, protected `/dashboard`, and public voter access
EOF
)"
```

Do not merge the PR or start F2.
