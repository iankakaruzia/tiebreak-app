# F6 Task 6 Fix Report

## Review Findings

### Hydration mismatch

`Header` rendered pathname-dependent markup during the initial render. On the public vote route, the server/client pathname values could differ during hydration, producing the reported failure. The vote page's own handoff-only header remains unchanged.

### Settlement race

`castVote` checked poll status and deadline using a read performed before its advisory transaction lock. A settlement could therefore commit after that read and before vote insertion. The transaction then only rechecked the voter token, not the authoritative poll row.

### Ballot keyboard focus

The native radio inputs are intentionally visually hidden for the handoff design, but the containing labels had no `:focus-within` indicator. Keyboard users could focus a radio without a visible row-level focus state.

## Fixes

- Added a mounted guard to `Header`, rendering the stable empty server/client pre-mount fallback and applying the existing pathname behavior after mount.
- Moved the authoritative poll read, settled/deadline check, ballot option validation, and duplicate-token check inside the existing advisory transaction lock.
- Added a regression test proving a settled poll re-read after lock acquisition rejects before insertion.
- Added `focus-within:outline-[3px] focus-within:outline-teal focus-within:outline-offset-2` to each ballot row, preserving selected row styles and the 44px input target.
- Added component coverage for the ballot row focus indicator and server-render fallback coverage for `Header`.

## Verification

- Focused web tests: 19 passed across `header.test.tsx` and `vote-page.test.tsx`.
- Focused API tests: 23 passed in `packages/api/src/polls.test.ts`.
- Full `pnpm test`: 14 web test files / 66 tests passed; API poll tests 23 passed.
- `pnpm check-types`: 6 tasks successful.
- `pnpm build`: successful with Next.js 16.3.5 and Turbopack.
- `pnpm exec biome check .`: clean.
- Next dev compilation diagnostics: no issues.
- Next dev runtime diagnostics after opening `/p/pizza-night`: no config or session errors; browser console contained only HMR/Fast Refresh logs and no hydration error.

## Scope Note

Only F6 implementation/tests and this report are included in the fix. The pre-existing `apps/web/src/env.ts` worktree modification was not changed. `git diff --check` reports trailing whitespace from that unrelated file only.
