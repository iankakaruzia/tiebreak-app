# Final Fix Report

## Files

- `apps/web/src/components/header.tsx`: hide the global scaffold header only on `/login` and `/signup` using the existing Client Component boundary.
- `apps/web/src/components/header.test.tsx`: regression coverage for auth routes and a non-auth route.
- `apps/web/src/components/auth-screen.tsx`: change pending copy to `Connecting to Google…`.
- `apps/web/src/components/auth-screen.test.tsx`: assert the typographic ellipsis.
- `apps/web/vitest.config.mts`: use an ESM config extension and `import.meta.dirname` to remove the Vitest ESM/CommonJS warning.

## Commit

- Fix commit: `c11659b` (`fix: hide scaffold header on auth routes`)

## Verification

- Failing: `pnpm test -- src/components/header.test.tsx src/components/auth-screen.test.tsx` failed with 3 tests, proving both auth routes still rendered the scaffold and the old loading copy was still present. It also exposed the config warning.
- Passing: `pnpm test -- src/components/header.test.tsx src/components/auth-screen.test.tsx` passed, 10/10 tests.
- Passing: `pnpm test` passed, 3 files and 10 tests.
- Passing: `pnpm check-types` passed.
- Passing: Next MCP `get_compilation_issues` returned no issues.
- Passing: Next MCP `get_errors` returned no config or session errors.

## Browser

- `/login` checked at 1440x900 and 390x844: one auth navigation, no scaffold Home/Dashboard navigation, and the login content rendered.
- `/signup` checked at 1440x900 and 390x844: one auth navigation, no scaffold Home/Dashboard navigation, and the signup content rendered.
- Browser error check was empty.

## Concerns

- OAuth itself was not exercised because it leaves the local app and requires provider credentials.
- The route guard intentionally matches only exact `/login` and `/signup` paths; other routes retain the scaffold header.
